const Ground = {
  band: ma =>
    ma < 1
      ? 'generally not perceptible'
      : ma < 5
        ? 'a faint tingle up to a slight shock'
        : ma < 9
          ? 'a slight shock; strong involuntary reactions can cause injuries'
          : ma < 50
            ? 'the "let-go" range: painful, loss of muscle control, you may be unable to let go'
            : ma < 1000
              ? 'extreme pain, respiratory arrest, and severe muscle contractions; death is possible'
              : 'the heart-fibrillation range; death is most likely',
  calc: ({ grounded, rf, rating, touch, rb, gfci }) => {
    const v = 120;
    if (grounded) {
      const i = v / rf,
        ratio = i / rating;
      return {
        ifault: i,
        ratio,
        trip: ratio >= 5 ? 'fast' : ratio >= 1 ? 'slow' : 'none',
        bodyMA: 0,
        gfciTrips: !!gfci
      };
    }
    const bodyMA = touch ? (v / rb) * 1000 : 0;
    return { ifault: 0, ratio: 0, trip: 'none', bodyMA, gfciTrips: !!gfci && bodyMA >= 5 };
  }
};
const GROUND_LESSON = {
  id: 'ground',
  title: 'Grounding, bonding, and why breakers trip',
  group: 'Single-phase first',
  kids: 'Sometimes a wire inside a machine touches the metal case. Then the case could shock you. A ground wire gives the electricity an easy path to follow instead, and a safety breaker switches the power off fast. Never be the path for electricity. Tell an adult about damaged cords and never fix them yourself.',
  adult:
    'Under normal conditions current leaves on the hot conductor and returns on the neutral. The equipment grounding conductor (EGC) carries no current in normal operation. It bonds the exposed metal parts of equipment to the source through a low-impedance path. If insulation fails and the hot conductor touches the metal case, that path lets a large fault current flow, which opens the circuit breaker quickly and removes the voltage. Without the path, the case can stay energized at line voltage until a person touches it and becomes the path. A GFCI works differently: it senses a small imbalance between the current going out and coming back (about 5 mA) and opens the circuit, even when there is no equipment ground. Bonding joins metal parts so they stay at the same potential and the fault path stays continuous. These are concepts only, not wiring instructions.',
  steps: [
    'In normal use, current goes out on the hot conductor and returns on the neutral. The equipment ground carries no current.',
    'If insulation fails and the hot touches the metal case, the case becomes energized.',
    'A low-resistance equipment ground gives a large fault current, so the breaker trips quickly and the voltage is removed.',
    'With no good ground path, the case can stay energized until someone touches it and becomes the path.'
  ],
  example:
    'Example numbers: a 120 V hot-to-case fault with a ground path of 0.5 Ω gives 120 ÷ 0.5 = 240 A, far above a 20 A breaker, so it trips fast. With no ground path, a person whose body resistance is 1,500 Ω touching the case could carry about 120 ÷ 1,500 = 0.08 A = 80 mA, in the range OSHA lists as extreme pain and possible death. Real body resistance varies widely.',
  question:
    'Which conductor normally carries no current and exists to give fault current a low-resistance path so the breaker trips?',
  choices: ['Equipment grounding conductor', 'Neutral conductor', 'Hot conductor'],
  correct: 0,
  why: 'The equipment grounding conductor carries current only during a fault, which lets the breaker trip quickly.',
  lab: 'ground',
  source: 'https://obis.osha.gov/Publications/3075.html'
};
const GROUND_POOL = [
  {
    q: 'Which range does OSHA describe as the "let-go" range for men?',
    c: ['9 to 30 mA', 'Below 1 mA', '10 A and above'],
    a: 0,
    w: 'OSHA lists 9 to 30 milliamperes as the freezing or let-go range.'
  },
  {
    q: 'What does a GFCI sense?',
    c: [
      'A small imbalance between current going out and coming back',
      'High temperature in the wire',
      'Low voltage'
    ],
    a: 0,
    w: 'A GFCI compares outgoing and returning current and opens the circuit when they differ by about 5 mA.'
  },
  {
    q: 'Why does the fault path need low resistance?',
    c: [
      'So enough current flows to trip the breaker quickly',
      'So the appliance runs faster',
      'To save electricity'
    ],
    a: 0,
    w: 'Fault current is voltage divided by resistance, so a low-resistance path makes a large current that trips the breaker fast.'
  }
];
const GROUND_LAB = {
  id: 'ground',
  title: 'Fault path and shock',
  after: 'split',
  render(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>Fault path and shock</h3><p class="challenge">Goal: compare what happens when a hot wire touches a metal case with and without a good ground path. Then add a GFCI and see what changes.</p><div class="controls"><label><input id="gOn" type="checkbox" checked> Equipment ground connected</label>${sl('gR', 'Ground path resistance (Ω)', 0.1, 2, 0.5, 0.1)}<label>Breaker rating<select id="gRate"><option value="15">15 A</option><option value="20" selected>20 A</option><option value="30">30 A</option></select></label><label><input id="gTouch" type="checkbox"> A person touches the case</label>${sl('gRb', 'Body resistance (Ω)', 500, 5000, 1500, 100)}<label><input id="gGfci" type="checkbox"> GFCI protection</label></div><svg id="gSvg" class="visual" viewBox="0 0 900 280" role="img" aria-label="A hot wire touching an appliance metal case, with an equipment ground path back to the breaker panel"></svg><div class="readout" id="labResult" role="status"></div><p>Simplified 120 V model with example values. Body resistance varies widely with moisture, contact, and current path, and OSHA's current effects depend on the person and the path. The ground-path voltage drop is ignored. Current bands follow OSHA's published table; values between its listed bands are grouped.</p><p class="challenge"><b>Safety:</b> Never test grounding, shock, or fault paths on real equipment. This lab is not wiring or repair guidance. Tell a qualified adult about damaged cords and equipment.</p>`;
    const u = () => {
      const grounded = $('gOn').checked,
        rf = +$('gR').value,
        rating = +$('gRate').value,
        touch = $('gTouch').checked,
        rb = +$('gRb').value,
        gfci = $('gGfci').checked;
      $('gRValue').textContent = rf.toFixed(1) + ' Ω';
      $('gRbValue').textContent = rb + ' Ω';
      const c = Ground.calc({ grounded, rf, rating, touch, rb, gfci });
      const col = grounded ? '#82e8d0' : '#506682';
      let g = `<rect x="40" y="90" width="150" height="110" rx="10" fill="#10294f" stroke="#8da2be" stroke-width="3"/><text x="115" y="75" text-anchor="middle" fill="#cfe0f2" font-size="14">Breaker panel (${rating} A)</text><rect x="75" y="125" width="80" height="40" rx="6" fill="#ffda75"/><text x="115" y="151" text-anchor="middle" fill="#10294f" font-size="14" font-weight="700">${rating} A</text>`;
      g += `<rect x="470" y="70" width="260" height="150" rx="14" fill="#2a3447" stroke="#cfe0f2" stroke-width="5"/><text x="600" y="55" text-anchor="middle" fill="#cfe0f2" font-size="14">Appliance with a metal case</text><path d="M190 120H430L520 135" stroke="#ff9f6a" stroke-width="5" fill="none"/><text x="310" y="108" fill="#ffb98f" font-size="13">hot wire</text><path d="M190 175H430" stroke="#8da2be" stroke-width="5"/><text x="310" y="195" fill="#bdcce0" font-size="13">neutral</text><text x="540" y="148" fill="#ff9f6a" font-size="26">⚡</text><text x="590" y="150" fill="#ffb98f" font-size="13">hot touches the case</text>`;
      g += grounded
        ? `<path d="M600 220V258H115V200" stroke="${col}" stroke-width="5" fill="none"/><text x="360" y="276" fill="${col}" font-size="13">equipment ground path (${rf.toFixed(1)} Ω)</text>`
        : `<path d="M600 220V258H420M300 258H115V200" stroke="#506682" stroke-width="5" fill="none" stroke-dasharray="6 6"/><text x="360" y="263" text-anchor="middle" fill="#ff9f6a" font-size="22">✗</text><text x="360" y="278" text-anchor="middle" fill="#ff9f6a" font-size="13">no ground path</text>`;
      if (touch)
        g += `<circle cx="800" cy="95" r="16" fill="none" stroke="#f2f7ff" stroke-width="4"/><path d="M800 111V170M800 130L730 140M800 130L840 160M800 170L780 215M800 170L825 215" stroke="#f2f7ff" stroke-width="4" fill="none"/>`;
      $('gSvg').innerHTML = g;
      let m;
      if (grounded) {
        m =
          `With the ground connected: fault current = 120 ÷ ${rf.toFixed(1)} = ${c.ifault.toFixed(0)} A, which is ${c.ratio.toFixed(1)} times the ${rating} A breaker rating. ` +
          (c.trip === 'fast'
            ? 'The breaker trips fast and removes the voltage from the case.'
            : c.trip === 'slow'
              ? 'That is above the rating but not far above it, so the breaker may take a long time to trip. A lower-resistance path trips it faster.'
              : 'That is below the rating, so the breaker may never trip.') +
          (gfci
            ? ' The GFCI also trips: the fault current leaves on the hot and returns on the ground wire instead of the neutral, which is far more than its 5 mA imbalance limit.'
            : '');
      } else {
        m =
          `With no ground path: there is no low-resistance route back, so fault current is about 0 A and the ${rating} A breaker does not trip. The case sits at about 120 V until something touches it. ` +
          (touch
            ? `A person touching it carries about 120 ÷ ${rb} = ${c.bodyMA.toFixed(0)} mA: ${Ground.band(c.bodyMA)}. ` +
              (gfci
                ? c.gfciTrips
                  ? 'The GFCI senses the imbalance (about 5 mA or more) and opens the circuit quickly, but a brief shock can still be felt.'
                  : 'The current is below about 5 mA, so the GFCI does not trip.'
                : 'With no GFCI, the current continues.')
            : 'Nobody is touching the case yet, so nothing is flowing.');
      }
      out(m);
    };
    ['gOn', 'gTouch', 'gGfci'].forEach(id => ($(id).onchange = u));
    $('gRate').onchange = u;
    $('gR').oninput = $('gRb').oninput = u;
    u();
  }
};
if (typeof EXTRA !== 'undefined') {
  EXTRA.push({ after: 'split', lesson: GROUND_LESSON });
  POOLS.ground = GROUND_POOL;
}
if (typeof EXTRA_LABS !== 'undefined') EXTRA_LABS.push(GROUND_LAB);
if (typeof module !== 'undefined') module.exports = { Ground, GROUND_LESSON, GROUND_POOL, GROUND_LAB };
