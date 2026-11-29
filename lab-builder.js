const Builder = {
  parts: {
    gap: 'Empty gap',
    wire: 'Wire',
    battery: 'Battery (3 V)',
    swclosed: 'Switch (closed)',
    swopen: 'Switch (open)',
    bulb: 'Bulb (10 Ω)',
    resistor: 'Resistor (20 Ω)'
  },
  solve: list => {
    const n = k => list.filter(x => x === k).length,
      bat = n('battery'),
      V = 3 * bat;
    if (bat === 0) return { state: 'nobattery', V: 0, R: 0, I: 0, P: 0, level: 'off', bulbs: n('bulb') };
    if (n('gap') || n('swopen'))
      return { state: 'open', V, R: 0, I: 0, P: 0, level: 'off', bulbs: n('bulb') };
    const R = 0.5 * bat + 0.1 * n('wire') + 10 * n('bulb') + 20 * n('resistor'),
      I = V / R,
      loads = n('bulb') + n('resistor');
    if (loads === 0) return { state: 'short', V, R, I, P: 0, level: 'off', bulbs: 0 };
    const P = I * I * 10,
      level =
        n('bulb') === 0 ? 'off' : P < 0.05 ? 'off' : P < 0.3 ? 'dim' : P < 1.5 ? 'normal' : 'overdriven';
    return { state: 'ok', V, R, I, P, level, bulbs: n('bulb') };
  }
};
const BUILDER_LAB = {
  id: 'builder',
  title: 'Circuit builder',
  after: 'circuit',
  render(p, h) {
    const { $, out } = h,
      opts = Object.entries(Builder.parts)
        .map(([k, v]) => `<option value="${k}">${v}</option>`)
        .join('');
    const init = ['battery', 'swclosed', 'gap', 'gap', 'wire'];
    p.innerHTML = `<h3>Circuit builder</h3><p>Pick a part for each of the five places around the loop. The loop is a single series circuit. A virtual battery gives 3 V and has a little internal resistance; wires have a tiny resistance.</p><div class="controls">${init.map((v, i) => `<label>Place ${i + 1}<select id="bS${i}">${opts}</select></label>`).join('')}</div><svg id="bSvg" class="visual" viewBox="0 0 900 300" role="img" aria-label="A loop with five places for circuit parts"></svg><div class="readout" id="labResult" role="status"></div><h4>Challenges</h4><ul id="bChal"></ul><p class="challenge"><b>Virtual only.</b> A short circuit across a real battery or outlet can cause burns, fires, or explosions. Never try it.</p>`;
    init.forEach((v, i) => {
      $('bS' + i).value = v;
    });
    const done = { light: false, dim: false, bright: false, short: false };
    const pos = [
      [230, 60],
      [450, 60],
      [670, 60],
      [610, 240],
      [290, 240]
    ];
    const draw = () => {
      const list = init.map((_, i) => $('bS' + i).value),
        r = Builder.solve(list),
        flow = r.state === 'ok' || r.state === 'short';
      if (r.state === 'ok' && r.bulbs > 0 && r.level !== 'off') done.light = true;
      if (r.level === 'dim') done.dim = true;
      if (r.level === 'overdriven') done.bright = true;
      if (r.state === 'short') done.short = true;
      const wc = flow ? '#82e8a4' : '#706962',
        glow = { off: '#3c3835', dim: '#8a7a3a', normal: '#ffda75', overdriven: '#fff3b0' }[r.level];
      let g = `<path d="M120 60H780V240H120Z" fill="none" stroke="${wc}" stroke-width="6"/>`;
      list.forEach((k, i) => {
        const [x, y] = pos[i],
          lbl = Builder.parts[k].replace(/ \(.*\)/, '');
        g += `<rect x="${x - 62}" y="${y - 30}" width="124" height="60" rx="8" fill="#352f2a" stroke="${k === 'gap' ? '#ff9f6a' : '#b0a79b'}" stroke-width="3" ${k === 'gap' ? 'stroke-dasharray="6 5"' : ''}/>`;
        if (k === 'bulb')
          g += `<circle cx="${x}" cy="${y - 4}" r="16" fill="${glow}" stroke="#fff" stroke-width="2"/>`;
        g += `<text x="${x}" y="${y + (k === 'bulb' ? 24 : 6)}" text-anchor="middle" fill="#faf9f7" font-size="14">${lbl}</text><text x="${x}" y="${y - 38}" text-anchor="middle" fill="#ddd2c0" font-size="12">${i + 1}</text>`;
      });
      $('bSvg').innerHTML = g;
      const msg = {
        nobattery: 'No battery: nothing pushes current around the loop.',
        open: 'Open circuit: there is an empty gap or an open switch, so no current flows.',
        short: `Short circuit! Current ≈ ${r.I.toFixed(1)} A with nothing to limit it. A real battery would get hot fast.`,
        ok:
          `Total voltage ${r.V} V, total resistance ${r.R.toFixed(1)} Ω, current ${(r.I * 1000).toFixed(0)} mA. ` +
          (r.bulbs > 0
            ? `Each bulb gets about ${r.P.toFixed(2)} W: ${{ off: 'too little to glow', dim: 'dim', normal: 'normal brightness', overdriven: 'very bright (a real bulb could burn out)' }[r.level]}.`
            : 'There is no bulb in the loop.')
      }[r.state];
      out(msg);
      $('bChal').innerHTML = [
        ['light', 'Light the bulb.'],
        ['dim', 'Make the bulb glow dimly.'],
        ['bright', 'Make the bulb very bright.'],
        ['short', 'Create a short circuit (virtual only) and read the warning.']
      ]
        .map(([k, t]) => `<li>${done[k] ? '✓ Done: ' : 'Not yet: '}${t}</li>`)
        .join('');
    };
    init.forEach((_, i) => {
      $('bS' + i).onchange = draw;
    });
    draw();
  }
};
if (typeof EXTRA_LABS !== 'undefined') EXTRA_LABS.push(BUILDER_LAB);
if (typeof module !== 'undefined') module.exports = { Builder, BUILDER_LAB };
