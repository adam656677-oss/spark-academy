// One small picture per lesson, drawn as SVG from a few shared building blocks.
// Every picture is a concept sketch on a dark "screen", never a wiring diagram.
// DIAGRAMS[id]() returns the SVG markup; lesson-extras.js holds the caption.
const Draw = (() => {
  const C = {
    wire: '#7fe8a2',
    hot: '#ffb454',
    sun: '#ffda75',
    violet: '#e0d6c5',
    red: '#ff8f8f',
    ink: '#f9f7f4',
    dim: '#beb7ad',
    fill: '#352f29',
    line: '#b0a79b'
  };
  const t = (x, y, s, o = {}) =>
    `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" fill="${o.c || C.ink}" font-size="${o.s || 12}" font-weight="${o.w || 500}">${s}</text>`;
  const p = (d, c = C.wire, w = 3, o = '') =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const box = (x, y, w, h, label, o = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${o.f || C.fill}" stroke="${o.c || C.line}" stroke-width="2"/>` +
    (label ? t(x + w / 2, y + h / 2 + 4, label, { s: o.s || 12, c: o.t }) : '');
  const arrow = (x1, y1, x2, y2, c = C.sun) => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      h = 7,
      f = n => n.toFixed(1);
    return p(
      `M${x1} ${y1}L${x2} ${y2}M${x2} ${y2}L${f(x2 - h * Math.cos(a - 0.5))} ${f(y2 - h * Math.sin(a - 0.5))}M${x2} ${y2}L${f(x2 - h * Math.cos(a + 0.5))} ${f(y2 - h * Math.sin(a + 0.5))}`,
      c,
      2.5
    );
  };
  // A sine wave from x0 across width w, centered on y0.
  const wave = (x0, y0, w, amp, cycles, phase, c, dash) => {
    let d = '';
    for (let x = 0; x <= w; x += 2)
      d +=
        (x ? 'L' : 'M') +
        (x0 + x) +
        ' ' +
        (y0 - amp * Math.sin((x / w) * cycles * 2 * Math.PI - (phase * Math.PI) / 180)).toFixed(1);
    return p(d, c, 3, dash ? `stroke-dasharray="${dash}"` : '');
  };
  const battery = (x, y) =>
    box(x - 14, y - 20, 28, 40, '') +
    p(`M${x - 6} ${y - 8}h12M${x} ${y - 14}v12M${x - 6} ${y + 10}h12`, '#fff', 2);
  const lamp = (x, y, on = true, r = 16) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? C.sun : '#56504a'}" stroke="#fff" stroke-width="2"/>`;
  const res = (x, y, w = 50) => {
    const s = w / 6;
    return p(`M${x} ${y}l${s / 2} -9l${s} 18l${s} -18l${s} 18l${s} -18l${s} 18l${s / 2} -9`, C.hot, 3);
  };
  // A coil drawn as n bumps going down from (x, y); side is 1 (bulge right) or -1 (left).
  const coil = (x, y, n, side = 1, c = C.hot, step = 14) => {
    let d = `M${x} ${y}`;
    for (let i = 0; i < n; i++) d += `q${side * 16} ${step / 2} 0 ${step}`;
    return p(d, c, 3);
  };
  // Boxes joined by arrows, left to right. loop draws a return arrow underneath.
  const flow = (labels, loop) => {
    const n = labels.length,
      w = Math.min(92, (300 - (n - 1) * 16) / n),
      gap = (300 - n * w) / (n - 1 || 1),
      y = loop ? 62 : 75;
    let g = '';
    labels.forEach((l, i) => {
      const x = 10 + i * (w + gap),
        lines = l.split('|');
      g += box(x, y, w, 46, '');
      lines.forEach(
        (s, k) => (g += t(x + w / 2, y + 27 + (k - (lines.length - 1) / 2) * 14, s, { s: 11.5, w: 600 }))
      );
      if (i < n - 1) g += arrow(x + w + 2, y + 23, x + w + gap - 2, y + 23);
    });
    if (loop)
      g +=
        p(`M${10 + (n - 1) * (w + gap) + w / 2} ${y + 48}v24H${10 + w / 2}`, C.sun, 2.5) +
        arrow(10 + w / 2, y + 72, 10 + w / 2, y + 50) +
        t(160, y + 92, loop, { c: C.dim, s: 11.5 });
    return g;
  };
  let svgId = 0;
  const svg = (label, body) => {
    const id = 'spark-diagram-' + ++svgId;
    return `<svg class="diagram" viewBox="0 0 320 190" role="img" aria-label="${label}">
      <defs>
        <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#263541"/>
          <stop offset="0.55" stop-color="#121b24"/>
          <stop offset="1" stop-color="#090e14"/>
        </linearGradient>
        <pattern id="${id}-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="#9bb0c2" stroke-opacity=".09" stroke-width=".7"/>
        </pattern>
        <linearGradient id="${id}-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".16"/>
          <stop offset=".22" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="1" stop-color="#000000" stop-opacity=".22"/>
        </linearGradient>
      </defs>
      <rect width="320" height="190" rx="9" fill="url(#${id}-bg)"/>
      <rect width="320" height="190" rx="9" fill="url(#${id}-grid)"/>
      <rect width="320" height="190" rx="9" fill="url(#${id}-edge)"/>
      <path d="M10 8H310" stroke="#ffffff" stroke-opacity=".18"/>
      <path d="M10 182H310" stroke="#ffffff" stroke-opacity=".1"/>
      <path d="M8 18V8H18M302 8H312V18M8 172V182H18M302 182H312V172" fill="none" stroke="#ffb454" stroke-opacity=".7" stroke-width="1.5"/>
      ${body}
    </svg>`;
  };
  return { C, t, p, box, arrow, wave, battery, lamp, res, coil, flow, svg };
})();

