/* PLC Academy labs, part 1: lab registry, small DOM helpers, the ladder workbench (presets, editable
   programs, live power flow, timing diagram, Structured Text), the rack explorer and the scan theater lab.
   Each lab is PLCLabs.register(id, {title, mount(panel, opts) -> dispose}). */
const PLCLabs = (() => {
  const labs = {};
  const register = (id, def) => (labs[id] = Object.assign({ id }, def));

  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props)
      for (const [k, v] of Object.entries(props)) {
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (v !== false && v !== undefined) e.setAttribute(k, v === true ? '' : v);
      }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  };
  let uid = 0;
  const nextId = p => p + ++uid;
  const button = (text, onclick, props = {}) =>
    el('button', Object.assign({ type: 'button', text, onclick }, props));
  /** A row of toggle buttons where one is pressed. */
  const segmented = (label, options, current, onchange) => {
    const wrap = el('div', { class: 'seg', role: 'group', 'aria-label': label });
    const btns = options.map(([v, t]) => {
      const b = button(t, () => set(v), { 'aria-pressed': String(v === current) });
      wrap.append(b);
      return [v, b];
    });
    const set = v => {
      btns.forEach(([x, b]) => b.setAttribute('aria-pressed', String(x === v)));
      onchange(v);
    };
    wrap.set = v => btns.forEach(([x, b]) => b.setAttribute('aria-pressed', String(x === v)));
    return wrap;
  };
  const field = (label, control) => {
    const id = nextId('f');
    control.id = id;
    return el('div', { class: 'field' }, el('label', { for: id, text: label }), control);
  };
  const range = (label, min, max, val, step, onin, fmt = v => v) => {
    const out = el('output', { text: fmt(val) });
    const inp = el('input', { type: 'range', min, max, step: step || 1, value: val });
    inp.addEventListener('input', () => {
      out.textContent = fmt(+inp.value);
      onin(+inp.value);
    });
    const id = nextId('r');
    inp.id = id;
    const w = el('div', { class: 'field range' }, el('label', { for: id }, label + ' ', out), inp);
    w.set = v => {
      inp.value = v;
      out.textContent = fmt(v);
    };
    return w;
  };
  const note = (cls, html) => el('p', { class: 'lab-note ' + cls, html });
  const mountStage = async (panel, factory, cls = '') => {
    const host = el('div', { class: 'stage ' + cls });
    panel.append(host);
    const ctl = await factory(host);
    return { host, ctl };
  };

  /* ------------------------------------------------------------------ */
  /*  LADDER WORKBENCH                                                    */
  /* ------------------------------------------------------------------ */
  const sw = (tag, label) => ({ tag, label: label || tag, kind: 'switch' });
  const pb = (tag, label) => ({ tag, label: label || tag, kind: 'push' });
  const nc = (tag, label) => ({ tag, label: label || tag, kind: 'nc' });
  const PRESETS = [
    {
      id: 'and',
      title: 'AND: two contacts in series',
      src: `// Series contacts are AND: both must be closed to pass power\nXIC(A) XIC(B) OTE(LAMP)`,
      inputs: [sw('A', 'Switch A'), sw('B', 'Switch B')],
      outputs: ['LAMP'],
      tips: [
        'Try all four combinations of A and B. Which one lights the lamp?',
        'Watch the power-flow dashes: they stop at the first open contact.'
      ]
    },
    {
      id: 'or',
      title: 'OR: two paths in parallel',
      src: `// Parallel branches are OR: either path passes power\n[XIC(A) | XIC(B)] OTE(LAMP)`,
      inputs: [sw('A', 'Switch A'), sw('B', 'Switch B')],
      outputs: ['LAMP'],
      tips: ['Turn on only A, then only B, then both. When does the lamp go out?']
    },
    {
      id: 'not',
      title: 'NOT: the normally closed contact',
      src: `// XIO passes power when its bit is OFF\nXIO(A) OTE(LAMP)`,
      inputs: [sw('A', 'Switch A')],
      outputs: ['LAMP'],
      tips: [
        'The lamp is ON when A is OFF. Examine-if-closed (XIC) asks "is it on?"; examine-if-open (XIO) asks "is it off?".'
      ]
    },
    {
      id: 'xor',
      title: 'XOR: a two-way (stairs) switch',
      src: `// Exactly one of A and B: either A and not B, or not A and B\n[XIC(A) XIO(B) | XIO(A) XIC(B)] OTE(LAMP)`,
      inputs: [sw('A', 'Switch A'), sw('B', 'Switch B')],
      outputs: ['LAMP'],
      tips: ['Flip either switch and the lamp changes, like a hall light with a switch at each end.']
    },
    {
      id: 'seal',
      title: 'Start / stop with a seal-in',
      src: `// START is momentary. The MOTOR contact in parallel with it holds the rung true.\n// STOP and OVL are normally closed, so they read 1 until pressed or tripped.\n[XIC(START) | XIC(MOTOR)] XIC(STOP) XIC(OVL) OTE(MOTOR)`,
      inputs: [pb('START', 'START (hold)'), nc('STOP', 'STOP (hold)'), nc('OVL', 'Overload trip (hold)')],
      outputs: ['MOTOR'],
      tips: [
        'Tap START. Release. Why does MOTOR stay on?',
        'Hold STOP: the motor drops out and stays off after you let go.',
        'Look at the STOP terminal value while the button is NOT pressed. It is 1. A broken wire would read 0 and stop the motor.'
      ]
    },
    {
      id: 'latch',
      title: 'Set and reset (latch / unlatch)',
      src: `// OTL sets a bit and OTU clears it. The bit keeps its state with no input.\nXIC(SET) OTL(Q)\nXIC(CLR) OTU(Q)\nXIC(Q) OTE(LAMP)`,
      inputs: [pb('SET', 'SET (hold)'), pb('CLR', 'CLEAR (hold)')],
      outputs: ['LAMP'],
      tips: [
        'Unlike the seal-in, a latch keeps its state when the PLC loses power, if the bit is retentive. Is that always what you want after a power cut?',
        'Hold SET and CLEAR together. Which wins? (Rung order decides.)'
      ]
    },
    {
      id: 'interlock',
      title: 'Forward / reverse interlock',
      src: `// Each direction is blocked while the other is running.\n[XIC(FWD) | XIC(F_RUN)] XIC(STOP) XIO(R_RUN) OTE(F_RUN)\n[XIC(REV) | XIC(R_RUN)] XIC(STOP) XIO(F_RUN) OTE(R_RUN)`,
      inputs: [pb('FWD', 'FORWARD (hold)'), pb('REV', 'REVERSE (hold)'), nc('STOP', 'STOP (hold)')],
      outputs: ['F_RUN', 'R_RUN'],
      tips: [
        'Start forward, then press REVERSE. Nothing happens: that is the interlock.',
        'Real reversing starters also add a hardwired mechanical or electrical interlock. Software alone is not enough to prevent a short circuit.'
      ]
    },
    {
      id: 'toggle',
      title: 'One-shot: one button toggles a lamp',
      src: `// ONS passes power for ONE scan when its input turns on.\nXIC(PB) ONS(S1) XIO(LAMP) OTL(NEXT)\nXIC(PB) ONS(S2) XIC(LAMP) OTU(NEXT)\nXIC(NEXT) OTE(LAMP)`,
      inputs: [pb('PB', 'Push button (hold)')],
      outputs: ['LAMP'],
      tips: [
        'Press and release: on. Press again: off. Hold the button for a long time. Why does it not flicker?',
        'Remove the ONS(S1) and ONS(S2) and run again to see what happens without edge detection.'
      ]
    },
    {
      id: 'ton',
      title: 'On-delay timer (TON)',
      src: `// TON counts while its rung is true and resets the instant it goes false.\nXIC(START) TON(T1,3s)\nXIC(T1.TT) OTE(WAITING)\nXIC(T1.DN) OTE(LAMP)`,
      inputs: [sw('START', 'START (switch)')],
      outputs: ['WAITING', 'LAMP'],
      tips: [
        'Turn START on. LAMP comes on after 3 seconds. Turn it off after 2 seconds: what does the accumulator do?',
        'TT is "timer timing", DN is "done". Look for them on the timing diagram.'
      ]
    },
    {
      id: 'tof',
      title: 'Off-delay timer (TOF)',
      src: `// TOF output stays on for the preset after the input drops: a fan run-on.\nXIC(MOTOR) TOF(T1,4s)\nXIC(T1.DN) OTE(FAN)`,
      inputs: [sw('MOTOR', 'Motor running (switch)')],
      outputs: ['FAN'],
      tips: ['Turn MOTOR on, then off. The fan keeps running for 4 s to cool it, then stops.']
    },
    {
      id: 'rto',
      title: 'Retentive timer (RTO): an hours meter',
      src: `// RTO keeps its time when the rung goes false, until RES clears it.\nXIC(RUNNING) RTO(T1,6s)\nXIC(T1.DN) OTE(SERVICE)\nXIC(RESET) RES(T1)`,
      inputs: [sw('RUNNING', 'Machine running (switch)'), pb('RESET', 'RESET (hold)')],
      outputs: ['SERVICE'],
      tips: [
        'Run for 3 s, stop, run for 3 s more: SERVICE comes on. The timer added the run times together.',
        'Use RESET after the service is done.'
      ]
    },
    {
      id: 'flasher',
      title: 'Flasher: two timers feed each other',
      src: `// T1 times the "on" half, T2 the "off" half, and each restarts the other.\nXIC(ENABLE) XIO(T2.DN) TON(T1,500ms)\nXIC(T1.DN) TON(T2,500ms)\nXIC(ENABLE) XIC(T1.DN) OTE(LAMP)`,
      inputs: [sw('ENABLE', 'ENABLE (switch)')],
      outputs: ['LAMP'],
      tips: [
        'Turn ENABLE on and watch the timing diagram make a square wave.',
        'Change 500ms to 250ms in the program text and press Run program.'
      ]
    },
    {
      id: 'ctu',
      title: 'Up-counter (CTU)',
      src: `// CTU adds 1 each time its rung goes from false to true.\nXIC(PE) CTU(C1,5)\nXIC(C1.DN) OTE(FULL)\nXIC(RESET) RES(C1)`,
      inputs: [pb('PE', 'Sensor pulse (hold)'), pb('RESET', 'RESET (hold)')],
      outputs: ['FULL'],
      tips: [
        'Tap the sensor five times. Then press RESET.',
        'Hold the sensor for a long time. It counts only once: the counter needs a new rising edge for each count.'
      ]
    },
    {
      id: 'compare',
      title: 'Compare: analog alarms',
      src: `// Compare instructions are contacts that pass power when the comparison is true.\nGRT(LEVEL,80) OTE(HIGH)\nLES(LEVEL,20) OTE(LOW)\nGEQ(LEVEL,20) LEQ(LEVEL,80) OTE(NORMAL)`,
      inputs: [{ tag: 'LEVEL', label: 'Level %', kind: 'num', min: 0, max: 100, val: 50 }],
      outputs: ['HIGH', 'LOW', 'NORMAL'],
      tips: [
        'Drag LEVEL through 20 and 80. At exactly 80 is HIGH on? Why not?',
        'Real alarms add a deadband so a noisy signal does not chatter on and off.'
      ]
    },
    {
      id: 'wellpump',
      title: 'Well pump by PLC: transducer, hysteresis, rest timer',
      src: `// Call for water: start below the cut-in, stop above the cut-out (hysteresis)\nLES(PSI,40) OTL(CALL)\nGRT(PSI,60) OTU(CALL)\n// Minimum rest: after the pump stops it stays off 10 s (limits starts per hour)\nXIO(PUMP) TON(REST,10s)\n// Run when called and rested (or already running), with every protection healthy\nXIC(CALL) [XIC(REST.DN) | XIC(PUMP)] XIC(PHASE_OK) XIO(DRY) XIC(OL_OK) OTE(PUMP)`,
      inputs: [
        { tag: 'PSI', label: 'Tank pressure (transducer)', kind: 'num', min: 0, max: 80, val: 50 },
        { tag: 'PHASE_OK', label: 'Phase monitor OK', kind: 'switch', on: true },
        { tag: 'DRY', label: 'Dry-run relay tripped', kind: 'switch' },
        { tag: 'OL_OK', label: 'Overload contact closed', kind: 'switch', on: true }
      ],
      outputs: ['PUMP', 'CALL'],
      tips: [
        'Slide the pressure below 40: CALL latches and the pump runs. Raise it above 60: it stops. In between, it keeps doing what it was doing: that is hysteresis.',
        'Drop the pressure again straight after a stop: the pump waits for the 10 s rest timer. That limits starts per hour, as motor makers ask.',
        'Trip the dry-run relay or open the overload: the pump stops at once, whatever the pressure says.'
      ]
    },
    {
      id: 'blank',
      title: 'Your own program',
      src: `// Write rungs here, one per line. Press Run program.\n// Series contacts are AND, [a | b] is OR.\n[XIC(A) | XIC(B)] XIO(C) OTE(Y)`,
      inputs: null,
      outputs: null,
      tips: [
        'Instructions: XIC XIO ONS OTE OTL OTU TON TOF RTO CTU RES MOV ADD SUB MUL DIV EQU NEQ GRT GEQ LES LEQ.',
        'Any tag that no rung writes becomes an input switch automatically.'
      ]
    }
  ];

  /** Work out which tags are inputs (read, never written) and outputs (written by coils). */
  const inferIO = prog => {
    const written = new Set(),
      read = new Set(),
      coils = [];
    const base = t => t.split('.')[0];
    (function walk(n) {
      if (n.k === 'ins') {
        const a = n.args;
        if (['OTE', 'OTL', 'OTU'].includes(n.op)) {
          written.add(a[0]);
          if (!coils.includes(a[0])) coils.push(a[0]);
        } else if (['TON', 'TOF', 'RTO', 'CTU'].includes(n.op)) written.add(a[0]);
        else if (n.op === 'ONS') written.add(a[0]);
        else if (n.op === 'MOV') {
          written.add(a[1]);
          if (!PLCEngine.isNum(a[0])) read.add(a[0]);
        } else if (['ADD', 'SUB', 'MUL', 'DIV'].includes(n.op)) {
          written.add(a[2]);
          a.slice(0, 2).forEach(x => !PLCEngine.isNum(x) && read.add(x));
        } else if (n.op === 'XIC' || n.op === 'XIO') read.add(a[0]);
        else if (n.op !== 'RES') a.forEach(x => !PLCEngine.isNum(x) && read.add(x));
      } else (n.items || n.branches).forEach(walk);
    })({ k: 'series', items: prog.rungs.map(r => r.root) });
    const inputs = [...read].filter(t => !written.has(t) && !written.has(base(t)));
    return { inputs, outputs: coils };
  };

  register('ladder', {
    title: 'Ladder logic workbench',
    mount(panel, opts = {}) {
      const ids = opts.presets || PRESETS.map(p => p.id);
      const presets = ids.map(id => PRESETS.find(p => p.id === id)).filter(Boolean);
      let preset = presets.find(p => p.id === opts.start) || presets[0];
      let prog,
        rt,
        view,
        trace,
        io,
        devs = {},
        running = true,
        speed = 1,
        scanMs = 50,
        raf = 0,
        last = 0,
        acc = 0;
      const root = el('div', { class: 'lab-ws' });
      panel.append(root);
      const left = el('div', { class: 'ws-left' }),
        right = el('div', { class: 'ws-right' });
      root.append(left, right);

      const sel = el('select');
      presets.forEach(p => sel.append(el('option', { value: p.id, text: p.title })));
      sel.value = preset.id;
      left.append(field('Example program', sel));
      const tipBox = el('ul', { class: 'tips' });
      left.append(el('div', { class: 'tipbox' }, el('b', { text: 'Try this' }), tipBox));
      const ta = el('textarea', { rows: 9, spellcheck: 'false', 'aria-describedby': 'ws-help' });
      ta.className = 'code';
      left.append(field('Program (one rung per line)', ta));
      const err = el('p', { class: 'lab-error', role: 'alert' });
      const runProg = button('Run program', () => load(ta.value), { class: 'primary' });
      left.append(
        el(
          'div',
          { class: 'row' },
          runProg,
          button('Restore example', () => select(preset.id))
        ),
        err
      );
      left.append(
        el('p', {
          id: 'ws-help',
          class: 'small',
          html: '<code>XIC</code> examine if closed (is the bit 1?), <code>XIO</code> examine if open (is it 0?), <code>OTE</code> output, <code>[a | b]</code> parallel branch, timers like <code>TON(T1,3s)</code>.'
        })
      );
      const inputsBox = el('div', { class: 'inputs', role: 'group', 'aria-label': 'Input devices' });
      left.append(el('h4', { text: 'Inputs: the devices wired to the PLC' }), inputsBox);

      const ctrl = el('div', { class: 'row ctrl' });
      const runBtn = button('Pause', () => setRun(!running), { 'aria-pressed': 'false' });
      const stepBtn = button('Run one scan', () => doScan(), { disabled: true });
      const resetBtn = button('Reset', () => load(ta.value, true));
      const spd = el(
        'select',
        {},
        ...[
          [0.25, '0.25×'],
          [1, '1×'],
          [3, '3×']
        ].map(([v, t]) => el('option', { value: v, text: t }))
      );
      spd.value = '1';
      spd.onchange = () => (speed = +spd.value);
      const scn = el(
        'select',
        {},
        ...[10, 20, 50, 100, 250].map(v => el('option', { value: v, text: v + ' ms' }))
      );
      scn.value = '50';
      scn.onchange = () => {
        scanMs = +scn.value;
        trace && ((trace.dt = scanMs), trace.draw());
      };
      ctrl.append(runBtn, stepBtn, resetBtn, field('Speed', spd), field('Scan time', scn));
      right.append(ctrl);
      const ladderHost = el('div', {
        class: 'lv-host',
        role: 'region',
        'aria-label': 'Ladder diagram',
        tabindex: '0'
      });
      right.append(ladderHost);
      const outs = el('div', { class: 'outputs', role: 'status', 'aria-label': 'Outputs' });
      right.append(el('h4', { text: 'Outputs' }), outs);
      const traceHost = el('div', { class: 'trace-host' });
      right.append(el('h4', { text: 'Timing diagram (the last 15 seconds)' }), traceHost);
      const stBox = el(
        'details',
        { class: 'st' },
        el('summary', { text: 'The same logic as Structured Text (IEC 61131-3)' })
      );
      const stPre = el('pre', { class: 'code-view' });
      stBox.append(stPre);
      right.append(stBox);

      const terminal = d => (d.kind === 'nc' ? !d.on : d.kind === 'num' ? d.val : !!d.on);
      const buildInputs = () => {
        inputsBox.innerHTML = '';
        devs = {};
        const list =
          preset.inputs && preset.id === sel.value && !ta.dataset.custom
            ? preset.inputs
            : io.inputs.map(t => sw(t));
        list.forEach(d => {
          const dev = Object.assign({ on: false, val: d.val }, d);
          devs[d.tag] = dev;
          if (d.kind === 'num') {
            const r = range(d.label, d.min, d.max, d.val, 1, v => (dev.val = v));
            inputsBox.append(r);
            return;
          }
          const b = el('button', { type: 'button', class: 'dev' });
          const upd = () => {
            b.setAttribute('aria-pressed', String(dev.on));
            b.innerHTML = '';
            b.append(
              el('span', { class: 'dn', text: d.label }),
              el('span', { class: 'dv', text: 'terminal ' + tag(+terminal(dev)) })
            );
          };
          const tag = v => v;
          dev.upd = upd;
          if (d.kind === 'switch') b.onclick = () => ((dev.on = !dev.on), upd());
          else {
            const down = e => {
              if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return;
              e.preventDefault();
              dev.on = true;
              upd();
            };
            const up = () => {
              if (dev.on) {
                dev.on = false;
                upd();
              }
            };
            b.addEventListener('pointerdown', down);
            b.addEventListener('keydown', down);
            ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(ev =>
              b.addEventListener(ev, up)
            );
          }
          upd();
          inputsBox.append(b);
        });
      };
      const showOutputs = () => {
        outs.innerHTML = '';
        io.outputs.forEach(t => {
          const on = !!rt.mem[t];
          outs.append(el('span', { class: 'chip' + (on ? ' on' : ''), text: t + ' ' + (on ? 'ON' : 'off') }));
        });
      };
      const refresh = () => {
        view.update(rt);
        showOutputs();
        trace.push(rt.mem);
        Object.values(devs).forEach(d => d.upd && d.upd());
      };
      function doScan() {
        const phys = {};
        Object.values(devs).forEach(d => (phys[d.tag] = terminal(d)));
        rt.scan(phys, scanMs);
        refresh();
      }
      const setRun = v => {
        running = v;
        runBtn.textContent = v ? 'Pause' : 'Run';
        runBtn.setAttribute('aria-pressed', String(!v));
        stepBtn.disabled = v;
      };
      function load(text, keepDevs) {
        try {
          prog = PLCEngine.parse(text);
        } catch (e) {
          err.textContent = e.message;
          return false;
        }
        err.textContent = '';
        const inf = inferIO(prog);
        const known = preset.id === sel.value && text.trim() === preset.src.trim() && preset.inputs;
        io = known
          ? { inputs: preset.inputs.map(d => d.tag), outputs: preset.outputs }
          : { inputs: inf.inputs, outputs: inf.outputs };
        if (known) delete ta.dataset.custom;
        else ta.dataset.custom = '1';
        const keep = keepDevs ? Object.fromEntries(Object.entries(devs).map(([k, d]) => [k, d.val])) : {};
        rt = new PLCEngine.Runtime(prog, io);
        const names = {};
        view = new LadderView.View(ladderHost, prog, {
          names,
          inputs: io.inputs,
          onToggle: t => {
            const d = devs[t];
            if (d && d.kind === 'switch') ((d.on = !d.on), d.upd());
          }
        });
        if (trace) (trace.dispose(), (traceHost.innerHTML = ''));
        const tracks = [];
        io.inputs.slice(0, 3).forEach(t => {
          const d = (known && preset.inputs ? preset.inputs : []).find(x => x.tag === t);
          tracks.push(
            d && d.kind === 'num'
              ? { tag: t, label: t, kind: 'num', max: d.max, color: '#62f292' }
              : { tag: t, label: t }
          );
        });
        const tm = [...new Set(PLCEngine.tagsOf(prog).filter(t => /^[TC]\d/.test(t) && !t.includes('.')))];
        tm.forEach(t => {
          const timer = prog.rungs.some(
            r =>
              JSON.stringify(r.root).includes('"TON","args":["' + t) ||
              JSON.stringify(r.root).includes('"TOF","args":["' + t) ||
              JSON.stringify(r.root).includes('"RTO","args":["' + t)
          );
          const pre = findPreset(prog, t);
          tracks.push({
            tag: t + '.ACC',
            label: t + ' acc',
            kind: 'num',
            max: pre || 1000,
            color: '#e0d6c5'
          });
          tracks.push({ tag: t + '.DN', label: t + '.DN', color: '#d8cbb6' });
          void timer;
        });
        io.outputs.slice(0, 3).forEach(t => tracks.push({ tag: t, label: t, color: '#ffd166' }));
        trace = new LadderView.Trace(traceHost, tracks.slice(0, 8), {
          dt: scanMs,
          keep: Math.round(15000 / scanMs)
        });
        buildInputs();
        Object.entries(keep).forEach(([k, v]) => devs[k] && v !== undefined && (devs[k].val = v));
        stPre.textContent = PLCEngine.toST(prog);
        doScan();
        return true;
      }
      const findPreset = (p, tag) => {
        let pre = 0;
        (function w(n) {
          if (n.k === 'ins') {
            if (n.args[0] === tag && n.pre) pre = n.pre;
          } else (n.items || n.branches).forEach(w);
        })({ k: 'series', items: p.rungs.map(r => r.root) });
        return pre;
      };
      function select(id) {
        preset = presets.find(p => p.id === id);
        sel.value = id;
        ta.value = preset.src;
        tipBox.innerHTML = '';
        preset.tips.forEach(t => tipBox.append(el('li', { text: t })));
        delete ta.dataset.custom;
        load(preset.src);
      }
      sel.onchange = () => select(sel.value);
      // main loop: real time x speed -> simulated scans
      const loop = now => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(now - last, 100);
        last = now;
        if (!running || document.hidden) return;
        acc += dt * speed;
        let n = 0;
        while (acc >= scanMs && n < 20) {
          acc -= scanMs;
          n++;
          doScanQuiet();
        }
        if (n) refresh();
      };
      function doScanQuiet() {
        const phys = {};
        Object.values(devs).forEach(d => (phys[d.tag] = terminal(d)));
        rt.scan(phys, scanMs);
        trace.push(rt.mem);
      }
      select(preset.id);
      raf = requestAnimationFrame(t => ((last = t), loop(t)));
      return () => {
        cancelAnimationFrame(raf);
        trace && trace.dispose();
      };
    }
  });

  /* ------------------------------------------------------------------ */
  /*  RACK EXPLORER                                                       */
  /* ------------------------------------------------------------------ */
  const PARTS = {
    psu: {
      name: 'Power supply (PSU)',
      what: 'Turns the incoming mains voltage (for example 120 or 230 V AC) into a steady 24 V DC that feeds the CPU, the I/O modules and often the sensors.',
      notice:
        'Look for the green "DC OK" light. Size the supply for the total load plus about 20 to 25 % spare, and protect each branch with its own fuse or breaker.',
      safety: 'The mains side of a supply can kill. Only qualified people open or wire it.'
    },
    cpu: {
      name: 'CPU (processor)',
      what: 'The brain. It stores the program and the data, runs the scan, and talks to the other modules over the backplane. The mode switch or software chooses RUN (execute) or STOP (program).',
      notice:
        'The LEDs tell the story: RUN (green) means the program is executing, STOP (amber) means it is halted, ERROR (red) means a fault. In slow motion an orange frame lights around the CPU while it solves the logic.',
      safety: 'Putting a PLC into RUN can start machinery. Check that the area is clear first.'
    },
    di: {
      name: 'Digital input module',
      what: 'Reads on/off signals from pushbuttons, limit switches and sensors. Each terminal sees a voltage (for example 24 V DC) as 1 and no voltage as 0, and its LED shows what the PLC sees.',
      notice:
        'Click the green START button on the test station. Input LED 0 lights at once; in slow motion you can watch the CPU pick it up on the next "read inputs" step. If the LED is off but the button is pressed, the problem is in the wiring or the sensor, not the program.',
      safety: 'Inputs are not isolation points. A dead input LED never proves a circuit is safe to touch.'
    },
    do: {
      name: 'Digital output module',
      what: 'Switches loads on and off: lamps, relay coils, solenoid valves, contactor coils. The three main types are relay (any voltage, slow, wears), transistor (DC only, fast, silent) and triac (AC only).',
      notice:
        'Output LED 0 follows the program. The RUN lamp lights when relay 0 closes its contact: turn on "See inside" to watch it pull in. A lit LED means the PLC is asking for it, not that the load really moved.',
      safety: 'A relay output switches a real, possibly hazardous voltage even when the PLC is in STOP.'
    },
    ai: {
      name: 'Analog input module',
      what: 'Measures a range, not just on/off: for example a 4 to 20 mA signal from a level or pressure transmitter, converted to a number (counts) the program can scale.',
      notice:
        'The tank lab later shows 4 mA = empty and 20 mA = full. A reading near 0 mA means a broken wire, which is why the scale starts at 4 mA.',
      safety: 'Never assume a loop is dead: it can still carry current from its own supply.'
    },
    com: {
      name: 'Communication module',
      what: 'Connects the PLC to networks: Ethernet for programming, HMIs, SCADA and other PLCs, or fieldbus links to drives and remote I/O. Protocols include Modbus, EtherNet/IP, PROFINET and OPC UA.',
      notice:
        'The activity LED flickers whenever data moves. The Network lab shows what travels over those cables.',
      safety: 'An open network port is an open door. Keep control networks separate from office networks.'
    },
    station: {
      name: 'Test station (START and RUN)',
      what: 'A field pushbutton wired through the wiring duct to input I0.0, and a pilot light wired to relay output Q0.0. The program has one rung: when I0.0 is on, turn Q0.0 on.',
      notice:
        'Switch the scan to slow motion and hold START. The input LED lights straight away, but the lamp waits until the CPU has read the inputs, solved the rung and written the outputs.',
      safety: 'Field devices on a real panel can carry control voltage even when the PLC is in STOP.'
    }
  };
  register('rack', {
    title: 'Inside a PLC: 3D rack explorer',
    async mount(panel) {
      const grid = el('div', { class: 'lab-grid' });
      panel.append(grid);
      const stageWrap = el('div', { class: 'stage-wrap' });
      const side = el('div', { class: 'side' });
      grid.append(stageWrap, side);
      const { ctl } = await mountStage(stageWrap, Scenes.rack, 'tall');
      if (!ctl) {
        side.append(
          note('warn', 'The 3D view needs WebGL. Try a different browser. The explanations below still work.')
        );
      }
      const card = el('div', { class: 'infocard', 'aria-live': 'polite' });
      const show = id => {
        card.innerHTML = '';
        if (!id) {
          card.append(
            el('h4', { text: 'A modular PLC' }),
            el('p', {
              text: 'Pick a part, or click one in the 3D view. A real PLC is a row of modules on a DIN rail, all talking over a shared backplane bus. In slow motion an orange pulse runs along the top of the modules each time the CPU reads its inputs and writes its outputs.'
            })
          );
          return;
        }
        const p = PARTS[id];
        card.append(
          el('h4', { text: p.name }),
          el('p', { text: p.what }),
          el('p', { class: 'see', html: '<b>What to notice:</b> ' }),
          note('safe', '<b>Safety:</b> ' + p.safety)
        );
        card.querySelector('.see').append(p.notice);
      };
      const list = el('div', { class: 'seg vert', role: 'group', 'aria-label': 'PLC parts' });
      const btns = {};
      Object.keys(PARTS).forEach(id => {
        const b = button(PARTS[id].name, () => (ctl ? ctl.select(id) : show(id)), {
          'aria-pressed': 'false'
        });
        list.append(b);
        btns[id] = b;
      });
      const mark = id =>
        Object.entries(btns).forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === id)));
      const press = button('Press START (field pushbutton)', () => ctl && ctl.press(), {
        'aria-pressed': 'false'
      });
      const xray = button(
        'See inside',
        () => {
          if (!ctl) return;
          ctl.setXray(!ctl.getXray());
          xray.setAttribute('aria-pressed', String(ctl.getXray()));
        },
        { 'aria-pressed': 'false' }
      );
      const speed = segmented(
        'Scan speed',
        [
          ['teach', 'Slow-motion scan'],
          ['real', 'Real time']
        ],
        'teach',
        v => (ctl ? ctl.setScanSpeed(v) : null)
      );
      // the scan, step by step: which phase is running and what the CPU's memory holds
      const phases = [
        ['in', '1 · Read inputs'],
        ['logic', '2 · Solve logic'],
        ['out', '3 · Write outputs']
      ].map(([id, t]) => el('span', { class: 'scan-step', 'data-step': id, text: t }));
      const memory = el('p', { class: 'mono small scan-memory', text: 'I0.0 = 0 · Q0.0 = 0 · lamp off' });
      const scanCard = el(
        'div',
        { class: 'phasecard scan-card' },
        el('div', { class: 'scan-steps' }, ...phases),
        memory
      );
      const ex = range(
        'Pull the rack apart',
        0,
        100,
        0,
        1,
        v => ctl && ctl.setExplode(v / 100),
        v => v + ' %'
      );
      let tourT = 0;
      const stopTour = () => {
        clearInterval(tourT);
        tourT = 0;
        tourBtn.textContent = 'Take the guided tour';
      };
      const tourBtn = button('Take the guided tour', () => {
        if (tourT) return stopTour();
        if (!ctl) return;
        ctl.setExplode(1);
        ex.set(100);
        const ids = Object.keys(PARTS);
        let i = 0;
        ctl.select(ids[0]);
        tourBtn.textContent = 'Stop the tour';
        tourT = setInterval(() => {
          i++;
          if (i >= ids.length) return stopTour();
          ctl.select(ids[i]);
        }, 6500);
      });
      side.append(
        card,
        list,
        el(
          'div',
          { class: 'row' },
          press,
          xray,
          button('Overview', () => (stopTour(), ctl ? ctl.overview() : show(null)))
        ),
        speed,
        scanCard,
        ex,
        tourBtn
      );
      if (ctl) {
        ctl.onSelect((ev, v) => {
          if (ev === 'select') (mark(v), show(v));
          if (ev === 'button') press.setAttribute('aria-pressed', String(v));
          if (ev === 'scan') {
            phases.forEach(p =>
              p.classList.toggle('on', v.phase === 'all' ? v.ready : p.dataset.step === v.phase)
            );
            memory.textContent =
              'I0.0 = ' +
              (v.iImg ? 1 : 0) +
              ' · Q0.0 = ' +
              (v.qImg ? 1 : 0) +
              ' · lamp ' +
              (v.lamp ? 'ON' : 'off');
          }
        });
      }
      show(null);
      return () => {
        stopTour();
        ctl && ctl.dispose();
      };
    }
  });

  /* ------------------------------------------------------------------ */
  /*  SCAN THEATER                                                        */
  /* ------------------------------------------------------------------ */
  register('scan', {
    title: 'The scan cycle: 3D theater',
    async mount(panel) {
      const grid = el('div', { class: 'lab-grid' });
      panel.append(grid);
      const stageWrap = el('div', { class: 'stage-wrap' });
      const side = el('div', { class: 'side' });
      grid.append(stageWrap, side);
      const { ctl } = await mountStage(stageWrap, Scenes.scan, 'tall');
      if (!ctl) {
        side.append(
          note('warn', 'The 3D view needs WebGL. Use the Ladder workbench to practise the same logic.')
        );
        return () => {};
      }
      const cap = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const rows = el('table', { class: 'iotable' });
      const devBtns = {};
      const devs = el('div', { class: 'seg', role: 'group', 'aria-label': 'Field devices' });
      [
        ['START', 'START button'],
        ['STOP', 'STOP button (normally closed)'],
        ['SENSOR', 'Box sensor']
      ].forEach(([id, t]) => {
        const b = button(t + ': released', () => ctl.toggle(id), { 'aria-pressed': 'false' });
        devBtns[id] = b;
        devs.append(b);
      });
      const modeSeg = segmented(
        'Scan mode',
        [
          ['run', 'Run'],
          ['step', 'Step through']
        ],
        'run',
        m => ctl.setMode(m)
      );
      const stepBtn = button('Next phase', () => ctl.step(), { disabled: true });
      const spd = segmented(
        'Speed',
        [
          [0.5, '0.5×'],
          [1, '1×'],
          [2, '2×'],
          [4, '4×']
        ],
        1,
        v => ctl.setSpeed(v)
      );
      const focus = el(
        'div',
        { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
        ...[
          ['overview', 'Overview'],
          ['inputs', 'Inputs'],
          ['program', 'Program'],
          ['outputs', 'Outputs']
        ].map(([v, t]) => button(t, () => ctl.focus(v)))
      );
      const challenges = el(
        'ol',
        { class: 'tips' },
        el('li', { text: 'Step through one scan. Which phase changes the motor? (Only WRITE.)' }),
        el('li', {
          text: 'Click START. Run: the motor starts. Click START again to release: the motor stays on. Why? (The seal-in contact in rung 1.)'
        }),
        el('li', {
          text: 'In Step mode, stop at SOLVE, then click STOP. Does this scan notice? Watch the orange "changed!" tag. (No: the PLC uses the frozen copy. It sees it next scan.)'
        }),
        el('li', {
          text: 'Turn on the sensor while the motor runs: the lamp turns on. Break the AND: release the sensor.'
        })
      );
      side.append(
        cap,
        devs,
        el('div', { class: 'row' }, modeSeg, stepBtn),
        spd,
        focus,
        rows,
        el('div', { class: 'tipbox' }, el('b', { text: 'Try this' }), challenges),
        button('Reset', () => ctl.reset())
      );
      const ladderHost = el('div', {
        class: 'lv-host',
        role: 'region',
        'aria-label': 'Ladder program of the scan theater',
        tabindex: '0'
      });
      panel.append(el('h4', { text: 'The program the PLC is running' }), ladderHost);
      const lv = new LadderView.View(ladderHost, ctl.prog);
      const upd = st => {
        cap.innerHTML = '';
        cap.append(el('b', { text: st.phaseTitle }), el('p', { text: st.phaseText }));
        if (st.stale.length)
          cap.append(
            el('p', {
              class: 'warn',
              text:
                'Changed after the READ phase, so the PLC has not seen it yet: ' + st.stale.join(', ') + '.'
            })
          );
        stepBtn.disabled = !st.waiting;
        Object.entries(devBtns).forEach(([id, b]) => {
          const on = st.dev[id];
          b.setAttribute('aria-pressed', String(on));
          const word = id === 'SENSOR' ? (on ? 'box present' : 'clear') : on ? 'pressed' : 'released';
          b.textContent =
            { START: 'START button', STOP: 'STOP button (normally closed)', SENSOR: 'Box sensor' }[id] +
            ': ' +
            word;
        });
        rows.innerHTML =
          '<caption>Scan #' +
          st.scans +
          '</caption><thead><tr><th scope="col">Tag</th><th scope="col">Terminal now</th><th scope="col">Frozen copy (input image)</th></tr></thead>';
        const tb = el('tbody');
        ['START', 'STOP', 'SENSOR'].forEach(t =>
          tb.append(
            el(
              'tr',
              {},
              el('th', { scope: 'row', text: t }),
              el('td', { text: String(+st.terminals[t]) }),
              el('td', { text: String(+st.snapshot[t]) })
            )
          )
        );
        rows.append(tb);
        lv.update(ctl.rt);
      };
      ctl.onState(upd);
      upd(ctl.state());
      const t = setInterval(() => ctl.rt.flows && lv.update(ctl.rt), 250);
      return () => {
        clearInterval(t);
        ctl.dispose();
      };
    }
  });

  return { register, labs, el, button, segmented, field, range, note, mountStage, PRESETS, inferIO, nextId };
})();
