const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-builder.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={EXTRA_LABS,Builder};';
vm.runInContext(src, ctx);
const { EXTRA_LABS, Builder } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const S = (...a) => Builder.solve(a);
t('Builder lab is registered after the lamp lab', () => {
  const x = EXTRA_LABS.find(l => l.id === 'builder');
  assert(x && typeof x.render === 'function');
  assert.equal(x.after, 'circuit');
});
t('No battery gives no current', () => {
  const r = S('wire', 'bulb', 'wire', 'wire', 'wire');
  assert.equal(r.state, 'nobattery');
  assert.equal(r.I, 0);
});
t('An empty gap or an open switch breaks the loop', () => {
  assert.equal(S('battery', 'gap', 'bulb', 'wire', 'wire').state, 'open');
  assert.equal(S('battery', 'swopen', 'bulb', 'wire', 'wire').state, 'open');
  assert.equal(S('battery', 'gap', 'bulb', 'wire', 'wire').I, 0);
});
t('Battery, closed switch, bulb and wires lights the bulb at normal brightness', () => {
  const r = S('battery', 'swclosed', 'bulb', 'wire', 'wire');
  assert.equal(r.state, 'ok');
  assert.equal(r.level, 'normal');
  assert(Math.abs(r.I - 3 / 10.7) < 1e-9);
});
t('Adding a resistor makes the bulb dim', () => {
  assert.equal(S('battery', 'bulb', 'resistor', 'wire', 'wire').level, 'dim');
});
t('Two batteries in series make the bulb overdriven', () => {
  const r = S('battery', 'battery', 'bulb', 'wire', 'wire');
  assert.equal(r.V, 6);
  assert.equal(r.level, 'overdriven');
});
t('Two bulbs in series on one battery are dim, and three resistors in series leave the bulb off', () => {
  assert.equal(S('battery', 'bulb', 'bulb', 'wire', 'wire').level, 'dim');
  assert.equal(S('battery', 'bulb', 'resistor', 'resistor', 'resistor').level, 'off');
});
t('Battery and wires only is a short circuit with a large current', () => {
  const r = S('battery', 'wire', 'wire', 'wire', 'wire');
  assert.equal(r.state, 'short');
  assert(r.I > 3);
});
t('Ohm law: current equals total voltage over total resistance', () => {
  const r = S('battery', 'battery', 'bulb', 'resistor', 'wire');
  assert(Math.abs(r.I - r.V / r.R) < 1e-12);
  assert(Math.abs(r.R - (1 + 10 + 20 + 0.1)) < 1e-12);
});
console.log(n + ' builder test groups passed');
