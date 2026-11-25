/* Spark Academy PLC engine: a small, honest model of how a PLC runs ladder logic.
   It parses a compact text form of ladder rungs, runs scans (read inputs, execute rungs top to
   bottom, write outputs), keeps timers and counters, and reports power flow through every element
   so the labs can animate it. It also writes the same logic out as Structured Text.

   Text form: one rung per line. "//" starts a comment (a comment line above a rung becomes its
   caption). A rung is a series of instructions; [a | b] is a parallel branch.
     [XIC(START) | XIC(MOTOR)] XIO(STOP) XIO(OVL) OTE(MOTOR)
   Instructions: XIC XIO ONS OTE OTL OTU TON TOF RTO CTU RES MOV ADD SUB MUL DIV EQU NEQ GRT GEQ LES LEQ
   Timers take a preset such as 3s or 500ms; counters take a whole-number preset.
   Simplified on purpose: ideal I/O, fixed simulated scan time, integers stored as 16-bit signed. */
const PLCEngine = (() => {
  const OUTPUT_OPS = new Set([
    'OTE',
    'OTL',
    'OTU',
    'TON',
    'TOF',
    'RTO',
    'CTU',
    'RES',
    'MOV',
    'ADD',
    'SUB',
    'MUL',
    'DIV'
  ]);
  const COND_OPS = new Set(['XIC', 'XIO', 'ONS', 'EQU', 'NEQ', 'GRT', 'GEQ', 'LES', 'LEQ']);
  const ARITY = {
    XIC: 1,
    XIO: 1,
    ONS: 1,
    OTE: 1,
    OTL: 1,
    OTU: 1,
    RES: 1,
    TON: 2,
    TOF: 2,
    RTO: 2,
    CTU: 2,
    MOV: 2,
    EQU: 2,
    NEQ: 2,
    GRT: 2,
    GEQ: 2,
    LES: 2,
    LEQ: 2,
    ADD: 3,
    SUB: 3,
    MUL: 3,
    DIV: 3
  };
  const TIMERS = new Set(['TON', 'TOF', 'RTO']);
  const wrap16 = n => {
    n = Math.trunc(n);
    return ((((n + 32768) % 65536) + 65536) % 65536) - 32768;
  };

  /* ---------------- parser ---------------- */
  const parseTime = s => {
    const m = /^(\d+(?:\.\d+)?)(ms|s)?$/i.exec(s.trim());
    if (!m) return null;
    const v = parseFloat(m[1]);
    return Math.round(m[2] && m[2].toLowerCase() === 's' ? v * 1000 : m[2] ? v : v);
  };
  const isNum = s => /^-?\d+(\.\d+)?$/.test(s);

  function parseRung(text, rid) {
    let i = 0;
    const src = text;
    const err = msg => {
      const e = new Error(msg + ' (at character ' + (i + 1) + ')');
      e.pos = i;
      throw e;
    };
    const ws = () => {
      while (i < src.length && /\s/.test(src[i])) i++;
    };
    const series = (path, stopAt) => {
      const items = [];
      ws();
      while (i < src.length && !stopAt.includes(src[i])) {
        items.push(item(path + '.' + items.length));
        ws();
      }
      if (!items.length) err('Expected an instruction');
      return { k: 'series', items, id: path };
    };
    const item = path => {
      ws();
      if (src[i] === '[') {
        i++;
        const branches = [];
        for (;;) {
          branches.push(series(path + '.' + branches.length, '|]'));
          ws();
          if (src[i] === '|') {
            i++;
            continue;
          }
          if (src[i] === ']') {
            i++;
            break;
          }
          err('Expected | or ] to finish the branch');
        }
        return { k: 'par', branches, id: path };
      }
      const m = /^[A-Za-z]+/.exec(src.slice(i));
      if (!m) err('Expected an instruction such as XIC(TAG)');
      const op = m[0].toUpperCase();
      i += m[0].length;
      if (!(op in ARITY)) {
        i -= m[0].length;
        err('Unknown instruction ' + m[0]);
      }
      ws();
      if (src[i] !== '(') err('Expected ( after ' + op);
      i++;
      const close = src.indexOf(')', i);
      if (close < 0) err('Missing ) after ' + op);
      const args = src
        .slice(i, close)
        .split(',')
        .map(a => a.trim())
        .filter(a => a !== '');
      i = close + 1;
      if (args.length !== ARITY[op]) {
        err(op + ' needs ' + ARITY[op] + ' value' + (ARITY[op] > 1 ? 's' : '') + ' inside the brackets');
      }
      const tagOK = a => /^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z]+)?$/.test(a);
      const node = { k: 'ins', op, args: args.slice(), id: path };
      if (TIMERS.has(op)) {
        const t = parseTime(args[1]);
        if (t === null || t < 1) err(op + ' preset must be a time such as 3s or 500ms');
        node.pre = t;
        if (!tagOK(args[0])) err('Timer name ' + args[0] + ' is not a valid tag name');
      } else if (op === 'CTU') {
        if (!/^\d+$/.test(args[1])) err('CTU preset must be a whole number');
        node.pre = +args[1];
        if (!tagOK(args[0])) err('Counter name ' + args[0] + ' is not a valid tag name');
      } else if (COND_OPS.has(op) && ARITY[op] === 2) {
        args.forEach(a => {
          if (!isNum(a) && !tagOK(a)) err(a + ' is not a number or tag name');
        });
      } else if (['ADD', 'SUB', 'MUL', 'DIV'].includes(op)) {
        if (!(isNum(args[0]) || tagOK(args[0])) || !(isNum(args[1]) || tagOK(args[1])) || !tagOK(args[2]))
          err(op + ' needs two values and a destination tag');
      } else if (op === 'MOV') {
        if (!(isNum(args[0]) || tagOK(args[0])) || !tagOK(args[1]))
          err('MOV needs a value and a destination tag');
      } else {
        args.forEach(a => {
          if (!tagOK(a)) err(a + ' is not a valid tag name');
        });
      }
      return node;
    };
    const root = series(rid, '');
    ws();
    if (i < src.length) err('Unexpected ' + src[i]);
    return root;
  }

  /** Parse a program (one rung per line). Throws an Error naming the line on a mistake. */
  function parse(text) {
    const rungs = [];
    let pending = [];
    String(text)
      .split(/\r?\n/)
      .forEach((raw, ln) => {
        const line = raw.trim();
        if (!line) return;
        if (line.startsWith('//')) {
          pending.push(line.replace(/^\/\/\s?/, ''));
          return;
        }
        const code = line.replace(/\s*\/\/.*$/, '');
        const rid = 'r' + rungs.length;
        let root;
        try {
          root = parseRung(code, rid);
        } catch (e) {
          e.line = ln + 1;
          e.message = 'Line ' + (ln + 1) + ': ' + e.message;
          throw e;
        }
        rungs.push({ id: rid, comment: pending.join(' '), root, line: ln + 1 });
        pending = [];
      });
    if (!rungs.length) throw new Error('The program has no rungs yet.');
    return { rungs, source: String(text) };
  }

  /* ---------------- runtime ---------------- */
  const num = (mem, a) => (isNum(a) ? parseFloat(a) : +(mem[a] ?? 0) || 0);

  function ensureTimer(mem, t, pre) {
    if (mem[t + '.PRE'] === undefined) {
      mem[t + '.PRE'] = pre;
      mem[t + '.ACC'] = 0;
      mem[t + '.EN'] = false;
      mem[t + '.TT'] = false;
      mem[t + '.DN'] = false;
    }
    mem[t + '.PRE'] = pre;
  }
  function ensureCounter(mem, c, pre) {
    if (mem[c + '.PRE'] === undefined) {
      mem[c + '.PRE'] = pre;
      mem[c + '.ACC'] = 0;
      mem[c + '.DN'] = false;
      mem[c + '._p'] = false;
    }
    mem[c + '.PRE'] = pre;
  }

  function run(node, pin, mem, dt, flow) {
    if (node.k === 'series') {
      let p = pin;
      for (const it of node.items) p = run(it, p, mem, dt, flow);
      flow[node.id] = { i: pin, o: p };
      return p;
    }
    if (node.k === 'par') {
      let any = false;
      for (const b of node.branches) any = run(b, pin, mem, dt, flow) || any;
      flow[node.id] = { i: pin, o: any };
      return any;
    }
    const a = node.args;
    let out = pin;
    switch (node.op) {
      case 'XIC':
        out = pin && !!mem[a[0]];
        break;
      case 'XIO':
        out = pin && !mem[a[0]];
        break;
      case 'ONS':
        out = pin && !mem[a[0]];
        mem[a[0]] = !!pin;
        break;
      case 'EQU':
        out = pin && num(mem, a[0]) === num(mem, a[1]);
        break;
      case 'NEQ':
        out = pin && num(mem, a[0]) !== num(mem, a[1]);
        break;
      case 'GRT':
        out = pin && num(mem, a[0]) > num(mem, a[1]);
        break;
      case 'GEQ':
        out = pin && num(mem, a[0]) >= num(mem, a[1]);
        break;
      case 'LES':
        out = pin && num(mem, a[0]) < num(mem, a[1]);
        break;
      case 'LEQ':
        out = pin && num(mem, a[0]) <= num(mem, a[1]);
        break;
      case 'OTE':
        mem[a[0]] = !!pin;
        break;
      case 'OTL':
        if (pin) mem[a[0]] = true;
        break;
      case 'OTU':
        if (pin) mem[a[0]] = false;
        break;
      case 'TON': {
        const t = a[0];
        ensureTimer(mem, t, node.pre);
        mem[t + '.EN'] = !!pin;
        if (pin) {
          mem[t + '.ACC'] = Math.min(mem[t + '.ACC'] + dt, node.pre);
          mem[t + '.DN'] = mem[t + '.ACC'] >= node.pre;
          mem[t + '.TT'] = !mem[t + '.DN'];
        } else {
          mem[t + '.ACC'] = 0;
          mem[t + '.DN'] = false;
          mem[t + '.TT'] = false;
        }
        break;
      }
      case 'TOF': {
        const t = a[0];
        ensureTimer(mem, t, node.pre);
        mem[t + '.EN'] = !!pin;
        if (pin) {
          mem[t + '.ACC'] = 0;
          mem[t + '.DN'] = true;
          mem[t + '.TT'] = false;
        } else if (mem[t + '.DN']) {
          mem[t + '.ACC'] = Math.min(mem[t + '.ACC'] + dt, node.pre);
          if (mem[t + '.ACC'] >= node.pre) {
            mem[t + '.DN'] = false;
            mem[t + '.TT'] = false;
          } else mem[t + '.TT'] = true;
        } else mem[t + '.TT'] = false;
        break;
      }
      case 'RTO': {
        const t = a[0];
        ensureTimer(mem, t, node.pre);
        mem[t + '.EN'] = !!pin;
        if (pin) mem[t + '.ACC'] = Math.min(mem[t + '.ACC'] + dt, node.pre);
        mem[t + '.DN'] = mem[t + '.ACC'] >= node.pre;
        mem[t + '.TT'] = !!pin && !mem[t + '.DN'];
        break;
      }
      case 'CTU': {
        const c = a[0];
        ensureCounter(mem, c, node.pre);
        if (pin && !mem[c + '._p']) mem[c + '.ACC'] = wrap16(mem[c + '.ACC'] + 1);
        mem[c + '._p'] = !!pin;
        mem[c + '.DN'] = mem[c + '.ACC'] >= node.pre;
        break;
      }
      case 'RES': {
        const t = a[0];
        if (pin) {
          if (mem[t + '.ACC'] !== undefined) mem[t + '.ACC'] = 0;
          if (mem[t + '.DN'] !== undefined) mem[t + '.DN'] = false;
          if (mem[t + '.TT'] !== undefined) mem[t + '.TT'] = false;
          if (mem[t + '._p'] !== undefined) mem[t + '._p'] = false;
        }
        break;
      }
      case 'MOV':
        if (pin) mem[a[1]] = wrap16(num(mem, a[0]));
        break;
      case 'ADD':
      case 'SUB':
      case 'MUL':
      case 'DIV':
        if (pin) {
          const x = num(mem, a[0]),
            y = num(mem, a[1]);
          const r =
            node.op === 'ADD'
              ? x + y
              : node.op === 'SUB'
                ? x - y
                : node.op === 'MUL'
                  ? x * y
                  : y === 0
                    ? 0
                    : x / y;
          mem[a[2]] = wrap16(r);
          if (node.op === 'DIV' && y === 0) mem['S.FAULT'] = true;
        }
        break;
    }
    flow[node.id] = { i: pin, o: out };
    return out;
  }

  /** A running PLC. io = {inputs:[names], outputs:[names]}; init = starting tag values. */
  class Runtime {
    constructor(program, io = {}, init = {}) {
      this.program = program;
      this.io = { inputs: io.inputs || [], outputs: io.outputs || [] };
      this.mem = Object.assign({}, init);
      this.inputImage = {};
      this.outputImage = {};
      this.physOut = {};
      this.scanNo = 0;
      this.timeMs = 0;
      this.io.inputs.forEach(n => (this.inputImage[n] = this.mem[n] ?? false));
      this.io.outputs.forEach(n => {
        this.mem[n] = this.mem[n] ?? false;
        this.physOut[n] = this.outputImage[n] = !!this.mem[n];
      });
    }
    /** Run one scan. physIn = values on the input terminals; dtMs = simulated scan time. */
    scan(physIn = {}, dtMs = 20) {
      this.scanNo++;
      this.timeMs += dtMs;
      // 1. read inputs into the input image
      for (const n of this.io.inputs) {
        this.inputImage[n] = physIn[n] === undefined ? false : physIn[n];
        this.mem[n] = this.inputImage[n];
      }
      // 2. execute the program, rung by rung, top to bottom
      const flows = [];
      for (const r of this.program.rungs) {
        const f = {};
        run(r.root, true, this.mem, dtMs, f);
        flows.push(f);
      }
      // 3. write the output image to the real outputs
      for (const n of this.io.outputs) {
        this.outputImage[n] = !!this.mem[n];
        this.physOut[n] = !!this.mem[n];
      }
      this.flows = flows;
      return { scan: this.scanNo, flows, outputs: Object.assign({}, this.physOut), mem: this.mem };
    }
    reset(init = {}) {
      Object.keys(this.mem).forEach(k => delete this.mem[k]);
      Object.assign(this.mem, init);
      this.scanNo = 0;
      this.timeMs = 0;
      this.flows = null;
      this.io.outputs.forEach(n => {
        this.mem[n] = false;
        this.physOut[n] = this.outputImage[n] = false;
      });
    }
  }

  /* ---------------- Structured Text writer ---------------- */
  const stName = t => t;
  const stVal = a => (isNum(a) ? a : stName(a));
  const stTime = ms => 'T#' + (ms % 1000 === 0 ? ms / 1000 + 's' : ms + 'ms');
  function condExpr(node, top) {
    if (node.k === 'ins') {
      const a = node.args;
      switch (node.op) {
        case 'XIC':
          return stName(a[0]);
        case 'XIO':
          return 'NOT ' + stName(a[0]);
        case 'ONS':
          return 'R_TRIG_' + a[0] + '.Q';
        case 'EQU':
          return stVal(a[0]) + ' = ' + stVal(a[1]);
        case 'NEQ':
          return stVal(a[0]) + ' <> ' + stVal(a[1]);
        case 'GRT':
          return stVal(a[0]) + ' > ' + stVal(a[1]);
        case 'GEQ':
          return stVal(a[0]) + ' >= ' + stVal(a[1]);
        case 'LES':
          return stVal(a[0]) + ' < ' + stVal(a[1]);
        case 'LEQ':
          return stVal(a[0]) + ' <= ' + stVal(a[1]);
      }
      return 'TRUE';
    }
    if (node.k === 'series') {
      const parts = node.items.map(i => condExpr(i, false)).filter(Boolean);
      const s = parts.join(' AND ');
      return top || parts.length < 2 ? s : '(' + s + ')';
    }
    const parts = node.branches.map(b => condExpr(b, false));
    const s = parts.join(' OR ');
    return top ? s : '(' + s + ')';
  }
  const isOutputNode = n =>
    n.k === 'ins'
      ? OUTPUT_OPS.has(n.op)
      : n.k === 'series'
        ? n.items.some(isOutputNode)
        : n.branches.some(isOutputNode);

  function stOut(node, cond, lines, ind) {
    const a = node.args,
      c = cond || 'TRUE';
    const p = ind;
    switch (node.op) {
      case 'OTE':
        lines.push(p + stName(a[0]) + ' := ' + c + ';');
        break;
      case 'OTL':
        lines.push(p + 'IF ' + c + ' THEN ' + stName(a[0]) + ' := TRUE; END_IF;');
        break;
      case 'OTU':
        lines.push(p + 'IF ' + c + ' THEN ' + stName(a[0]) + ' := FALSE; END_IF;');
        break;
      case 'TON':
      case 'TOF':
      case 'RTO':
        lines.push(
          p +
            a[0] +
            '(IN := ' +
            c +
            ', PT := ' +
            stTime(node.pre) +
            ');  // ' +
            (node.op === 'TON' ? 'on-delay' : node.op === 'TOF' ? 'off-delay' : 'retentive') +
            ' timer; result is ' +
            a[0] +
            '.Q'
        );
        break;
      case 'CTU':
        lines.push(
          p +
            a[0] +
            '(CU := ' +
            c +
            ', PV := ' +
            node.pre +
            ');  // count up; result is ' +
            a[0] +
            '.Q, count is ' +
            a[0] +
            '.CV'
        );
        break;
      case 'RES':
        lines.push(p + 'IF ' + c + ' THEN ' + a[0] + '(R := TRUE); END_IF;  // reset');
        break;
      case 'MOV':
        lines.push(p + 'IF ' + c + ' THEN ' + stName(a[1]) + ' := ' + stVal(a[0]) + '; END_IF;');
        break;
      case 'ADD':
      case 'SUB':
      case 'MUL':
      case 'DIV': {
        const sym = { ADD: '+', SUB: '-', MUL: '*', DIV: '/' }[node.op];
        lines.push(
          p +
            'IF ' +
            c +
            ' THEN ' +
            stName(a[2]) +
            ' := ' +
            stVal(a[0]) +
            ' ' +
            sym +
            ' ' +
            stVal(a[1]) +
            '; END_IF;'
        );
        break;
      }
    }
  }
  function stEmit(node, cond, lines, ind) {
    if (node.k === 'ins') {
      if (OUTPUT_OPS.has(node.op)) stOut(node, cond, lines, ind);
      return;
    }
    if (node.k === 'series') {
      let c = cond;
      for (const it of node.items) {
        if (isOutputNode(it)) {
          stEmit(it, c, lines, ind);
        } else {
          const e = condExpr(it, false);
          c = c ? c + ' AND ' + e : e;
        }
      }
      return;
    }
    // parallel with outputs inside: each branch gets the condition so far
    node.branches.forEach(b => stEmit(b, cond, lines, ind));
  }
  /** The program written as IEC 61131-3 Structured Text. */
  function toST(program, opts = {}) {
    const lines = [];
    for (const r of program.rungs) {
      if (r.comment) lines.push('(* ' + r.comment + ' *)');
      const pre = [];
      (function walk(n) {
        if (n.k === 'ins' && n.op === 'ONS')
          pre.push(
            'R_TRIG_' +
              n.args[0] +
              '(CLK := ' +
              n.args[0] +
              ');  // one-shot: true for one scan on a rising edge'
          );
        else if (n.k === 'series') n.items.forEach(walk);
        else if (n.k === 'par') n.branches.forEach(walk);
      })(r.root);
      lines.push(...pre);
      stEmit(r.root, '', lines, '');
      lines.push('');
    }
    return lines.join('\n').trim() + (opts.nl ? '\n' : '');
  }
  /** The boolean equation for one rung's condition part, e.g. (START OR MOTOR) AND NOT STOP. */
  function toBoolean(rungRoot) {
    const conds = [];
    const outs = [];
    (rungRoot.items || []).forEach(it => (isOutputNode(it) ? outs : conds).push(it));
    const e = conds.map(c => condExpr(c, false).replace(/^\((.*)\)$/, '$1')).join(' AND ');
    return e || 'TRUE';
  }

  /** Collect every tag name the program touches (without timer/counter member suffixes). */
  function tagsOf(program) {
    const set = new Set();
    (function walk(n) {
      if (n.k === 'ins') {
        n.args.forEach((a, i) => {
          const isPreset = (TIMERS.has(n.op) || n.op === 'CTU') && i === 1;
          if (!isNum(a) && !isPreset) set.add(a);
        });
      } else if (n.k === 'series') n.items.forEach(walk);
      else n.branches.forEach(walk);
    })({ k: 'series', items: program.rungs.map(r => r.root) });
    return [...set];
  }

  return { parse, Runtime, toST, toBoolean, tagsOf, wrap16, parseTime, isNum, OUTPUT_OPS, COND_OPS, TIMERS };
})();
if (typeof module !== 'undefined') module.exports = { PLCEngine };
