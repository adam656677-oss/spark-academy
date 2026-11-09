const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-ladder.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,Ladder,POOLS};';
vm.runInContext(src, ctx);
const { LESSONS: L, EXTRA_LABS, Ladder, POOLS } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
t('Seal-in lesson sits right after the PLC lesson and has a valid pool', () => {
  const ix = id => L.findIndex(l => l.id === id);
  assert.equal(ix('seal'), ix('plc') + 1);
  const l = L[ix('seal')];
  assert.equal(l.lab, 'ladder');
  assert.equal(l.steps.length, 4);
  assert(l.pool.length >= 4);
  l.pool.forEach(q => {
    assert(q.a >= 0 && q.a < q.c.length);
    assert.equal(new Set(q.c).size, q.c.length);
  });
});
t('Ladder lab is registered after the PLC lab', () => {
  const x = EXTRA_LABS.find(l => l.id === 'ladder');
  assert(x && typeof x.render === 'function');
  assert.equal(x.after, 'plc');
});
t('Power-up: START alone starts the motor', () => {
  const r = Ladder.scan({ motor: false }, { start: true, stop: false, trip: false });
  assert.equal(r.motor, true);
});
t('Seal-in: after START is released the motor stays on', () => {
  let s = { motor: false };
  s = { motor: Ladder.scan(s, { start: true, stop: false, trip: false }).motor };
  s = { motor: Ladder.scan(s, { start: false, stop: false, trip: false }).motor };
  assert.equal(s.motor, true);
});
t('STOP drops the motor out, and it stays off after STOP is released', () => {
  let s = { motor: true };
  s = { motor: Ladder.scan(s, { start: false, stop: true, trip: false }).motor };
  assert.equal(s.motor, false);
  s = { motor: Ladder.scan(s, { start: false, stop: false, trip: false }).motor };
  assert.equal(s.motor, false);
});
t('STOP wins when START and STOP are both pressed', () => {
  assert.equal(Ladder.scan({ motor: false }, { start: true, stop: true, trip: false }).motor, false);
  assert.equal(Ladder.scan({ motor: true }, { start: true, stop: true, trip: false }).motor, false);
});
t('Overload trip drops the motor out and blocks restarting', () => {
  assert.equal(Ladder.scan({ motor: true }, { start: false, stop: false, trip: true }).motor, false);
  assert.equal(Ladder.scan({ motor: false }, { start: true, stop: false, trip: true }).motor, false);
});
t('Full truth table matches (START or MOTOR) and not STOP and not TRIP', () => {
  for (const m of [false, true])
    for (const a of [false, true])
      for (const b of [false, true])
        for (const c of [false, true])
          assert.equal(Ladder.scan({ motor: m }, { start: a, stop: b, trip: c }).motor, (a || m) && !b && !c);
});
console.log(n + ' ladder test groups passed');
