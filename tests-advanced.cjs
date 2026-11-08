const { Parallel, Logic, PARALLEL_LAB, LOGIC_LAB } = require('./lab-advanced.js');
let f = 0;
const t = (n, c) => {
  if (!c) {
    f++;
    console.log('FAIL', n);
  } else console.log('ok', n);
};
const B = (l, c = true) => ({ load: l, closed: c }),
  near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
let r = Parallel.solve([B('bulb'), B('none'), B('none')]);
t('single bulb normal', r.state === 'ok' && r.branches[0].level === 'normal' && near(r.I, 3 / 10.5));
r = Parallel.solve([B('bulb'), B('bulb'), B('none')]);
t(
  'two parallel bulbs both normal',
  r.branches[0].level === 'normal' && r.branches[1].level === 'normal' && near(r.Rpar, 5)
);
t('equal branch current', near(r.branches[0].I, r.branches[1].I));
t('branch currents sum to total', near(r.branches[0].I + r.branches[1].I, r.I));
const r2 = Parallel.solve([B('bulb'), B('bulb', false), B('none')]);
t('open switch kills only that branch', r2.branches[1].I === 0 && r2.branches[0].I > 0);
t('removing branch changes other bulb little', Math.abs(r2.branches[0].P - r.branches[0].P) < 0.2);
t('no branches open', Parallel.solve([B('none'), B('none'), B('none')]).state === 'open');
t('all switches open', Parallel.solve([B('bulb', false), B('none'), B('none')]).state === 'open');
r = Parallel.solve([B('bulb'), B('wire'), B('none')]);
t('wire branch is short', r.state === 'short' && r.I > 4 && r.branches[0].level === 'off');
r = Parallel.solve([B('resistor'), B('resistor'), B('resistor')]);
t('three 20 ohm = 6.667', near(r.Rpar, 20 / 3));
t('resistor level n/a', r.branches[0].level === 'n/a');
let s = { acc: 0 },
  o;
for (let i = 1; i <= 2; i++) {
  o = Logic.scan(s, { a: true });
  s.acc = o.acc;
  t('scan ' + i + ' not yet', !o.out);
}
o = Logic.scan(s, { b: true });
s.acc = o.acc;
t('third scan on (B works as OR)', o.out && o.acc === 3);
o = Logic.scan(s, { b: true });
t('acc caps at preset', o.acc === 3);
o = Logic.scan(s, { a: true, stop: true });
s.acc = o.acc;
t('stop drops output and resets timer', !o.out && o.acc === 0);
o = Logic.scan({ acc: 0 }, {});
t('no input false', !o.rung && !o.out);
o = Logic.scan({ acc: 2 }, {});
t('release resets timer', o.acc === 0);
const el = {};
const h = {
  $: id => el[id] || (el[id] = { style: {}, setAttribute() {}, checked: true, value: '' }),
  out: m => {
    h.last = m;
  }
};
for (const L of [PARALLEL_LAB, LOGIC_LAB]) {
  const pn = {};
  try {
    L.render(pn, h);
    t('render ' + L.id + ' runs', typeof pn.innerHTML === 'string' && pn.innerHTML.length > 50);
  } catch (e) {
    t('render ' + L.id + ' ' + e.message, false);
  }
}
console.log(f ? f + ' FAILED' : 'ALL PASSED');
process.exit(f ? 1 : 0);
