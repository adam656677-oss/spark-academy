const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-transformer.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,Transformer};';
vm.runInContext(src, ctx);
const { LESSONS: L, EXTRA_LABS, Transformer: T } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
t('Transformer lesson sits right after single-phase, before split-phase, with a valid pool and lab', () => {
  const ix = id => L.findIndex(l => l.id === id);
  assert.equal(ix('transformer'), ix('single') + 1);
  assert(ix('transformer') < ix('split'));
  const l = L[ix('transformer')];
  assert.equal(l.lab, 'transformer');
  assert.equal(l.steps.length, 4);
  assert(l.pool.length >= 4);
  l.pool.forEach(q => {
    assert(q.a >= 0 && q.a < q.c.length);
    assert.equal(new Set(q.c).size, q.c.length);
  });
});
t('Transformer lab is registered after the split-phase lab', () => {
  const x = EXTRA_LABS.find(l => l.id === 'transformer');
  assert(x && typeof x.render === 'function');
  assert.equal(x.after, 'split');
});
t(
  'Worked example: 120 V, 500:100 turns gives 24 V; 12 ohm load draws 2 A; ideal primary current 0.4 A',
  () => {
    const c = T.calc(120, 500, 100, 12, 100);
    assert(Math.abs(c.vs - 24) < 1e-9);
    assert(Math.abs(c.is - 2) < 1e-9);
    assert(Math.abs(c.ps - 48) < 1e-9);
    assert(Math.abs(c.ip - 0.4) < 1e-9);
    assert.equal(c.type, 'step-down');
  }
);
t('Quiz question: 200 to 1000 turns is a factor of five', () => {
  assert.equal(T.calc(100, 200, 1000, 10, 100).vs, 500);
  assert.equal(T.calc(100, 200, 1000, 10, 100).ratio, 5);
});
t('Ideal: power in equals power out, and current ratio is the inverse of voltage ratio', () => {
  for (const vp of [120, 240, 480])
    for (const np of [100, 300, 1000])
      for (const ns of [100, 500, 1000])
        for (const r of [1, 12, 100]) {
          const c = T.calc(vp, np, ns, r, 100);
          assert(Math.abs(c.pin - c.ps) < 1e-9);
          assert(Math.abs(c.ip * vp - c.is * c.vs) < 1e-9);
          assert(Math.abs(c.is / c.ip - np / ns) < 1e-9);
        }
});
t('Step-up lowers the current and step-down raises it', () => {
  const up = T.calc(120, 100, 1000, 50, 100),
    dn = T.calc(120, 1000, 100, 5, 100);
  assert(up.is < up.ip);
  assert(dn.is > dn.ip);
  assert.equal(up.type, 'step-up');
});
t('With losses, input power exceeds output by exactly the loss', () => {
  const c = T.calc(120, 500, 100, 12, 98);
  assert(Math.abs(c.pin - 48 / 0.98) < 1e-9);
  assert(Math.abs(c.loss - (c.pin - c.ps)) < 1e-12);
  assert(c.loss > 0);
});
t('1:1 transformer is labeled isolation', () => {
  assert.equal(T.calc(120, 500, 500, 10, 100).type, 'isolation (1:1)');
});
console.log(n + ' transformer test groups passed');
