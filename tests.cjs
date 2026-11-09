const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const P = require('./app.js');
const ctx = vm.createContext({ module: undefined, console });
const bundle =
  ['curriculum.js', 'questions.js', 'content-power.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,Volts,POOLS,LAB_MAP};';
vm.runInContext(bundle, ctx);
const { LESSONS: L, EXTRA_LABS, Volts, POOLS, LAB_MAP } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const seeded = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const LABS = ['circuit', 'split', 'ohm', 'network', 'led', 'capacitor', 'phase', 'volts', 'plc', 'fault'];
t('17 lessons, unique ids, correct order of the power lessons', () => {
  assert.equal(L.length, 17);
  assert.equal(new Set(L.map(l => l.id)).size, 17);
  const ix = id => L.findIndex(l => l.id === id);
  assert.equal(ix('split'), ix('single') + 1);
  assert.equal(ix('voltages'), ix('connections') + 1);
  assert(ix('split') < ix('three'));
  assert(ix('three') < ix('voltages'));
});
t('Every lesson is complete and every lab id is valid or null', () =>
  L.forEach(l => {
    assert(l.kids && l.adult && l.example && l.why);
    assert.equal(l.steps.length, 4);
    assert(l.lab === null || LABS.includes(l.lab), l.id);
    assert(l.source.startsWith('https://'));
  })
);
t('Wye/delta and 208/480 V lessons open the 208/480 lab', () => {
  assert.equal(L.find(l => l.id === 'connections').lab, 'volts');
  assert.equal(L.find(l => l.id === 'voltages').lab, 'volts');
});
t('Extra lab is registered with id, title, render', () => {
  assert.equal(EXTRA_LABS.length, 1);
  const x = EXTRA_LABS[0];
  assert.equal(x.id, 'volts');
  assert(x.title && typeof x.render === 'function');
});
t('Each lesson has a pool of at least 4 unique, valid questions', () =>
  L.forEach(l => {
    assert(l.pool.length >= 4, l.id);
    const seen = new Set();
    l.pool.forEach(q => {
      assert(q.q && q.w);
      assert(q.c.length >= 3);
      assert(q.a >= 0 && q.a < q.c.length);
      assert.equal(new Set(q.c).size, q.c.length);
      assert(!seen.has(q.q));
      seen.add(q.q);
    });
  })
);
t('Quiz shuffling keeps the correct answer', () => {
  for (let s = 1; s < 200; s++) {
    const rng = seeded(s);
    L.forEach(l =>
      P.Quiz.build(l.pool, 3, rng).forEach(it => {
        const src = l.pool.find(q => q.q === it.q);
        assert.equal(it.c[it.a], src.c[src.a]);
      })
    );
  }
});
t(
  '208Y/120 V and 480Y/277 V: line-to-line is sqrt(3) times line-to-neutral and rounds to the nameplate',
  () => {
    for (const k of ['208', '480']) {
      const s = Volts.systems[k];
      assert.equal(Math.round(Volts.llFromLn(s.ln)), s.ll);
    }
    assert(Math.abs(Volts.llFromLn(120) - 207.85) < 0.01);
    assert(Math.abs(Volts.llFromLn(277) - 479.78) < 0.01);
  }
);
t('Three phases sum to zero and A-B equals sqrt(3) sin(angle+30 degrees)', () => {
  for (let a = 0; a <= 360; a += 3) {
    const w = Volts.wave(a);
    assert(Math.abs(w.A + w.B + w.C) < 1e-12);
    assert(Math.abs(w.AB - Math.sqrt(3) * Math.sin(((a + 30) * Math.PI) / 180)) < 1e-12);
  }
});
t('A-B peaks at 60 degrees offset: peak is sqrt(3) at angle 60', () => {
  assert(Math.abs(Volts.wave(60).AB - Math.sqrt(3)) < 1e-12);
});
t('Split-phase maths', () => {
  for (let a = 0; a <= 360; a += 5) {
    const s = P.split(a);
    assert(Math.abs(s.l1 + s.l2) < 1e-12);
    assert(Math.abs(s.l12 - 2 * s.l1) < 1e-12);
  }
});
t('Ohm, series/parallel, LED, capacitor, AND, PLC scan', () => {
  assert.equal(P.current(6, 300), 0.02);
  assert.equal(P.equivalent(100, 100, 'parallel'), 50);
  assert.equal(P.led(5, 300, true), 0.01);
  assert(Math.abs(P.capacitor(5, 1000, 0.001, 1) - 3.160602794) < 1e-8);
  assert.equal(P.run(true, false), false);
  let s = { stage: 0, request: false, box: false, result: false, output: false };
  s = P.scan(s, true, true);
  s = P.scan(s, false, false);
  assert.equal(s.output, false);
  s = P.scan(s, false, false);
  assert.equal(s.output, true);
});
console.log(n + ' test groups passed');