const DIAGRAMS = (() => {
  const { C, t, p, box, arrow, wave, battery, lamp, res, coil, flow, svg } = Draw;
  const axis = p('M20 95H300', '#706962', 1.5);
  return {
    safety: () =>
      svg(
        'Three steps: spot the damage, stay back, tell an adult',
        flow(['Damaged|cord or part', 'Stay back,|do not touch', 'Tell a|trusted adult']) +
          t(160, 40, 'See it. Leave it. Report it.', { s: 15, w: 700, c: C.sun })
      ),
    single: () =>
      svg(
        'One sine wave rising above and falling below a center line',
        axis +
          wave(20, 95, 280, 55, 2, 0, C.wire) +
          p('M20 170H160', C.sun, 2) +
          p('M20 164v12M160 164v12', C.sun, 2) +
          t(90, 185, 'one cycle', { c: C.sun }) +
          t(56, 30, '+', { s: 18 }) +
          t(126, 168, '−', { s: 18 })
      ),
    transformer: () =>
      svg(
        'Two coils on an iron core, one with more turns than the other',
        box(120, 30, 80, 130, '', { f: '#3b3834' }) +
          box(138, 48, 44, 94, '', { f: '#171412' }) +
          coil(120, 46, 7, -1, C.wire) +
          coil(200, 74, 3, 1, C.hot) +
          t(60, 90, '120 V', { s: 16, w: 700, c: C.wire }) +
          t(60, 108, 'many turns', { c: C.dim }) +
          t(262, 90, '24 V', { s: 16, w: 700, c: C.hot }) +
          t(262, 108, 'few turns', { c: C.dim }) +
          t(160, 180, 'iron core', { c: C.dim })
      ),
    split: () =>
      svg(
        'A transformer winding with a center tap giving two hots and a neutral',
        coil(70, 32, 9, -1, C.hot) +
          p('M70 32H250', C.wire) +
          p('M70 95H250', '#fff') +
          p('M70 158H250', C.violet) +
          t(280, 36, 'Hot 1', { c: C.wire, w: 700 }) +
          t(282, 99, 'Neutral', { c: '#fff', w: 700 }) +
          t(280, 162, 'Hot 2', { c: C.violet, w: 700 }) +
          arrow(120, 40, 120, 88) +
          arrow(120, 150, 120, 102) +
          t(146, 68, '120 V', { s: 13, w: 700 }) +
          t(146, 131, '120 V', { s: 13, w: 700 }) +
          p('M200 38V152', C.sun, 2, 'stroke-dasharray="5 5"') +
          t(206, 72, '240 V', { s: 13, w: 700, c: C.sun, a: 'start' })
      ),
    ground: () =>
      svg(
        'Fault current returning on the ground wire to trip the breaker',
        box(14, 60, 70, 70, 'Panel') +
          box(210, 50, 96, 90, '', { c: C.line }) +
          t(258, 44, 'metal case', { c: C.dim }) +
          p('M84 78H240', C.hot) +
          t(150, 70, 'hot', { c: C.hot }) +
          p('M240 78l14 22', C.red, 4) +
          t(262, 118, 'fault!', { c: C.red, w: 700 }) +
          p('M84 124H210', C.wire, 4) +
          arrow(190, 150, 110, 150, C.wire) +
          t(150, 168, 'ground wire carries it back', { c: C.wire }) +
          t(49, 150, 'breaker opens', { c: C.sun, s: 11 })
      ),
    fuses: () =>
      svg(
        'A fuse element melting when current is above its rating',
        p('M20 70H110', C.wire) +
          p('M210 70H300', C.wire) +
          box(110, 52, 100, 36, '') +
          p('M120 70h30', C.hot) +
          p('M170 70h30', C.hot) +
          t(160, 44, '15 A fuse', { c: C.dim }) +
          box(40, 125, 240, 20, '', { f: '#171412' }) +
          `<rect x="42" y="127" width="200" height="16" rx="5" fill="${C.red}"/>` +
          p('M190 118v34', C.sun, 2) +
          t(190, 112, 'rating', { c: C.sun, s: 11 }) +
          t(160, 170, 'Too much current: the element melts and the flow stops', { c: C.dim, s: 10.5 })
      ),
    vdrop: () =>
      svg(
        'A long wire run losing some voltage before the load',
        box(14, 70, 62, 50, '120 V') +
          p('M76 82H244M76 108H244', C.wire) +
          t(160, 70, 'long run of wire', { c: C.dim }) +
          lamp(266, 95, true, 20) +
          t(266, 62, '114 V', { w: 700, s: 14 }) +
          t(150, 138, '6 V lost as heat in the wire', { c: C.hot }) +
          wave(86, 152, 128, 4, 6, 0, C.hot)
      ),
    circuit: () =>
      svg(
        'A battery, a closed switch and a lit lamp in one loop',
        p('M60 95V40H260V150H60V95', C.wire, 4) +
          battery(60, 95) +
          lamp(260, 95) +
          p('M140 40h40', '#171412', 8) +
          p('M140 40h40', C.sun, 4) +
          t(160, 28, 'switch closed', { c: C.sun }) +
          arrow(190, 60, 225, 60) +
          arrow(225, 132, 190, 132) +
          t(60, 172, 'battery', { c: C.dim }) +
          t(260, 172, 'lamp', { c: C.dim })
      ),
    ohm: () =>
      svg(
        "The Ohm's law triangle with V on top and I and R below",
        p('M160 24L262 160H58Z', C.wire, 3) +
          p('M98 104H222M160 104V160', C.wire, 2) +
          t(160, 82, 'V', { s: 34, w: 700, c: C.sun }) +
          t(120, 146, 'I', { s: 30, w: 700 }) +
          t(200, 146, 'R', { s: 30, w: 700, c: C.hot }) +
          t(160, 180, 'volts = amps × ohms', { c: C.dim })
      ),
    networks: () =>
      svg(
        'Two resistors in one path, and two resistors in separate branches',
        t(80, 28, 'Series', { w: 700, s: 14 }) +
          p('M20 95H30', C.wire) +
          res(30, 95, 42) +
          p('M72 95H88', C.wire) +
          res(88, 95, 42) +
          p('M130 95H140', C.wire) +
          t(80, 140, 'one path', { c: C.dim }) +
          p('M160 20V170', '#706962', 1.5, 'stroke-dasharray="4 6"') +
          t(240, 28, 'Parallel', { w: 700, s: 14 }) +
          p('M180 95H196V68H219M261 68H284V95H300M196 95V122H219M261 122H284V95', C.wire) +
          res(219, 68, 42) +
          res(219, 122, 42) +
          t(240, 160, 'two paths', { c: C.dim })
      ),
    batteries: () => {
      const cell = (x, y) => box(x, y, 44, 24, '1.5 V', { s: 11 }) + box(x + 44, y + 7, 5, 10, '');
      return svg(
        'Two cells end to end for more voltage, and two side by side for longer life',
        t(80, 28, 'Series', { w: 700, s: 14 }) +
          cell(22, 70) +
          cell(78, 70) +
          t(80, 128, '3 V', { s: 20, w: 700, c: C.sun }) +
          t(80, 150, 'more push', { c: C.dim }) +
          p('M160 20V170', '#706962', 1.5, 'stroke-dasharray="4 6"') +
          t(240, 28, 'Parallel', { w: 700, s: 14 }) +
          cell(216, 50) +
          cell(216, 84) +
          t(240, 138, '1.5 V', { s: 20, w: 700, c: C.sun }) +
          t(240, 160, 'lasts twice as long', { c: C.dim })
      );
    },
    solar: () =>
      svg(
        'Sunlight on a panel, then an inverter turning DC into AC',
        `<circle cx="46" cy="42" r="20" fill="${C.sun}"/>` +
          arrow(66, 58, 104, 88) +
          arrow(56, 70, 94, 100) +
          `<path d="M96 104l70-22 12 40-70 22z" fill="#9a5b1d" stroke="#fff" stroke-width="2"/>` +
          p('M131 93l12 40M108 128l70-22', '#fff', 1.5) +
          t(126, 168, 'panel', { c: C.dim }) +
          arrow(182, 112, 214, 112) +
          t(198, 104, 'DC', { c: C.hot, w: 700 }) +
          box(216, 90, 60, 44, 'Inverter', { s: 11 }) +
          wave(222, 158, 48, 9, 2, 0, C.wire) +
          t(296, 162, 'AC', { c: C.wire, w: 700 })
      ),
    power: () =>
      svg(
        'Power is a rate; power multiplied by time is energy',
        t(160, 44, 'P = V × I', { s: 28, w: 700, c: C.sun }) +
          t(160, 66, 'watts = volts × amps', { c: C.dim }) +
          box(20, 96, 84, 46, '60 W') +
          t(124, 124, '×', { s: 20 }) +
          box(142, 96, 64, 46, '2 h') +
          t(224, 124, '=', { s: 20 }) +
          box(240, 96, 66, 46, '120 Wh', { c: C.wire }) +
          t(62, 160, 'power (rate)', { c: C.dim, s: 11 }) +
          t(174, 160, 'time', { c: C.dim, s: 11 }) +
          t(273, 160, 'energy', { c: C.wire, s: 11 })
      ),
    meter: () =>
      svg(
        'A voltmeter connected across a resistor and an ammeter in line with it',
        p('M20 110H76', C.wire) +
          `<circle cx="94" cy="110" r="18" fill="${C.fill}" stroke="${C.sun}" stroke-width="2.5"/>` +
          t(94, 116, 'A', { s: 17, w: 700, c: C.sun }) +
          p('M112 110H150', C.wire) +
          res(150, 110, 60) +
          p('M210 110H300', C.wire) +
          p('M150 110V52H162M198 52H210V110', C.violet, 2.5) +
          `<circle cx="180" cy="52" r="18" fill="${C.fill}" stroke="${C.violet}" stroke-width="2.5"/>` +
          t(180, 58, 'V', { s: 17, w: 700, c: C.violet }) +
          t(180, 24, 'voltmeter: across', { c: C.violet }) +
          t(94, 150, 'ammeter: in line', { c: C.sun })
      ),
    magnets: () =>
      svg(
        'A coil around an iron nail with north and south poles and paper clips',
        box(60, 80, 200, 22, '', { f: '#6c7d92', c: '#e3dccf' }) +
          Array.from({ length: 9 }, (_, i) => p(`M${92 + i * 16} 76q10 15 0 30`, C.hot, 4)).join('') +
          t(42, 96, 'N', { s: 20, w: 700, c: C.red }) +
          t(280, 96, 'S', { s: 20, w: 700, c: C.wire }) +
          p('M92 76V40H50M236 106V140H50', C.hot, 2.5) +
          t(34, 44, '+', { s: 16 }) +
          t(34, 144, '−', { s: 16 }) +
          p('M256 106q-4 14 6 18q8-8 0-16M270 108q0 16 10 20', '#e3dccf', 2.5) +
          t(160, 170, 'more loops or more current: stronger magnet', { c: C.dim, s: 11 })
      ),
    led: () =>
      svg(
        'A resistor and an LED in series with an arrow showing one-way current',
        p('M20 95H60', C.wire) +
          res(60, 95, 60) +
          p('M120 95H170', C.wire) +
          `<path d="M170 73v44l36-22z" fill="${C.sun}" stroke="#fff" stroke-width="2"/>` +
          p('M206 73v44', '#fff', 3) +
          p('M206 95H300', C.wire) +
          arrow(200, 60, 216, 42) +
          arrow(214, 66, 230, 48) +
          arrow(90, 140, 230, 140, C.wire) +
          t(160, 160, 'current passes this way only', { c: C.wire }) +
          t(90, 70, 'resistor', { c: C.dim }) +
          t(188, 134, 'LED', { c: C.dim, s: 11 })
      ),
    capacitor: () => {
      let d = '';
      for (let x = 0; x <= 250; x += 4)
        d += (x ? 'L' : 'M') + (40 + x) + ' ' + (160 - 120 * (1 - Math.exp(-x / 62))).toFixed(1);
      return svg(
        'A charging curve that rises quickly and then levels off at the supply voltage',
        p('M40 20V160H300', '#b0a79b', 2) +
          p('M40 40H300', '#706962', 1.5, 'stroke-dasharray="5 5"') +
          t(270, 34, 'supply voltage', { c: C.dim, s: 11 }) +
          p(d, C.wire, 3.5) +
          p('M102 160V84H40', C.sun, 1.5, 'stroke-dasharray="4 4"') +
          `<circle cx="102" cy="84" r="5" fill="${C.sun}"/>` +
          t(134, 80, '63%', { c: C.sun, w: 700 }) +
          t(102, 176, '1 RC', { c: C.sun }) +
          t(280, 176, 'time', { c: C.dim })
      );
    },
    transistor: () =>
      svg(
        'A small gate signal controlling a larger current from the supply to a load',
        box(120, 20, 80, 30, 'Supply') +
          p('M160 50V78M160 112V136', C.hot, 6) +
          box(132, 78, 56, 34, 'switch', { c: C.sun, s: 11 }) +
          box(120, 136, 80, 34, 'Load') +
          arrow(30, 95, 128, 95, C.wire) +
          t(72, 84, 'small signal', { c: C.wire }) +
          t(72, 114, '(gate)', { c: C.dim, s: 11 }) +
          t(250, 99, 'big current', { c: C.hot })
      ),
    three: () =>
      svg(
        'Three sine waves, each offset by one third of a cycle',
        axis +
          wave(20, 95, 280, 55, 1.5, 0, C.wire) +
          wave(20, 95, 280, 55, 1.5, 120, C.sun, '12 6') +
          wave(20, 95, 280, 55, 1.5, 240, C.violet, '3 6') +
          t(40, 22, 'A', { c: C.wire, w: 700, s: 14 }) +
          t(60, 22, 'B', { c: C.sun, w: 700, s: 14 }) +
          t(80, 22, 'C', { c: C.violet, w: 700, s: 14 }) +
          t(230, 182, '120° apart', { c: C.dim })
      ),
    connections: () =>
      svg(
        'Three windings joined as a Y, and three windings joined as a triangle',
        t(80, 26, 'Wye (Y)', { w: 700, s: 14 }) +
          p('M80 100V46M80 100L34 140M80 100L126 140', C.hot, 5) +
          `<circle cx="80" cy="100" r="6" fill="#fff"/>` +
          t(104, 96, 'N', { s: 12 }) +
          p('M160 20V170', '#706962', 1.5, 'stroke-dasharray="4 6"') +
          t(240, 26, 'Delta (Δ)', { w: 700, s: 14 }) +
          p('M240 46L288 140H192Z', C.hot, 5) +
          t(80, 168, 'has a center point', { c: C.dim, s: 11 }) +
          t(240, 168, 'no center point', { c: C.dim, s: 11 })
      ),
    voltages: () =>
      svg(
        'A wye with 120 volts from center to each line and 208 volts between lines',
        p('M160 100V30M160 100L99 135M160 100L221 135', C.hot, 4) +
          `<circle cx="160" cy="100" r="6" fill="#fff"/>` +
          t(160, 22, 'A', { w: 700 }) +
          t(88, 146, 'B', { w: 700 }) +
          t(232, 146, 'C', { w: 700 }) +
          t(168, 68, '120 V', { c: C.hot, w: 700, a: 'start' }) +
          p('M160 30L99 135', C.wire, 2.5, 'stroke-dasharray="6 5"') +
          t(96, 78, '208 V', { c: C.wire, w: 700 }) +
          t(160, 176, '120 × 1.73 ≈ 208 · 277 × 1.73 ≈ 480', { c: C.dim, s: 11 })
      ),
    pfactor: () =>
      svg(
        'A right triangle of real, reactive and apparent power',
        p('M50 150H250', C.wire, 4) +
          p('M250 150V50', C.violet, 4) +
          p('M50 150L250 50', C.sun, 4) +
          t(150, 172, 'Real power (W): does the work', { c: C.wire }) +
          t(284, 96, 'Reactive', { c: C.violet, s: 11 }) +
          t(284, 110, '(VAR)', { c: C.violet, s: 11 }) +
          t(122, 82, 'Apparent (VA)', { c: C.sun }) +
          p('M92 150q0-12-8-18', '#fff', 2) +
          t(104, 142, 'θ', { s: 14 })
      ),
    motors: () => {
      let g = `<circle cx="160" cy="95" r="72" fill="#2d2824" stroke="${C.line}" stroke-width="3"/><circle cx="160" cy="95" r="34" fill="${C.fill}" stroke="#706962" stroke-width="2" stroke-dasharray="6 5"/>`;
      [
        [0, C.wire, 'A'],
        [120, C.sun, 'B'],
        [240, C.violet, 'C']
      ].forEach(([a, c, n]) => {
        const r = (a * Math.PI) / 180,
          x = 160 + 72 * Math.cos(r),
          y = 95 - 72 * Math.sin(r);
        g +=
          `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="${c}"/>` +
          t(x.toFixed(1), (y + 4).toFixed(1), n, { c: '#171412', w: 700 });
      });
      return svg(
        'Three coils around a rotor with an arrow showing the turning magnetic field',
        g +
          arrow(160, 95, 192, 62, '#fff') +
          p('M206 70q14 30-6 58', C.sun, 2.5) +
          arrow(202, 124, 196, 132) +
          t(160, 184, 'the field sweeps around', { c: C.dim, s: 11 })
      );
    },
    controls: () =>
      svg(
        'A small coil current closing contacts that carry a large motor current',
        box(20, 110, 90, 44, 'Coil', { c: C.wire }) +
          t(65, 172, 'small control current', { c: C.wire, s: 11 }) +
          arrow(112, 122, 150, 84) +
          t(118, 92, 'pulls', { c: C.dim, s: 11 }) +
          p('M130 50H180M220 50H300', C.hot, 6) +
          p('M180 50l38-14', C.sun, 5) +
          `<circle cx="180" cy="50" r="4" fill="#fff"/><circle cx="220" cy="50" r="4" fill="#fff"/>` +
          t(216, 28, 'contacts', { c: C.dim }) +
          box(236, 100, 64, 44, 'Motor') +
          p('M268 50V100', C.hot, 6) +
          t(214, 76, 'big current', { c: C.hot, s: 11 })
      ),
    plc: () =>
      svg(
        'A repeating loop: read inputs, run the program, write outputs',
        flow(['Read|inputs', 'Run the|program', 'Write|outputs'], 'then again, many times a second') +
          t(160, 36, 'One scan', { s: 15, w: 700, c: C.sun })
      ),
    seal: () => {
      const con = (x, y, l, nc) =>
        box(x, y - 14, 40, 28, nc ? '|/|' : '| |', { s: 13 }) + t(x + 20, y - 20, l, { s: 10.5, c: C.dim });
      return svg(
        'A ladder rung with START in parallel with a MOTOR contact, then STOP, then the coil',
        p('M16 24V166M304 24V166', '#eae3d7', 4) +
          p('M16 70H56M96 70H140M180 70H232M268 70H304', C.wire) +
          p('M36 70V130H56M96 130H118V70', C.sun) +
          con(56, 70, 'START') +
          con(56, 130, 'MOTOR') +
          con(140, 70, 'STOP', true) +
          `<circle cx="250" cy="70" r="18" fill="${C.fill}" stroke="${C.wire}" stroke-width="2.5"/>` +
          t(250, 75, '( )', { s: 13 }) +
          t(250, 44, 'MOTOR coil', { s: 10.5, c: C.dim }) +
          t(200, 150, 'the seal-in branch', { c: C.sun, s: 11 }) +
          arrow(150, 146, 102, 134)
      );
    },
    counters: () =>
      svg(
        'Boxes on a conveyor passing a sensor, with a counter reading three of six',
        p('M20 130H300', C.line, 6) +
          [60, 120, 180].map(x => box(x, 100, 34, 26, '', { f: '#8a6a3a', c: '#e7c58e' })).join('') +
          p('M240 60V124', C.red, 2, 'stroke-dasharray="4 4"') +
          box(222, 36, 36, 24, 'eye', { s: 10.5, c: C.red }) +
          arrow(70, 152, 200, 152) +
          box(40, 28, 120, 44, '', { f: '#171412', c: C.wire }) +
          t(100, 57, 'count 3 / 6', { s: 16, w: 700, c: C.wire }) +
          t(240, 152, 'sensor', { c: C.dim, s: 11 })
      ),
    faults: () =>
      svg(
        'A loop: symptom, idea, test, and back again',
        flow(
          ['Symptom:|what is off?', 'Idea:|possible cause', 'Test:|one change'],
          'not explained yet? go around again'
        ) + t(160, 36, 'Think like a detective', { s: 15, w: 700, c: C.sun })
      )
  };
})();

if (typeof module !== 'undefined') module.exports = { Draw, DIAGRAMS };
