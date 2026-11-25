/* Draws a parsed PLC program (plc-engine.js) as ladder logic and animates the power flow, and
   records a timing diagram of chosen tags. Both are plain SVG / canvas, so they work everywhere. */
const LadderView = (() => {
  const CW = 96, // width of one cell
    RH = 84, // height of one row
    LEFT = 34,
    TOP = 34,
    SVGNS = 'http://www.w3.org/2000/svg';
  const BOX_OPS = new Set([
    'TON',
    'TOF',
    'RTO',
    'CTU',
    'RES',
    'MOV',
    'ADD',
    'SUB',
    'MUL',
    'DIV',
    'EQU',
    'NEQ',
    'GRT',
    'GEQ',
    'LES',
    'LEQ'
  ]);
  const OUT_OPS = PLCEngine.OUTPUT_OPS;
  const esc = s =>
    String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const width = n => {
    if (n.k === 'ins') return BOX_OPS.has(n.op) ? (n.op === 'RES' ? 1.7 : 2.1) : 1;
    if (n.k === 'series') return n.items.reduce((s, i) => s + width(i), 0);
    return Math.max(...n.branches.map(width));
  };
  const height = n => {
    if (n.k === 'ins') return 1;
    if (n.k === 'series') return Math.max(...n.items.map(height));
    return n.branches.reduce((s, b) => s + height(b), 0);
  };
  const isOut = n =>
    n.k === 'ins' ? OUT_OPS.has(n.op) && !['MOV', 'ADD', 'SUB', 'MUL', 'DIV', 'RES'].includes(n.op) : false;
  const hasOutput = n =>
    n.k === 'ins'
      ? OUT_OPS.has(n.op)
      : n.k === 'series'
        ? n.items.some(hasOutput)
        : n.branches.some(hasOutput);

  const fmtMs = ms => (ms / 1000).toFixed(1) + 's';

  class View {
    /** program from PLCEngine.parse; opts: {names:{TAG:'label'}, onToggle(tag), inputs:[tags]} */
    constructor(host, program, opts = {}) {
      this.host = host;
      this.program = program;
      this.opts = opts;
      this.names = opts.names || {};
      this.inputs = new Set(opts.inputs || []);
      this.build();
    }
    build() {
      const prog = this.program;
      // split every rung into a condition part and an output part so coils line up on the right
      const parts = prog.rungs.map(r => {
        const items = r.root.items;
        const k = items.findIndex(hasOutput);
        const cut = k < 0 ? items.length : k;
        return { r, conds: items.slice(0, cut), outs: items.slice(cut) };
      });
      parts.forEach(p => {
        p.wc = p.conds.reduce((s, i) => s + width(i), 0);
        p.wo = p.outs.reduce((s, i) => s + width(i), 0);
        p.h = Math.max(1, ...p.conds.map(height), ...p.outs.map(height));
      });
      const W = Math.max(5, ...parts.map(p => p.wc + p.wo + (p.outs.length ? 0.4 : 0)));
      this.W = W;
      let y = TOP,
        svg = '';
      const railX2 = LEFT + W * CW + 8;
      parts.forEach((p, idx) => {
        const top = y,
          mid = top + RH / 2;
        svg += `<text class="lv-num" x="2" y="${top + 4}">${idx + 1}</text>`;
        if (p.r.comment) svg += `<text class="lv-cmt" x="${LEFT}" y="${top - 6}">${esc(p.r.comment)}</text>`;
        let x = LEFT;
        // left rail stub and power-in wire
        svg += `<path class="lv-wire" data-w="${p.r.id}:i" d="M${LEFT - 2} ${mid}H${LEFT}"/>`;
        p.conds.forEach(it => {
          svg += this.node(it, x, top);
          x += width(it) * CW;
        });
        // wire across the gap to the outputs
        const xo = LEFT + (W - p.wo) * CW;
        if (p.outs.length) {
          const lastCond = p.conds.length ? p.conds[p.conds.length - 1] : null;
          const ref = lastCond ? lastCond.id : p.r.id;
          svg += `<path class="lv-wire" data-w="${ref}:o" d="M${x} ${mid}H${xo}"/>`;
          let xx = xo;
          p.outs.forEach(it => {
            svg += this.node(it, xx, top);
            xx += width(it) * CW;
          });
          svg += `<path class="lv-wire" data-w="${p.outs[p.outs.length - 1].id}:o" d="M${xx} ${mid}H${railX2}"/>`;
        } else {
          svg += `<path class="lv-wire" data-w="${p.r.id}:o" d="M${x} ${mid}H${railX2}"/>`;
        }
        y += p.h * RH + 26;
      });
      const H = y + 4,
        Wpx = railX2 + 14;
      this.size = [Wpx, H];
      this.host.innerHTML = `<svg class="lv-svg" viewBox="0 0 ${Wpx} ${H}" width="${Wpx}" height="${H}" role="img" aria-label="${esc(this.summary())}" focusable="false"><path class="lv-rail" d="M${LEFT} ${TOP - 8}V${H - 18}M${railX2} ${TOP - 8}V${H - 18}"/>${svg}</svg>`;
      this.svg = this.host.firstChild;
      this.els = {};
      this.svg.querySelectorAll('[data-w]').forEach(e => {
        const [id, kind] = e.getAttribute('data-w').split(':');
        (this.els[id] = this.els[id] || {})[kind] = e;
      });
      this.svg.querySelectorAll('[data-s]').forEach(e => {
        (this.els[e.getAttribute('data-s')] = this.els[e.getAttribute('data-s')] || {}).sym = e;
      });
      if (this.opts.onToggle)
        this.svg.querySelectorAll('[data-tog]').forEach(e => {
          e.addEventListener('click', () => this.opts.onToggle(e.getAttribute('data-tog')));
        });
    }
    summary() {
      return (
        `Ladder logic with ${this.program.rungs.length} rung${this.program.rungs.length === 1 ? '' : 's'}. ` +
        this.program.rungs.map((r, i) => `Rung ${i + 1}: ${PLCEngine.toBoolean(r.root)}`).join('. ')
      );
    }
    label(tag) {
      return this.names[tag] ? this.names[tag] : tag;
    }
    node(n, x, top) {
      const mid = top + RH / 2;
      if (n.k === 'series') {
        let s = '',
          xx = x;
        n.items.forEach(i => {
          s += this.node(i, xx, top);
          xx += width(i) * CW;
        });
        return s;
      }
      if (n.k === 'par') {
        const w = width(n) * CW;
        let s = '',
          yy = top;
        const lines = [];
        n.branches.forEach(b => {
          const bm = yy + RH / 2;
          lines.push(bm);
          let xx = x;
          b.items.forEach(i => {
            s += this.node(i, xx, yy);
            xx += width(i) * CW;
          });
          if (xx < x + w) s += `<path class="lv-wire" data-w="${b.id}:o" d="M${xx} ${bm}H${x + w}"/>`;
          yy += height(b) * RH;
        });
        s += `<path class="lv-wire" data-w="${n.id}:i" d="M${x} ${lines[0]}V${lines[lines.length - 1]}"/>`;
        s += `<path class="lv-wire" data-w="${n.id}:o" d="M${x + w} ${lines[0]}V${lines[lines.length - 1]}"/>`;
        return s;
      }
      const w = width(n) * CW;
      const cx = x + w / 2;
      const a = n.args;
      const tog =
        this.inputs.has(a[0]) && (n.op === 'XIC' || n.op === 'XIO')
          ? ` data-tog="${esc(a[0])}" style="cursor:pointer"`
          : '';
      let sym = '',
        l1,
        l2,
        txt = '';
      if (n.op === 'ONS') {
        l1 = cx - 22;
        l2 = cx + 22;
        sym = `<g class="lv-sym lv-boxsym" data-s="${n.id}"><rect class="lv-boxrect" x="${l1}" y="${mid - 15}" width="44" height="30" rx="6"/><text class="lv-in" x="${cx}" y="${mid + 5}" text-anchor="middle">ONS</text></g>`;
        txt = `<text class="lv-tag" x="${cx}" y="${mid - 26}" text-anchor="middle">${esc(this.label(a[0]))}</text><text class="lv-val" data-v="${n.id}" x="${cx}" y="${mid + 36}" text-anchor="middle"></text>`;
      } else if (n.op === 'XIC' || n.op === 'XIO') {
        l1 = cx - 13;
        l2 = cx + 13;
        sym =
          `<g class="lv-sym" data-s="${n.id}"${tog}><rect class="lv-hit" x="${cx - 26}" y="${mid - 32}" width="52" height="64" fill="transparent"/>` +
          `<path class="lv-bar" d="M${l1} ${mid - 17}V${mid + 17}M${l2} ${mid - 17}V${mid + 17}"/>` +
          (n.op === 'XIO'
            ? `<path class="lv-slash" d="M${l1 - 2} ${mid + 15}L${l2 + 2} ${mid - 15}"/>`
            : '') +
          `</g>`;
        txt = `<text class="lv-tag" x="${cx}" y="${mid - 26}" text-anchor="middle">${esc(this.label(a[0]))}</text><text class="lv-val" data-v="${n.id}" x="${cx}" y="${mid + 36}" text-anchor="middle"></text>`;
      } else if (n.op === 'OTE' || n.op === 'OTL' || n.op === 'OTU') {
        l1 = cx - 20;
        l2 = cx + 20;
        const c = n.op === 'OTL' ? 'L' : n.op === 'OTU' ? 'U' : '';
        sym =
          `<g class="lv-sym lv-coil" data-s="${n.id}"><path class="lv-bar" d="M${l1 + 7} ${mid - 17}Q${l1 - 6} ${mid} ${l1 + 7} ${mid + 17}M${l2 - 7} ${mid - 17}Q${l2 + 6} ${mid} ${l2 - 7} ${mid + 17}"/>` +
          (c ? `<text class="lv-in" x="${cx}" y="${mid + 5}" text-anchor="middle">${c}</text>` : '') +
          `</g>`;
        txt = `<text class="lv-tag" x="${cx}" y="${mid - 26}" text-anchor="middle">${esc(this.label(a[0]))}</text><text class="lv-val" data-v="${n.id}" x="${cx}" y="${mid + 36}" text-anchor="middle"></text>`;
      } else {
        const bw = w - 22,
          bx = x + 11,
          by = mid - 30;
        l1 = bx;
        l2 = bx + bw;
        const title = n.op;
        let body = '';
        if (PLCEngine.TIMERS.has(n.op))
          body = `<text class="lv-box1" x="${cx}" y="${by + 31}" text-anchor="middle">${esc(a[0])}  ·  PRE ${fmtMs(n.pre)}</text><text class="lv-box2" data-v="${n.id}" x="${cx}" y="${by + 47}" text-anchor="middle"></text>`;
        else if (n.op === 'CTU')
          body = `<text class="lv-box1" x="${cx}" y="${by + 31}" text-anchor="middle">${esc(a[0])}  ·  PRE ${n.pre}</text><text class="lv-box2" data-v="${n.id}" x="${cx}" y="${by + 47}" text-anchor="middle"></text>`;
        else if (n.op === 'RES')
          body = `<text class="lv-box1" x="${cx}" y="${by + 38}" text-anchor="middle">${esc(a[0])}</text>`;
        else if (n.op === 'MOV')
          body = `<text class="lv-box1" x="${cx}" y="${by + 31}" text-anchor="middle">${esc(a[0])} → ${esc(a[1])}</text><text class="lv-box2" data-v="${n.id}" x="${cx}" y="${by + 47}" text-anchor="middle"></text>`;
        else if (['ADD', 'SUB', 'MUL', 'DIV'].includes(n.op))
          body = `<text class="lv-box1" x="${cx}" y="${by + 31}" text-anchor="middle">${esc(a[0])}  ${esc(a[1])}</text><text class="lv-box2" data-v="${n.id}" x="${cx}" y="${by + 47}" text-anchor="middle"></text>`;
        else
          body = `<text class="lv-box1" x="${cx}" y="${by + 31}" text-anchor="middle">${esc(a[0])}  vs  ${esc(a[1])}</text><text class="lv-box2" data-v="${n.id}" x="${cx}" y="${by + 47}" text-anchor="middle"></text>`;
        const prog =
          PLCEngine.TIMERS.has(n.op) || n.op === 'CTU'
            ? `<rect class="lv-prog-bg" x="${bx + 8}" y="${by + 54}" width="${bw - 16}" height="4" rx="2"/><rect class="lv-prog" data-p="${n.id}" x="${bx + 8}" y="${by + 54}" width="0" height="4" rx="2" data-pw="${bw - 16}"/>`
            : '';
        sym = `<g class="lv-sym lv-boxsym" data-s="${n.id}"><rect class="lv-boxrect" x="${bx}" y="${by}" width="${bw}" height="62" rx="8"/><text class="lv-boxt" x="${cx}" y="${by + 15}" text-anchor="middle">${title}</text>${body}${prog}</g>`;
      }
      let s = '';
      s += `<path class="lv-wire" data-w="${n.id}:i" d="M${x} ${mid}H${l1}"/>`;
      s += `<path class="lv-wire" data-w="${n.id}:o" d="M${l2} ${mid}H${x + w}"/>`;
      return s + sym + txt;
    }
    /** Refresh from the runtime after a scan. */
    update(rt) {
      const flows = rt.flows;
      if (!flows) return this.clear(rt);
      this.program.rungs.forEach((r, ri) => {
        const f = flows[ri];
        const set = (id, kind, v) => {
          const e = this.els[id] && this.els[id][kind];
          if (e) e.classList.toggle('on', !!v);
        };
        const rf = f[r.id];
        set(r.id, 'i', true);
        set(r.id, 'o', rf && rf.o);
        const walk = n => {
          const fl = f[n.id];
          if (n.k === 'ins') {
            set(n.id, 'i', fl.i);
            set(n.id, 'o', fl.o);
            this.sym(n, fl, rt.mem);
          } else if (n.k === 'series') n.items.forEach(walk);
          else {
            set(n.id, 'i', fl.i);
            set(n.id, 'o', fl.o);
            n.branches.forEach(b => {
              walk(b);
              set(b.id, 'o', f[b.id].o);
            });
          }
        };
        r.root.items.forEach(walk);
        // the wire between the last condition and the outputs
        const items = r.root.items,
          k = items.findIndex(hasOutput);
        if (k > 0) set(items[k - 1].id, 'o', f[items[k - 1].id].o);
      });
    }
    clear() {
      this.svg.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
    }
    sym(n, fl, mem) {
      const e = this.els[n.id] && this.els[n.id].sym;
      if (!e) return;
      const a = n.args;
      const v = this.svg.querySelector(`[data-v="${n.id}"]`);
      let lit = false;
      if (n.op === 'XIC') lit = !!mem[a[0]];
      else if (n.op === 'XIO') lit = !mem[a[0]];
      else if (n.op === 'ONS') lit = fl.o;
      else if (n.op === 'OTE' || n.op === 'OTL' || n.op === 'OTU') lit = !!mem[a[0]];
      else lit = fl.o;
      e.classList.toggle('lit', lit);
      if (!v) return;
      if (n.op === 'ONS') v.textContent = fl.o ? 'pulse' : 'waiting';
      else if (['XIC', 'XIO', 'OTE', 'OTL', 'OTU'].includes(n.op))
        v.textContent = mem[a[0]] ? '1 ON' : '0 OFF';
      else if (PLCEngine.TIMERS.has(n.op)) {
        const t = a[0];
        v.textContent = `ACC ${fmtMs(mem[t + '.ACC'] || 0)}  DN ${mem[t + '.DN'] ? 1 : 0}`;
        const p = this.svg.querySelector(`[data-p="${n.id}"]`);
        if (p)
          p.setAttribute(
            'width',
            (+p.getAttribute('data-pw') * Math.min(1, (mem[t + '.ACC'] || 0) / n.pre)).toFixed(1)
          );
      } else if (n.op === 'CTU') {
        const c = a[0];
        v.textContent = `ACC ${mem[c + '.ACC'] || 0}  DN ${mem[c + '.DN'] ? 1 : 0}`;
        const p = this.svg.querySelector(`[data-p="${n.id}"]`);
        if (p)
          p.setAttribute(
            'width',
            (+p.getAttribute('data-pw') * Math.min(1, (mem[c + '.ACC'] || 0) / n.pre)).toFixed(1)
          );
      } else if (n.op === 'MOV') v.textContent = `${a[1]} = ${mem[a[1]] ?? 0}`;
      else if (['ADD', 'SUB', 'MUL', 'DIV'].includes(n.op)) v.textContent = `${a[2]} = ${mem[a[2]] ?? 0}`;
      else {
        const val = x => (PLCEngine.isNum(x) ? x : (mem[x] ?? 0));
        v.textContent = `${val(a[0])}  ${val(a[1])}  →  ${fl.o ? 'TRUE' : 'false'}`;
      }
    }
  }

  /* ------------------------ timing diagram ------------------------ */
  class Trace {
    /** tracks: [{tag, label, kind:'bit'|'num', max}] ; keeps the last `keep` samples */
    constructor(host, tracks, opts = {}) {
      this.tracks = tracks;
      this.keep = opts.keep || 300;
      this.dt = opts.dt || 20;
      this.opts = opts;
      this.data = [];
      this.host = host;
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'lv-trace';
      this.canvas.setAttribute('role', 'img');
      this.canvas.setAttribute(
        'aria-label',
        'Timing diagram of ' + tracks.map(t => t.label || t.tag).join(', ')
      );
      host.appendChild(this.canvas);
      this.ro = new ResizeObserver(() => this.draw());
      this.ro.observe(host);
    }
    clear() {
      this.data = [];
      this.draw();
    }
    push(mem) {
      this.data.push(
        this.tracks.map(t => (typeof mem[t.tag] === 'boolean' ? +mem[t.tag] : +mem[t.tag] || 0))
      );
      if (this.data.length > this.keep) this.data.shift();
      this.draw();
    }
    draw() {
      const c = this.canvas,
        dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(this.host.clientWidth, 200),
        rowH = 34,
        H = this.tracks.length * rowH + 24;
      if (c.width !== W * dpr || c.height !== H * dpr) {
        c.width = W * dpr;
        c.height = H * dpr;
        c.style.width = W + 'px';
        c.style.height = H + 'px';
      }
      const g = c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#081421';
      g.fillRect(0, 0, W, H);
      const x0 = 96,
        x1 = W - 10,
        n = this.keep;
      const px = i => x0 + (i / (n - 1)) * (x1 - x0);
      // one-second gridlines (scans are simulated time)
      g.strokeStyle = 'rgba(140,170,210,.16)';
      g.fillStyle = '#9db4d0';
      g.font = '11px "Cascadia Mono", Consolas, monospace';
      g.lineWidth = 1;
      const perSec = 1000 / this.dt;
      const off = this.data.length ? this.data.length - 1 : 0;
      for (let s = 0; s <= n / perSec && !this.opts.noTime; s++) {
        const idx = off - s * perSec;
        if (idx < 0) break;
        const xx = Math.round(px(n - 1 - (off - idx))) + 0.5;
        g.beginPath();
        g.moveTo(xx, 4);
        g.lineTo(xx, H - 18);
        g.stroke();
        g.fillText(s === 0 ? 'now' : '-' + s + 's', xx - 8, H - 5);
      }
      this.tracks.forEach((t, k) => {
        const yTop = 8 + k * rowH,
          yBot = yTop + rowH - 12;
        g.fillStyle = '#cfe0f2';
        g.font = '600 12px "Segoe UI", system-ui, sans-serif';
        g.textAlign = 'left';
        g.fillText(t.label || t.tag, 8, yTop + 15);
        g.strokeStyle = 'rgba(140,170,210,.22)';
        g.beginPath();
        g.moveTo(x0, yBot + 0.5);
        g.lineTo(x1, yBot + 0.5);
        g.stroke();
        if (!this.data.length) return;
        const col = t.color || (t.kind === 'num' ? '#c4a6ff' : '#4df0c6');
        g.strokeStyle = col;
        g.lineWidth = 2;
        g.beginPath();
        const base = n - this.data.length;
        const y = v =>
          t.kind === 'num'
            ? yBot - (Math.min(v, t.max || 1) / (t.max || 1)) * (yBot - yTop)
            : v
              ? yTop + 2
              : yBot;
        this.data.forEach((row, i) => {
          const xx = px(base + i),
            yy = y(row[k]);
          if (!i) g.moveTo(xx, yy);
          else {
            if (t.kind !== 'num') g.lineTo(xx, y(this.data[i - 1][k]));
            g.lineTo(xx, yy);
          }
        });
        g.stroke();
        if (t.kind === 'num') {
          g.lineTo(px(n - 1), yBot);
          g.lineTo(px(base), yBot);
          g.fillStyle = col + '33';
          g.fill();
        }
      });
    }
    dispose() {
      this.ro.disconnect();
    }
  }

  return { View, Trace };
})();
