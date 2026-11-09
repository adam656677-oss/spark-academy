const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-ground.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,Ground};';
vm.runInContext(src, ctx);
const { LESSONS: L, EXTRA_LABS, Ground: G } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
t('Grounding lesson sits right after split-phase, has a valid pool and lab', () => {
  const ix = id => L.findIndex(l => l.id === id);
  assert.equal(ix('ground'), ix('split') + 1);
  const l = L[ix('ground')];
  assert.equal(l.lab, 'ground');
  assert.equal(l.steps.length, 4);
  assert(l.pool.length >= 4);
  l.pool.forEach(q => {
    assert(q.a >= 0 && q.a < q.c.length);
    assert.equal(new Set(q.c).size, q.c.length);
  });
});
t('Fault-path lab is registered after the split-phase lab', () => {
  const x = EXTRA_LABS.find(l => l.id === 'ground');
  assert(x && typeof x.render === 'function');
  assert.equal(x.after, 'split');
});
t('Worked example: 0.5 ohm ground path gives 240 A, 12 times a 20 A breaker, fast trip', () => {
  const c = G.calc({ grounded: true, rf: 0.5, rating: 20, touch: false, rb: 1500, gfci: false });
  assert(Math.abs(c.ifault - 240) < 1e-9);
  assert(Math.abs(c.ratio - 12) < 1e-9);
  assert.equal(c.trip, 'fast');
});
t('Higher path resistance slows or prevents fast tripping', () => {
  assert.equal(
    G.calc({ grounded: true, rf: 2, rating: 30, touch: false, rb: 1500, gfci: false }).trip,
    'slow'
  );
  assert.equal(
    G.calc({ grounded: true, rf: 2, rating: 15, touch: false, rb: 1500, gfci: false }).trip,
    'slow'
  );
  assert.equal(
    G.calc({ grounded: true, rf: 1.2, rating: 20, touch: false, rb: 1500, gfci: false }).trip,
    'fast'
  );
  assert.equal(
    G.calc({ grounded: true, rf: 0.1, rating: 30, touch: false, rb: 1500, gfci: false }).trip,
    'fast'
  );
});
t('No ground: no fault current, breaker does not trip, body current is 120/Rbody', () => {
  const c = G.calc({ grounded: false, rf: 0.5, rating: 20, touch: true, rb: 1500, gfci: false });
  assert.equal(c.ifault, 0);
  assert.equal(c.trip, 'none');
  assert(Math.abs(c.bodyMA - 80) < 1e-9);
  assert.equal(c.gfciTrips, false);
});
t('GFCI trips at about 5 mA or more and not below', () => {
  assert.equal(
    G.calc({ grounded: false, rf: 0.5, rating: 20, touch: true, rb: 1500, gfci: true }).gfciTrips,
    true
  );
  assert.equal(
    G.calc({ grounded: false, rf: 0.5, rating: 20, touch: true, rb: 5000, gfci: true }).gfciTrips,
    true
  );
  assert.equal(
    G.calc({ grounded: false, rf: 0.5, rating: 20, touch: false, rb: 1500, gfci: true }).gfciTrips,
    false
  );
});
t('Nobody touching means no body current', () => {
  assert.equal(
    G.calc({ grounded: false, rf: 0.5, rating: 20, touch: false, rb: 500, gfci: false }).bodyMA,
    0
  );
});
t('Current bands follow the OSHA table breakpoints (1, 5, 9, 50, 1000 mA)', () => {
  assert(/not perceptible/.test(G.band(0.5)));
  assert(/faint tingle/.test(G.band(1)));
  assert(/slight shock/.test(G.band(5)));
  assert(/let-go/.test(G.band(9)));
  assert(/let-go/.test(G.band(30)));
  assert(/death is possible/.test(G.band(80)));
  assert(/fibrillation/.test(G.band(1000)));
  assert(/death is possible/.test(G.band(50)));
});
t('At 120 V the body-current range across 500 to 5000 ohms is 24 to 240 mA', () => {
  assert(
    Math.abs(G.calc({ grounded: false, rf: 1, rating: 20, touch: true, rb: 5000, gfci: false }).bodyMA - 24) <
      1e-9
  );
  assert(
    Math.abs(G.calc({ grounded: false, rf: 1, rating: 20, touch: true, rb: 500, gfci: false }).bodyMA - 240) <
      1e-9
  );
});
t(
  'With the ground connected, a GFCI also trips because the fault current returns on the ground wire, not the neutral',
  () => {
    assert.equal(
      G.calc({ grounded: true, rf: 0.5, rating: 20, touch: false, rb: 1500, gfci: true }).gfciTrips,
      true
    );
    assert.equal(
      G.calc({ grounded: true, rf: 0.5, rating: 20, touch: false, rb: 1500, gfci: false }).gfciTrips,
      false
    );
  }
);
console.log(n + ' grounding test groups passed');
