const Parallel = {
  loads: { none: 'Empty', bulb: 'Bulb (10 Ω)', resistor: 'Resistor (20 Ω)', wire: 'Bare wire (0.1 Ω)' },
  ohms: { bulb: 10, resistor: 20, wire: 0.1 },
  level: (kind, P) =>
    kind !== 'bulb' ? 'n/a' : P < 0.05 ? 'off' : P < 0.3 ? 'dim' : P < 1.5 ? 'normal' : 'overdriven',
  solve(branches, V = 3, r = 0.5) {
    const act = branches.filter(b => b.load !== 'none' && b.closed);
    const base = branches.map(b => ({
      load: b.load,
      closed: b.closed,
      I: 0,
      P: 0,
      level: b.load === 'bulb' ? 'off' : 'n/a'
    }));
    if (act.length === 0) return { state: 'open', V, Rpar: 0, I: 0, Vterm: V, branches: base };
    const G = act.reduce((s, b) => s + 1 / Parallel.ohms[b.load], 0),
      Rpar = 1 / G,
      I = V / (r + Rpar),
      Vt = I * Rpar;
    const res = branches.map(b => {
      if (b.load === 'none' || !b.closed)
        return { load: b.load, closed: b.closed, I: 0, P: 0, level: b.load === 'bulb' ? 'off' : 'n/a' };
      const R = Parallel.ohms[b.load],
        bi = Vt / R,
        P = (Vt * Vt) / R;
      return { load: b.load, closed: b.closed, I: bi, P, level: Parallel.level(b.load, P) };
    });
    const short = act.some(b => b.load === 'wire');
    return { state: short ? 'short' : 'ok', V, Rpar, I, Vterm: Vt, branches: res };
  }
};
const Logic = {
  preset: 3,
  scan(s, i) {
    const rung = !!(i.a || i.b) && !i.stop;
    const acc = rung ? Math.min(s.acc + 1, Logic.preset) : 0;
    return { rung, acc, done: rung && acc >= Logic.preset, out: rung && acc >= Logic.preset };
  }
};
const PARALLEL_LAB = {
  id: 'parallel',
  title: 'Parallel circuits',
  after: 'circuit',
  render(p, h) {
    const { $, out } = h,
      opts = Object.entries(Parallel.loads)
        .map(([k, v]) => `<option value="${k}">${v}</option>`)
        .join('');
    const init = ['bulb', 'bulb', 'none'];
    p.innerHTML = `<h3>Parallel circuits</h3><p>Each branch connects straight across the 3 V battery. Choose a part and a switch for each branch, then compare with the series builder.</p><div class="controls">${init.map((v, i) => `<label>Branch ${i + 1} part<select id="pL${i}">${opts}</select></label><label><input id="pC${i}" type="checkbox" checked> Branch ${i + 1} switch closed</label>`).join('')}</div><svg id="pSvg" class="visual" viewBox="0 0 900 300" role="img" aria-label="Three parallel branches across a battery"></svg><div class="readout" id="labResult" role="status"></div><p class="challenge"><b>Virtual only.</b> A bare wire across a real battery or outlet can cause burns, fires, or explosions. Never try it.</p>`;
    init.forEach((v, i) => {
      $('pL' + i).value = v;
    });
    const draw = () => {
      const br = init.map((_, i) => ({ load: $('pL' + i).value, closed: $('pC' + i).checked })),
        r = Parallel.solve(br);
      const col = {
        off: '#2a3447',
        dim: '#8a7a3a',
        normal: '#ffda75',
        overdriven: '#fff3b0',
        'n/a': '#2a3447'
      };
      let g = '<path d="M80 40V260M820 40V260" stroke="#cfe0f2" stroke-width="6"/>';
      br.forEach((b, i) => {
        const y = 70 + i * 80,
          x = 450,
          q = r.branches[i],
          on = q.I > 0;
        g += `<path d="M80 ${y}H${x - 70}M${x + 70} ${y}H820" stroke="${on ? '#82e8d0' : '#506682'}" stroke-width="5"/><rect x="${x - 70}" y="${y - 26}" width="140" height="52" rx="8" fill="#10294f" stroke="${b.load === 'none' ? '#ff9f6a' : '#8da2be'}" stroke-width="3"/>`;
        if (b.load === 'bulb')
          g += `<circle cx="${x - 40}" cy="${y}" r="14" fill="${col[q.level]}" stroke="#fff" stroke-width="2"/>`;
        g += `<text x="${x + 10}" y="${y + 5}" text-anchor="middle" fill="#f2f7ff" font-size="13">${Parallel.loads[b.load].replace(/ \(.*\)/, '')}${b.closed ? '' : ' (switch open)'}</text><text x="${x}" y="${y - 32}" text-anchor="middle" fill="#bdcce0" font-size="12">Branch ${i + 1}: ${(q.I * 1000).toFixed(0)} mA</text>`;
      });
      $('pSvg').innerHTML = g;
      const lit = r.branches.filter(b => b.load === 'bulb' && b.I > 0).length;
      out(
        {
          open: 'No complete branch: nothing is connected across the battery, so no current flows.',
          short: `Short circuit! A bare-wire branch lets about ${r.I.toFixed(1)} A flow, and the other branches go dark because almost no voltage is left for them.`,
          ok: `Battery current ${(r.I * 1000).toFixed(0)} mA. Each branch sees about ${r.Vterm.toFixed(2)} V, so branches do not steal voltage from each other. Combined resistance ${r.Rpar.toFixed(1)} Ω. ${lit} bulb(s) lit.`
        }[r.state]
      );
    };
    init.forEach((_, i) => {
      $('pL' + i).onchange = draw;
      $('pC' + i).onchange = draw;
    });
    draw();
  }
};
const LOGIC_LAB = {
  id: 'logic',
  title: 'PLC: OR logic and timer',
  after: 'plc',
  render(p, h) {
    const { $, out } = h;
    p.innerHTML = `<h3>PLC: OR logic and on-delay timer</h3><p class="challenge">Goal: start the output from either button. The output turns on only after the rung has been true for ${Logic.preset} scans in a row.</p><div class="controls"><button id="gA" aria-pressed="false">Hold START A</button> <button id="gB" aria-pressed="false">Hold START B</button> <button id="gS" aria-pressed="false">Hold STOP</button></div><div class="row"><button id="gScan">Run one scan</button><button id="gReset">Reset</button></div><div class="readout" id="labResult" role="status"></div><p>START A and START B are in parallel (OR). STOP is normally closed in series (AND NOT). The timer counts one per scan while the rung is true and resets the moment it goes false.</p><p class="challenge"><b>Learning example only.</b> Real stop and emergency-stop functions need properly designed hardwired or safety-rated circuits.</p>`;
    const st = { acc: 0, a: false, b: false, stop: false, scans: 0, out: false };
    const draw = msg => {
      const r = Logic.scan(st, { a: st.a, b: st.b, stop: st.stop });
      out(
        `${msg || ''}Rung would be ${r.rung ? 'TRUE' : 'FALSE'}. Timer after the next scan: ${r.acc} of ${Logic.preset}. Output now ${st.out ? 'ON' : 'OFF'}; after the next scan ${r.out ? 'ON' : 'OFF'}. Scans run: ${st.scans}.`
      );
    };
    const tog = (id, k) => {
      $(id).onclick = () => {
        st[k] = !st[k];
        $(id).setAttribute('aria-pressed', st[k]);
        draw();
      };
    };
    tog('gA', 'a');
    tog('gB', 'b');
    tog('gS', 'stop');
    $('gScan').onclick = () => {
      const r = Logic.scan(st, { a: st.a, b: st.b, stop: st.stop });
      st.acc = r.acc;
      st.out = r.out;
      st.scans++;
      draw();
    };
    $('gReset').onclick = () => {
      Object.assign(st, { acc: 0, a: false, b: false, stop: false, scans: 0, out: false });
      ['gA', 'gB', 'gS'].forEach(i => $(i).setAttribute('aria-pressed', 'false'));
      draw('Reset. ');
    };
    draw();
  }
};
if (typeof EXTRA_LABS !== 'undefined') {
  EXTRA_LABS.push(PARALLEL_LAB);
  EXTRA_LABS.push(LOGIC_LAB);
}
if (typeof module !== 'undefined') module.exports = { Parallel, Logic, PARALLEL_LAB, LOGIC_LAB };
