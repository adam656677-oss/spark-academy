// Loads every script exactly as index.html does, in the same order, and checks
// that the whole course fits together: lesson and lab counts, unique ids,
// lesson-to-lab links, lab-menu groups, question banks, and README claims.
const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const read = f => fs.readFileSync(__dirname + '/' + f, 'utf8');

const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};

t('Every script and stylesheet referenced by the two pages exists', () => {
  assert(scripts.length > 0);
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
  const nec = read('nec-guide.html');
  refs.push(...[...nec.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]));
  for (const f of new Set(refs)) assert(fs.existsSync(__dirname + '/' + f), 'missing ' + f);
  assert(
    /url\(electric-background\.svg\)/.test(read('styles.css')) &&
      fs.existsSync(__dirname + '/electric-background.svg')
  );
});

// Run the scripts in page order (no DOM, so the UI code is skipped), then do
// what app.js does at start-up: applyContent(LESSONS).
const ctx = vm.createContext({ console });
const bundle =
  scripts.map(read).join('\n;\n') +
  '\napplyContent(LESSONS);\nthis.OUT={LESSONS,EXTRA_LABS,POOLS,LAB_GROUPS,KIDS_LAB_TIPS,CORE_LABS,LESSON_EXTRAS,UNIT_INFO,LAB_GUIDES,DIAGRAMS,labList:buildLabList(EXTRA_LABS)};';
vm.runInContext(bundle, ctx);
const { LESSONS: L, EXTRA_LABS: XL, CORE_LABS } = ctx.OUT;

const labIds = ctx.OUT.labList.map(x => x[0]);

t('28 lessons with unique ids', () => {
  assert.equal(L.length, 28);
  assert.equal(new Set(L.map(l => l.id)).size, 28);
});

t('31 labs with unique ids, and every extra lab can render', () => {
  assert.equal(labIds.length, 31);
  assert.equal(new Set(labIds).size, 31);
  XL.forEach(l => {
    assert(l.id && l.title && typeof l.render === 'function', l.id);
  });
});

t('Every lesson is complete and its related lab exists (or is deliberately none)', () => {
  for (const l of L) {
    assert(l.title && l.group && l.kids && l.adult && l.example && l.why, l.id);
    assert.equal(l.steps.length, 4, l.id);
    assert(/^https:\/\//.test(l.source), l.id + ' source');
    assert(l.lab === null || labIds.includes(l.lab), l.id + ' -> ' + l.lab);
  }
  assert.equal(
    L.filter(l => !l.lab)
      .map(l => l.id)
      .join(),
    'transistor'
  );
});

t('Every Adults question bank has at least 9 questions with a valid answer and no repeated choices', () => {
  for (const l of L) {
    assert(l.pool.length >= 9, l.id + ' has only ' + l.pool.length + ' questions');
    for (const q of l.pool) {
      assert(q.q && q.w, l.id);
      assert(Number.isInteger(q.a) && q.a >= 0 && q.a < q.c.length, l.id + ': ' + q.q);
      assert.equal(new Set(q.c).size, q.c.length, l.id + ': ' + q.q);
    }
    assert.equal(new Set(l.pool.map(q => q.q)).size, l.pool.length, l.id + ' repeats a question');
  }
});

t('Every lesson has Kids steps, a Kids example and at least 6 valid Kids questions', () => {
  for (const l of L) {
    assert.equal((l.kidSteps || []).length, 4, l.id + ' kid steps');
    assert(l.kidExample, l.id + ' kid example');
    assert((l.kidPool || []).length >= 6, l.id + ' kid questions');
    for (const q of l.kidPool) {
      assert(q.q && q.w && q.c.length === 3, l.id + ': ' + q.q);
      assert(Number.isInteger(q.a) && q.a >= 0 && q.a < 3, l.id + ': ' + q.q);
      assert.equal(new Set(q.c).size, 3, l.id + ': ' + q.q);
    }
  }
});

t('Every lab has a Kids tip, and every tip belongs to a real lab', () => {
  const tips = Object.keys(ctx.OUT.KIDS_LAB_TIPS);
  assert.deepEqual([...tips].sort(), [...labIds].sort());
});

t('The lab menu groups in ui-polish.js cover every lab exactly once', () => {
  const grouped = ctx.OUT.LAB_GROUPS.flatMap(g => [...g[1]]);
  assert.equal(new Set(grouped).size, grouped.length, 'a lab is in two groups');
  assert.deepEqual([...grouped].sort(), [...labIds].sort());
});

t('Every lesson has a big idea for both sides, a comparison, a mix-up, key words and a picture', () => {
  const X = ctx.OUT.LESSON_EXTRAS;
  assert.deepEqual(Object.keys(X).sort(), [...L.map(l => l.id)].sort());
  for (const l of L) {
    const x = X[l.id];
    assert(x.idea.kids && x.idea.adults && x.analogy && x.myth && x.truth && x.cap, l.id);
    assert(x.terms.length >= 3, l.id + ' key words');
    x.terms.forEach(t => assert(t.length === 2 && t[0] && t[1], l.id));
    const svg = ctx.OUT.DIAGRAMS[l.id]();
    assert(
      /^<svg class="diagram" viewBox="0 0 320 190" role="img" aria-label="[^"]{15,}">/.test(svg),
      l.id + ' picture'
    );
    assert(!/NaN|undefined/.test(svg), l.id + ' picture has a bad number');
  }
  assert.deepEqual(Object.keys(ctx.OUT.DIAGRAMS).sort(), [...L.map(l => l.id)].sort());
});

t('Every unit has a description, and every lab has a three-step guide', () => {
  assert.deepEqual(Object.keys(ctx.OUT.UNIT_INFO).sort(), [...new Set([...L].map(l => l.group))].sort());
  assert.deepEqual(Object.keys(ctx.OUT.LAB_GUIDES).sort(), [...labIds].sort());
  for (const id of labIds) {
    assert.equal(ctx.OUT.LAB_GUIDES[id].length, 3, id);
    ctx.OUT.LAB_GUIDES[id].forEach(s => assert(s.length > 15, id));
  }
});

t('README and the page agree with the real counts', () => {
  const readme = read('README.md');
  assert(/28 lessons, 31 virtual labs/.test(readme));
  assert(html.includes('max="28"'));
  for (const f of fs.readdirSync(__dirname).filter(f => /^tests.*\.cjs$/.test(f)))
    assert(readme.includes(f), 'README does not list ' + f);
});

t('The electrician review packet is up to date (run node build-review.cjs after content changes)', () => {
  const { buildReview } = require('./build-review.cjs');
  // Compare without line endings: Git on Windows may check files out with CRLF.
  const lf = t => t.replace(/\r\n/g, '\n');
  assert.equal(
    lf(read('review/electrician-review.html')),
    lf(buildReview()),
    'review/electrician-review.html is stale'
  );
});

console.log(n + ' whole-course test groups passed');
