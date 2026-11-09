const assert = require('node:assert/strict');
const { Progress } = require('./app.js');
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const ids = ['safety', 'circuit', 'ohm'];

t('A downloaded file loads back unchanged', () => {
  const passed = { kids: ['safety', 'ohm'], adults: ['circuit'] },
    scores = { kids: { safety: 3, ohm: 2 }, adults: { circuit: 1 } };
  const back = Progress.clean(
    JSON.parse(JSON.stringify(Progress.make(passed, scores, '2026-11-08T00:00:00Z'))),
    ids
  );
  assert.deepEqual(back, { passed, scores });
});

t('Unknown lessons, bad scores and duplicates are dropped', () => {
  const back = Progress.clean(
    {
      app: 'spark-academy',
      passed: { kids: ['safety', 'safety', 'nope'], adults: 'oops' },
      scores: { kids: { safety: 4, ohm: 2.5, circuit: 2, nope: 3 }, adults: null }
    },
    ids
  );
  assert.deepEqual(back.passed, { kids: ['safety'], adults: [] });
  assert.deepEqual(back.scores, { kids: { circuit: 2 }, adults: {} });
});

t('Files from other apps are refused with a clear message', () => {
  assert.throws(() => Progress.clean({ passed: {} }, ids), /not a Spark Academy progress file/);
  assert.throws(() => Progress.clean(null, ids), /not a Spark Academy progress file/);
  assert.throws(() => Progress.clean({ app: 'spark-academy' }, ids), /not a Spark Academy progress file/);
});

console.log(n + ' progress-file test groups passed');
