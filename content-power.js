const Volts = {
  systems: { 208: { name: '208Y/120 V', ln: 120, ll: 208 }, 480: { name: '480Y/277 V', ln: 277, ll: 480 } },
  wave: a => {
    const r = Math.PI / 180,
      A = Math.sin(a * r),
      B = Math.sin((a - 120) * r),
      C = Math.sin((a - 240) * r);
    return { A, B, C, AB: A - B };
  },
  llFromLn: ln => ln * Math.sqrt(3)
};
const VOLTS_LESSON = {
  id: 'voltages',
  title: 'Common 3-phase voltages: 208 V and 480 V',
  group: 'Three-phase systems',
  kids: 'Big buildings use three-phase power. Two common kinds are 208 volt and 480 volt. The larger number is much more dangerous, so only trained electricians work on it. Small lights use the smaller wire-to-center voltage, and big motors use the larger wire-to-wire voltage.',
  adult:
    'Commercial and industrial buildings commonly use wye systems written with two voltages. A 208Y/120 V system gives 120 V line-to-neutral for receptacles and lighting, and 208 V line-to-line for larger single-phase and three-phase loads. A 480Y/277 V system gives 277 V line-to-neutral, commonly for lighting, and 480 V line-to-line, commonly for motors and large equipment. In a balanced wye, line-to-line voltage is the square root of 3 times line-to-neutral: 120 × 1.732 ≈ 208 and 277 × 1.732 ≈ 480. Equipment must be rated for the voltage it is supplied with, and higher-voltage gear carries greater shock and arc-flash hazards.',
  steps: [
    'A wye system has three phase conductors and a neutral at the center point.',
    'Measure from one phase conductor to neutral to get the line-to-neutral voltage: 120 V or 277 V.',
    'Measure between two phase conductors to get the line-to-line voltage, which is 1.732 times larger: 208 V or 480 V.',
    'Match each load to the voltage it is rated for. Lighting may use line-to-neutral, while motors commonly use line-to-line.'
  ],
  example:
    'In a 480Y/277 V system, a 277 V lighting circuit uses one phase and the neutral, while a three-phase 480 V motor connects to all three phases. Check the math: 277 × 1.732 = 479.8 V, which is labeled 480 V.',
  question: 'In a 208Y/120 V system, the 208 V is measured…',
  choices: ['Between two phase conductors', 'From one phase conductor to neutral', 'Across a lamp only'],
  correct: 0,
  why: 'Line-to-line voltage is measured between two phase conductors. Line-to-neutral is 120 V.',
  lab: 'volts',
  source:
    'https://www.allaboutcircuits.com/textbook/alternating-current/chpt-10/three-phase-y-delta-configurations/'
};
const VOLTS_POOL = [
  {
    q: 'What is the line-to-neutral voltage of a 480Y/277 V system?',
    c: ['277 V', '480 V', '120 V'],
    a: 0,
    w: 'The smaller number in a wye rating is the line-to-neutral voltage.'
  },
  {
    q: 'Why does 120 V become about 208 V line-to-line?',
    c: [
      'In a balanced wye, line-to-line is √3 times line-to-neutral',
      '208 V is the peak of 120 V',
      'Resistors add 88 V'
    ],
    a: 0,
    w: '120 × 1.732 ≈ 208 V.'
  },
  {
    q: 'Can a 480 V rated motor be connected to a 208 V supply without checking its ratings?',
    c: [
      'No; equipment must be rated for the supplied voltage',
      'Yes, voltage never matters',
      'Yes, if it is a motor'
    ],
    a: 0,
    w: 'Voltage ratings matter. Wrong-voltage equipment can underperform, overheat, or fail.'
  }
];
const EXTRA_LABS = [
  {
    id: 'volts',
    title: '208 V and 480 V systems',
    after: 'phase',
    render(p, h) {
      const { $, sl, out, Physics } = h;
      p.innerHTML = `<h3>208Y/120 V and 480Y/277 V</h3><p class="challenge">Goal: choose a system, then find an angle where the phase-A-to-phase-B voltage is at its positive peak. Predict the number before you read it.</p><div class="controls"><label>System<select id="vSys"><option value="208">208Y/120 V</option><option value="480">480Y/277 V</option></select></label>${sl('vAngle', 'Electrical angle (°)', 0, 360, 0)}</div><svg id="vChart" class="visual" viewBox="0 0 900 260" role="img" aria-label="Three phase-to-neutral voltages and the larger phase A to phase B voltage"></svg><div class="readout" id="labResult" role="status"></div><p>Thin lines are phase-to-neutral: A solid, B dashed, C dotted. The thick white line is A to B, line-to-line. Normalized wave shapes are scaled to the selected system. Concept only, not a wiring diagram.</p><p class="challenge"><b>Safety:</b> NFPA 70E generally requires equipment at 50 V or more to be put into an electrically safe work condition before work, with limited exceptions. 480 V gear can cause severe shock and arc-flash injuries. Only qualified people with proper procedures and equipment may work on it.</p>`;
      const u = () => {
        const s = Volts.systems[$('vSys').value],
          a = +$('vAngle').value,
          w = Volts.wave(a),
          pk = s.ln * Math.SQRT2;
        $('vAngleValue').textContent = a + '°';
        let g = '<path d="M45 130H865" stroke="#706962"/>';
        [
          ['#82e8a4', 'A', 'none'],
          ['#ffda75', 'B', '12 6'],
          ['#e0d6c5', 'C', '3 6']
        ].forEach(([c, k, d]) => {
          let t = '';
          for (let x = 0; x <= 800; x += 2)
            t +=
              (x ? 'L' : 'M') +
              (45 + x) +
              ' ' +
              (130 - (85 * Volts.wave((x / 800) * 360)[k]) / Math.sqrt(3)).toFixed(2) +
              ' ';
          g += `<path d="${t}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="${d}"/>`;
        });
        let t = '';
        for (let x = 0; x <= 800; x += 2)
          t +=
            (x ? 'L' : 'M') +
            (45 + x) +
            ' ' +
            (130 - (85 * Volts.wave((x / 800) * 360).AB) / Math.sqrt(3)).toFixed(2) +
            ' ';
        g += `<path d="${t}" fill="none" stroke="#fff" stroke-width="4"/><path d="M${45 + (a / 360) * 800} 35V225" stroke="#ffffff88"/><text x="45" y="24" fill="#eae3d7" font-size="14">${s.name}</text><text x="45" y="250" fill="#ddd2c0">0°</text><text x="430" y="250" fill="#ddd2c0">180°</text><text x="810" y="250" fill="#ddd2c0">360°</text>`;
        $('vChart').innerHTML = g;
        out(
          `${s.name}: line-to-neutral ${s.ln} V RMS, line-to-line ${s.ll} V RMS (${s.ln} × 1.732 = ${Volts.llFromLn(s.ln).toFixed(1)} V). At ${a}°: A = ${(pk * w.A).toFixed(0)} V, B = ${(pk * w.B).toFixed(0)} V, A to B = ${(pk * w.AB).toFixed(0)} V instantaneous. The A to B peak is about ${(Volts.llFromLn(s.ln) * Math.SQRT2).toFixed(0)} V.`
        );
      };
      $('vSys').onchange = $('vAngle').oninput = u;
      u();
    }
  }
];
if (typeof EXTRA !== 'undefined') {
  EXTRA.push({ after: 'connections', lesson: VOLTS_LESSON });
  POOLS.voltages = VOLTS_POOL;
  LAB_MAP.connections = 'volts';
}
if (typeof module !== 'undefined') module.exports = { Volts, VOLTS_LESSON, VOLTS_POOL, EXTRA_LABS };
