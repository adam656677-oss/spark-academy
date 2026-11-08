const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-meter.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,Meter};';
vm.runInContext(src, ctx);
const { LESSONS: L, EXTRA_LABS, Meter: M } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
t('Meter lesson sits right after the power lesson with a valid pool and lab', () => {
  const ix = id => L.findIndex(l => l.id === id);
  assert.equal(ix('meter'), ix('power') + 1);
  const l = L[ix('meter')];
  assert.equal(l.lab, 'meter');
  assert.equal(l.steps.length, 4);
  assert(l.pool.length >= 5);
  l.pool.forEach(q => {
    assert(q.a >= 0 && q.a < q.c.length);
    assert.equal(new Set(q.c).size, q.c.length);
  });
});
t('Meter lab is registered after the lamp lab', () => {
  const x = EXTRA_LABS.find(l => l.id === 'meter');
  assert(x && typeof x.render === 'function');
  assert.equal(x.after, 'circuit');
});
t('Voltage across R1, R2 and the source are 2, 4, and 6 V and add up', () => {
  const a = M.read('V', 'R1', true),
    b = M.read('V', 'R2', true),
    c = M.read('V', 'source', true);
  assert.equal(a.text, '2.00 V');
  assert.equal(b.text, '4.00 V');
  assert.equal(c.text, '6.00 V');
  assert([a, b, c].every(x => x.verdict === 'good'));
});
t('Voltmeter in series is flagged as the wrong connection', () => {
  const r = M.read('V', 'series', true);
  assert.equal(r.verdict, 'wrong');
  assert(/series/.test(r.note));
});
t('Ammeter in series reads 20.0 mA, and across parts it is wrong with a changed circuit', () => {
  assert.equal(M.read('A', 'series', true).text, '20.0 mA');
  assert.equal(M.read('A', 'series', true).verdict, 'good');
  assert.equal(M.read('A', 'R1', true).text, '30.0 mA');
  assert.equal(M.read('A', 'R1', true).verdict, 'wrong');
  assert.equal(M.read('A', 'R2', true).text, '60.0 mA');
  assert.equal(M.read('A', 'R2', true).verdict, 'wrong');
});
t('Ammeter across the source is the dangerous mistake (fuse blown)', () => {
  const r = M.read('A', 'source', true);
  assert.equal(r.verdict, 'invalid');
  assert.equal(r.text, 'Fuse blown');
});
t('Ohmmeter reads 100, 200, and 300 ohms with power off', () => {
  assert.equal(M.read('O', 'R1', false).text, '100 Ω');
  assert.equal(M.read('O', 'R2', false).text, '200 Ω');
  assert.equal(M.read('O', 'source', false).text, '300 Ω');
  assert.equal(M.read('O', 'series', false).verdict, 'wrong');
});
t('Ohmmeter on a powered circuit is invalid for every position', () => {
  for (const pos of ['R1', 'R2', 'source', 'series']) assert.equal(M.read('O', pos, true).verdict, 'invalid');
});
t('With the circuit off, voltage and current read zero', () => {
  for (const pos of ['R1', 'R2', 'source', 'series']) {
    assert.equal(M.read('V', pos, false).text, '0.00 V');
    assert.equal(M.read('A', pos, false).text, '0.0 mA');
  }
});
t(
  'Ohms law consistency: 6 V over 300 ohms is 20 mA, and 20 mA times 100 and 200 ohms gives 2 V and 4 V',
  () => {
    assert(Math.abs(6 / 300 - 0.02) < 1e-12);
    assert(Math.abs(0.02 * 100 - 2) < 1e-12);
    assert(Math.abs(0.02 * 200 - 4) < 1e-12);
  }
);
console.log(n + ' meter test groups passed');
