const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-ladder.js', 'lab-motor.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,Motor,POOLS,LAB_MAP};';
vm.runInContext(src, ctx);
const { LESSONS: L, EXTRA_LABS, Motor, POOLS, LAB_MAP } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const dang = (a, b) => ((b - a + 540) % 360) - 180;
t('Motors lesson now opens the motor lab, and the lab is registered after the 208/480 lab', () => {
  assert.equal(L.find(l => l.id === 'motors').lab, 'motor');
  assert.equal(LAB_MAP.motors, 'motor');
  const x = EXTRA_LABS.find(l => l.id === 'motor');
  assert(x && typeof x.render === 'function');
  assert.equal(x.after, 'volts');
});
t('Motors question pool has the extra question and stays valid', () => {
  const l = L.find(l => l.id === 'motors');
  assert(l.pool.length >= 5);
  l.pool.forEach(q => {
    assert(q.a >= 0 && q.a < q.c.length);
    assert.equal(new Set(q.c).size, q.c.length);
  });
});
t('Combined field strength is constant at 1.5 for every angle, both phase orders', () => {
  for (const rev of [false, true])
    for (let a = 0; a <= 360; a++) assert(Math.abs(Motor.field(a, rev).mag - 1.5) < 1e-9);
});
t('Field angle follows (electrical angle - 90 degrees) for A,B,C order', () => {
  for (let a = 0; a < 360; a += 7) {
    const f = Motor.field(a, false);
    assert(Math.abs(dang(f.ang, (a - 90 + 360) % 360)) < 1e-6);
  }
});
t('Field turns one way for A,B,C and the opposite way when two phases are swapped', () => {
  for (let a = 0; a < 350; a += 10) {
    assert(Math.abs(dang(Motor.field(a, false).ang, Motor.field(a + 10, false).ang) - 10) < 1e-6);
    assert(Math.abs(dang(Motor.field(a, true).ang, Motor.field(a + 10, true).ang) + 10) < 1e-6);
  }
});
t('One full electrical cycle turns the field exactly one full turn', () => {
  let tot = 0;
  for (let a = 0; a < 360; a += 5) tot += dang(Motor.field(a, false).ang, Motor.field(a + 5, false).ang);
  assert(Math.abs(tot - 360) < 1e-6);
});
t('Phase currents sum to zero', () => {
  for (let a = 0; a <= 360; a += 3)
    assert(Math.abs(Motor.field(a, false).i.reduce((x, y) => x + y, 0)) < 1e-12);
});
t('Synchronous speeds', () => {
  assert.equal(Motor.sync(60, 2), 3600);
  assert.equal(Motor.sync(60, 4), 1800);
  assert.equal(Motor.sync(60, 6), 1200);
  assert.equal(Motor.sync(60, 8), 900);
  assert.equal(Motor.sync(50, 4), 1500);
});
t('Rotor speed is below synchronous speed by the slip', () => {
  assert.equal(Motor.rotor(1800, 0), 1800);
  assert.equal(Motor.rotor(1800, 3), 1746);
  assert(Motor.rotor(1800, 10) < Motor.rotor(1800, 3));
});
console.log(n + ' motor test groups passed');
