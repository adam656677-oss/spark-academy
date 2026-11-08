const assert = require('node:assert/strict');
const { More, MORE_LESSONS, MORE_POOLS, MORE_LABS } = require('./lessons-more.js');
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const near = (a, b, tol = 1e-6) => assert(Math.abs(a - b) <= tol, `${a} is not close to ${b}`);

t('Seven lessons, each complete, with a matching lab and at least 8 extra questions', () => {
  assert.equal(MORE_LESSONS.length, 7);
  for (const { lesson: l } of MORE_LESSONS) {
    assert(l.kids && l.adult && l.example && l.why && l.source.startsWith('https://'), l.id);
    assert.equal(l.steps.length, 4, l.id);
    assert(
      MORE_LABS.some(x => x.id === l.lab),
      l.id + ' lab'
    );
    assert(MORE_POOLS[l.id].length >= 8, l.id + ' pool');
  }
});

t('Overcurrent: holds up to the rating, then slow, medium and fast', () => {
  assert.equal(More.overcurrent(20, 20).opens, false);
  assert.equal(More.overcurrent(22.5, 20).speed, 'slow');
  assert.equal(More.overcurrent(45, 20).speed, 'medium');
  assert.equal(More.overcurrent(500, 20).speed, 'fast');
  assert.equal(More.overcurrent(100, 20).speed, 'fast');
});

t('Electromagnet: strength follows ampere-turns, the core multiplies it, reverse swaps poles', () => {
  const a = More.magnet({ turns: 100, amps: 2, core: false, reverse: false });
  const b = More.magnet({ turns: 400, amps: 0.5, core: false, reverse: false });
  assert.equal(a.ampTurns, 200);
  assert.equal(a.strength, b.strength);
  assert.equal(
    More.magnet({ turns: 100, amps: 2, core: true, reverse: false }).strength,
    200 * More.CORE_FACTOR
  );
  assert.equal(More.magnet({ turns: 300, amps: 2, core: true, reverse: false }).clips, 20);
  assert.equal(More.magnet({ turns: 300, amps: 0, core: true, reverse: false }).clips, 0);
  assert.equal(More.magnet({ turns: 10, amps: 1, core: false, reverse: true }).north, 'left');
});

t('Battery pack: series adds volts, parallel adds amp-hours, run time = Wh / W', () => {
  const r = More.pack({ type: 'alkaline', series: 4, parallel: 1, watts: 3 });
  near(r.v, 6);
  near(r.ah, 2.5);
  near(r.wh, 15);
  near(r.hours, 5);
  const q = More.pack({ type: 'alkaline', series: 4, parallel: 2, watts: 3 });
  near(q.v, 6);
  near(q.hours, 10);
  near(More.pack({ type: 'liion', series: 3, parallel: 1, watts: 10 }).v, 10.8);
});

t('Lab goal is reachable: about 12 V for 6 W over 4 hours', () => {
  const r = More.pack({ type: 'alkaline', series: 8, parallel: 1, watts: 6 });
  assert(Math.abs(r.v - 12) <= 1 && r.hours >= 4);
});

t('Solar: matches the lesson example and falls with angle and shade', () => {
  near(More.solar({ rating: 400, sun: 500, angle: 0, shade: 0 }).dc, 200);
  near(More.solar({ rating: 400, sun: 500, angle: 60, shade: 0 }).dc, 100);
  near(More.solar({ rating: 400, sun: 1000, angle: 0, shade: 50 }).dc, 200);
  near(More.solar({ rating: 400, sun: 1000, angle: 0, shade: 0 }).ac, 384);
  assert(More.solar({ rating: 400, sun: 1000, angle: 90, shade: 0 }).dc < 1e-9);
});

t('Voltage drop: matches the lesson example and the 3% goal needs 6 AWG at 150 ft and 16 A', () => {
  const r = More.vdrop({ awg: 12, feet: 100, amps: 16, volts: 120 });
  near(r.r, 0.396, 1e-9);
  near(r.drop, 6.336, 1e-9);
  near(r.pct, 5.28, 1e-9);
  near(More.vdrop({ awg: 10, feet: 100, amps: 16, volts: 120 }).pct, 3.307, 1e-3);
  assert(More.vdrop({ awg: 10, feet: 150, amps: 16, volts: 120 }).pct > 3);
  assert(More.vdrop({ awg: 8, feet: 150, amps: 16, volts: 120 }).pct > 3);
  assert(More.vdrop({ awg: 6, feet: 150, amps: 16, volts: 120 }).pct <= 3);
});

t('Voltage drop warns above the usual small-conductor limits only', () => {
  assert.equal(More.vdrop({ awg: 14, feet: 50, amps: 16, volts: 120 }).over, true);
  assert.equal(More.vdrop({ awg: 14, feet: 50, amps: 15, volts: 120 }).over, false);
  assert.equal(More.vdrop({ awg: 12, feet: 50, amps: 20, volts: 120 }).over, false);
  assert.equal(More.vdrop({ awg: 8, feet: 50, amps: 30, volts: 120 }).over, false);
});

t('Power factor: matches the lesson example, and the lab goal is reachable', () => {
  const r = More.pf({ watts: 2400, pf: 0.8, volts: 240 });
  near(r.va, 3000);
  near(r.amps, 12.5);
  near(r.vars, 1800, 1e-9);
  near(r.ampsAtUnity, 10);
  near(More.pf({ watts: 900, pf: 0.6, volts: 240 }).vars, 1200, 1e-9);
  assert(More.pf({ watts: 2400, pf: 0.95, volts: 240 }).amps <= 11);
  near(More.pf({ watts: 1, pf: 1, volts: 1 }).angle, 0);
});

t('Counter: counts rising edges only, sets done at preset, and resets', () => {
  let s = { acc: 0, prev: false };
  const step = (sensor, reset = false) => (s = More.counterScan(s, { sensor, reset }, 3));
  step(true);
  step(true);
  step(true);
  assert.equal(s.acc, 1, 'held sensor counts once');
  step(false);
  step(true);
  step(false);
  step(true);
  assert.equal(s.acc, 3);
  assert.equal(s.done, true);
  step(false, true);
  assert.equal(s.acc, 0);
  assert.equal(s.done, false);
});

t('Every question has a valid answer and unique choices', () => {
  for (const [id, pool] of Object.entries(MORE_POOLS))
    for (const q of pool) {
      assert(q.a >= 0 && q.a < q.c.length, id);
      assert.equal(new Set(q.c).size, q.c.length, id + ': ' + q.q);
    }
});

console.log(n + ' new-lesson test groups passed');
