const Meter = {
  V: 6,
  R1: 100,
  R2: 200,
  read: (fn, pos, on) => {
    const V = 6,
      R1 = 100,
      R2 = 200,
      I = V / (R1 + R2),
      fmt = (x, u) => x.toFixed(u === 'mA' ? 1 : 2) + ' ' + u;
    if (fn === 'V') {
      if (!on)
        return {
          text: '0.00 V',
          verdict: 'ok',
          note: 'The source is off, so there is no voltage across anything.'
        };
      if (pos === 'R1')
        return {
          text: fmt(I * R1, 'V'),
          verdict: 'good',
          note: 'Correct: the voltmeter is in parallel across R1. 20 mA × 100 Ω = 2 V.'
        };
      if (pos === 'R2')
        return {
          text: fmt(I * R2, 'V'),
          verdict: 'good',
          note: 'Correct: the voltmeter is in parallel across R2. 20 mA × 200 Ω = 4 V.'
        };
      if (pos === 'source')
        return {
          text: fmt(V, 'V'),
          verdict: 'good',
          note: 'Correct: across the source you read its 6 V. The two resistor voltages (2 V + 4 V) add up to this.'
        };
      return {
        text: fmt(V, 'V'),
        verdict: 'wrong',
        note: 'Wrong connection: a voltmeter in series has huge resistance, so nearly all 6 V appears across it and the circuit current drops to about zero. The reading is real, but the circuit no longer works.'
      };
    }
    if (fn === 'A') {
      if (!on) return { text: '0.0 mA', verdict: 'ok', note: 'The source is off, so no current flows.' };
      if (pos === 'series')
        return {
          text: fmt(I * 1000, 'mA'),
          verdict: 'good',
          note: 'Correct: the loop was opened and the ammeter put in series, so all the current flows through it. 6 V ÷ 300 Ω = 20 mA.'
        };
      if (pos === 'R1')
        return {
          text: fmt((V / R2) * 1000, 'mA'),
          verdict: 'wrong',
          note: 'Wrong connection: an ammeter has almost no resistance, so across R1 it bypasses R1. The circuit changed (now 6 V ÷ 200 Ω), so this is not the original 20 mA.'
        };
      if (pos === 'R2')
        return {
          text: fmt((V / R1) * 1000, 'mA'),
          verdict: 'wrong',
          note: 'Wrong connection: across R2 the ammeter bypasses R2. The circuit changed (now 6 V ÷ 100 Ω), so this is not the original 20 mA.'
        };
      return {
        text: 'Fuse blown',
        verdict: 'invalid',
        note: 'Dangerous mistake: across the source, an ammeter acts like a short circuit. A very large current would flow, blowing the meter fuse and possibly damaging equipment or hurting the user.'
      };
    }
    if (on)
      return {
        text: 'Invalid',
        verdict: 'invalid',
        note: 'Never measure resistance on a powered circuit. The ohmmeter supplies its own small test current, so live voltage can damage it and makes the reading meaningless.'
      };
    if (pos === 'R1')
      return {
        text: '100 Ω',
        verdict: 'good',
        note: 'Correct: power off and the source disconnected, so the meter reads R1 alone.'
      };
    if (pos === 'R2')
      return {
        text: '200 Ω',
        verdict: 'good',
        note: 'Correct: power off and the source disconnected, so the meter reads R2 alone.'
      };
    if (pos === 'source')
      return {
        text: '300 Ω',
        verdict: 'good',
        note: 'With the source removed, the two terminals show the whole loop: 100 Ω + 200 Ω in series.'
      };
    return {
      text: 'No reading',
      verdict: 'wrong',
      note: 'Resistance is measured across a part, not in series with the current path.'
    };
  }
};
const METER_LESSON = {
  id: 'meter',
  title: 'Meters: measuring voltage, current, and resistance',
  group: 'Foundations',
  kids: 'Meters let us see things we cannot see. A voltmeter shows how big the push of electricity is. An ammeter shows how much electricity is flowing. An ohmmeter shows how hard something makes it to flow. Only trained grown-ups should ever use meters on real wiring.',
  adult:
    'A voltmeter connects in parallel across the part being measured and has very high internal resistance, so it barely disturbs the circuit. An ammeter connects in series, so the circuit must be opened to insert it, and it has very low resistance. If an ammeter, or a multimeter set to current or with its leads in the current jack, is placed across a voltage source, it behaves almost like a short circuit: a very large current flows, which blows the meter fuse and can damage equipment or injure the user. An ohmmeter supplies its own small test current, so resistance is measured only on a de-energized circuit, with the part isolated from other paths that would change the reading. Real meters carry measurement category (CAT) ratings under IEC 61010: a higher CAT number is for electrical environments with more available energy and larger transients. These are concepts only. Measuring energized systems is for trained, qualified people with correctly rated meters, leads, and procedures.',
  steps: [
    'To measure the push of electricity (voltage), connect the voltmeter across the part, in parallel.',
    'To measure how much current flows, open the circuit and put the ammeter in the path, in series.',
    'An ammeter has almost no resistance, so never connect it across a voltage source. It acts like a short circuit.',
    'To measure resistance, turn the power off first and isolate the part. An ohmmeter makes its own small current.'
  ],
  example:
    'In a 6 V loop with 100 Ω and 200 Ω resistors in series, the current is 6 ÷ 300 = 20 mA. A voltmeter across the 100 Ω resistor reads 20 mA × 100 Ω = 2 V, and across the 200 Ω resistor it reads 4 V. The two voltages add up to the 6 V source.',
  question: 'How is an ammeter connected to measure the current in a loop?',
  choices: [
    'In series, in the current path',
    'In parallel across the source',
    'Across each resistor at once'
  ],
  correct: 0,
  why: 'All of the current must flow through an ammeter, so the loop is opened and the meter is placed in series.',
  lab: 'meter',
  source: 'https://openstax.org/books/university-physics-volume-2/pages/10-4-electrical-measuring-instruments'
};
const METER_POOL = [
  {
    q: 'A voltmeter is normally connected…',
    c: [
      'In parallel across the part being measured',
      'In series with the part',
      'Only after removing the source'
    ],
    a: 0,
    w: 'Voltage is measured across two points, so the voltmeter goes in parallel.'
  },
  {
    q: 'Why should a meter set to measure current never be placed across a voltage source?',
    c: [
      'Its very low resistance makes it act like a short circuit',
      'Its resistance is too high to measure anything',
      'It would measure voltage twice'
    ],
    a: 0,
    w: 'Current in current mode flows through a near-zero-resistance path, so it blows the fuse and can cause damage or injury.'
  },
  {
    q: 'Why should resistance be measured only with the power off?',
    c: [
      'The ohmmeter supplies its own small current, and live voltage can damage it or ruin the reading',
      'Resistors only exist when power is off',
      'Power makes resistance negative'
    ],
    a: 0,
    w: 'An ohmmeter needs a de-energized circuit to give a meaningful, safe reading.'
  },
  {
    q: 'A higher CAT rating on a multimeter means it is designed for…',
    c: [
      'Electrical environments with more available energy and larger transients',
      'More digits on the display',
      'Lower cost'
    ],
    a: 0,
    w: 'CAT ratings under IEC 61010 describe the transient energy a meter can withstand; higher numbers are closer to the utility source.'
  }
];
const METER_LAB = {
  id: 'meter',
  title: 'Virtual meter',
  after: 'circuit',
  render(p, h) {
    const { $, out } = h;
    p.innerHTML = `<h3>Virtual meter</h3><p class="challenge">Goal: use the meter on a 6 V loop with a 100 Ω and a 200 Ω resistor in series. Pick the meter function and where to connect it. Try the right way and the wrong ways, and read what each does.</p><div class="controls"><label>Meter function<select id="mFn"><option value="V">Voltage (V)</option><option value="A">Current (A)</option><option value="O">Resistance (Ω)</option></select></label><label>Connect the meter<select id="mPos"><option value="R1">Across R1 (100 Ω)</option><option value="R2">Across R2 (200 Ω)</option><option value="source">Across the source</option><option value="series">In series (loop opened)</option></select></label><label><input id="mOn" type="checkbox" checked> Circuit powered on (unchecked: power off and source disconnected)</label></div><svg id="mtSvg" class="visual" viewBox="0 0 900 320" role="img" aria-label="A 6 volt loop with two resistors and a meter connected at the chosen place"></svg><div class="readout" id="labResult" role="status"></div><h4>Challenges</h4><ul id="mtChal"></ul><p class="challenge"><b>Virtual only.</b> Measuring real energized equipment is for trained, qualified people with correctly rated meters and leads. Never connect a meter's current setting across a voltage source.</p>`;
    const done = { v: false, a: false, r: false, mistake: false };
    const pt = {
      R1: [
        [270, 70],
        [390, 70]
      ],
      R2: [
        [750, 115],
        [750, 205]
      ],
      source: [
        [150, 130],
        [150, 190]
      ],
      series: [
        [400, 250],
        [500, 250]
      ]
    };
    const u = () => {
      const fn = $('mFn').value,
        pos = $('mPos').value,
        on = $('mOn').checked,
        r = Meter.read(fn, pos, on);
      if (on && fn === 'V' && pos === 'R2' && r.verdict === 'good') done.v = true;
      if (on && fn === 'A' && pos === 'series') done.a = true;
      if (!on && fn === 'O' && pos === 'R1') done.r = true;
      if (r.verdict === 'wrong' || r.verdict === 'invalid') done.mistake = true;
      const col = { good: '#82e8d0', ok: '#bdcce0', wrong: '#ffda75', invalid: '#ff9f6a' }[r.verdict];
      let g = `<path d="M150 70H750V250H150Z" fill="none" stroke="${on ? '#82e8d0' : '#506682'}" stroke-width="6"/>`;
      if (pos === 'series') g += `<rect x="405" y="238" width="90" height="24" fill="#091a2d"/>`;
      g += `<rect x="110" y="130" width="80" height="60" rx="8" fill="#10294f" stroke="#8da2be" stroke-width="3"/><text x="150" y="165" text-anchor="middle" fill="#f2f7ff" font-size="15">6 V</text><text x="150" y="212" text-anchor="middle" fill="#bdcce0" font-size="12">source</text>`;
      g += `<rect x="270" y="52" width="120" height="36" rx="6" fill="#10294f" stroke="#8da2be" stroke-width="3"/><text x="330" y="76" text-anchor="middle" fill="#f2f7ff" font-size="15">R1 100 Ω</text>`;
      g += `<rect x="720" y="115" width="60" height="90" rx="6" fill="#10294f" stroke="#8da2be" stroke-width="3"/><text x="750" y="153" text-anchor="middle" fill="#f2f7ff" font-size="14">R2</text><text x="750" y="173" text-anchor="middle" fill="#f2f7ff" font-size="14">200 Ω</text>`;
      const [a, b] = pt[pos];
      g += `<path d="M380 130L${a[0]} ${a[1]}" stroke="#ff7b7b" stroke-width="4" fill="none"/><path d="M520 130L${b[0]} ${b[1]}" stroke="#9aa7b8" stroke-width="4" fill="none"/><circle cx="${a[0]}" cy="${a[1]}" r="6" fill="#ff7b7b"/><circle cx="${b[0]}" cy="${b[1]}" r="6" fill="#9aa7b8"/>`;
      g += `<rect x="330" y="120" width="240" height="110" rx="12" fill="#1a2a40" stroke="${col}" stroke-width="4"/><rect x="350" y="138" width="200" height="46" rx="6" fill="#07192e"/><text x="450" y="170" text-anchor="middle" fill="${col}" font-size="24" font-weight="700">${r.text}</text><text x="450" y="210" text-anchor="middle" fill="#bdcce0" font-size="13">${{ V: 'VOLTS', A: 'AMPS', O: 'OHMS' }[fn]} setting</text>`;
      $('mtSvg').innerHTML = g;
      out(`Reading: ${r.text}. ${r.note}`);
      $('mtChal').innerHTML = [
        ['v', 'Read 4.00 V across R2 with the circuit on.'],
        ['a', 'Measure the loop current (20.0 mA) with the ammeter in series.'],
        ['r', 'Measure R1 (100 Ω) with the circuit powered off.'],
        ['mistake', 'Find a wrong connection and read what the warning says.']
      ]
        .map(([k, t]) => `<li>${done[k] ? '✓ Done: ' : 'Not yet: '}${t}</li>`)
        .join('');
    };
    ['mFn', 'mPos', 'mOn'].forEach(id => ($(id).onchange = u));
    u();
  }
};
if (typeof EXTRA !== 'undefined') {
  EXTRA.push({ after: 'power', lesson: METER_LESSON });
  POOLS.meter = METER_POOL;
}
if (typeof EXTRA_LABS !== 'undefined') EXTRA_LABS.push(METER_LAB);
if (typeof module !== 'undefined') module.exports = { Meter, METER_LESSON, METER_POOL, METER_LAB };
