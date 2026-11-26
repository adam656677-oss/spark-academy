// Checks the PLC Academy curriculum: every module is complete, quizzes are valid, resources are https,
// labs exist, and the pages and scripts it needs are in place.
const assert = require('node:assert/strict');
const fs = require('fs');
const read = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const { PLC_MODULES: M, PLC_STAGES: S, PLC_RESOURCE_GROUPS: G } = require('./plc-content.js');
require('./industrial-content.js'); // Stage 5 adds its modules to the same lists
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const LABS = [
  'rack',
  'scan',
  'conveyor',
  'tank',
  'starter',
  'traffic',
  'network',
  'ladder',
  'wiring',
  'data',
  'languages',
  'safety',
  'troubleshoot',
  'well',
  'cabinet-build',
  'cabinet-fix',
  'station',
  'softstart',
  'ind-oneline',
  'ind-motor',
  'ind-wire',
  'ind-xfmr',
  'ind-ground',
  'ind-coord',
  'ind-arc',
  'ind-vfd',
  'ind-mcc',
  'ind-ats',
  'ind-pq',
  'ind-hazloc'
];

t('32 modules in five stages, with unique ids and every stage used', () => {
  assert.equal(M.length, 32);
  assert.equal(new Set(M.map(m => m.id)).size, 32);
  assert.equal(S.length, 5);
  for (const [id] of S)
    assert(
      M.some(m => m.stage === id),
      id
    );
  for (const m of M)
    assert(
      S.some(s => s[0] === m.stage),
      m.id
    );
});

t('Every module has Kids and Adults big ideas, sections, a lab, key words and resources', () => {
  for (const m of M) {
    assert(m.title && m.level && m.minutes > 0, m.id);
    assert(m.big.kids.length > 40 && m.big.adult.length > 60, m.id + ' big idea');
    assert(m.sections.length >= 3, m.id + ' sections');
    assert(
      m.sections.some(s => !s.adult),
      m.id + ' needs at least one section Kids can read'
    );
    assert(m.labs.length >= 1 && m.labs.every(l => LABS.includes(l.id)), m.id + ' lab');
    assert(m.terms.length >= 3 && m.terms.every(x => x.length === 2 && x[0] && x[1]), m.id + ' terms');
    assert(m.resources.length >= 3, m.id + ' resources');
  }
});

t('Every quiz has 5 questions, 3 distinct choices each, and a reason', () => {
  for (const m of M) {
    assert.equal(m.quiz.length, 5, m.id);
    assert.equal(new Set(m.quiz.map(x => x.q)).size, 5, m.id + ' repeats a question');
    for (const x of m.quiz) {
      assert.equal(x.c.length, 3, m.id + ': ' + x.q);
      assert.equal(new Set(x.c).size, 3, m.id + ': ' + x.q);
      assert(x.w && x.w.length > 8, m.id + ' reason');
    }
  }
});

t('Resources are https links with titles and descriptions, and none repeat within a module', () => {
  const all = [...M.flatMap(m => m.resources), ...G.flatMap(g => g[1])];
  for (const r of all) assert(/^https:\/\//.test(r.u) && r.t && r.d, r.u);
  for (const m of M) assert.equal(new Set(m.resources.map(r => r.u)).size, m.resources.length, m.id);
  assert(
    all.some(r => /openplc|autonomylogic/.test(r.u)),
    'OpenPLC is listed'
  );
});

t('Sections only use known parts, and tables are rectangular', () => {
  for (const m of M)
    for (const s of m.sections) {
      for (const k of Object.keys(s))
        assert(['h', 'p', 'list', 'table', 'code', 'note', 'adult', 'kids'].includes(k), m.id + ' ' + k);
      if (s.table)
        for (const r of s.table.rows) assert.equal(r.length, s.table.head.length, m.id + ' ' + s.h);
      if (s.note) assert(['tip', 'safety', 'myth'].includes(s.note.kind), m.id);
    }
});

t('Code samples in the lessons that look like ladder text parse in the engine', () => {
  const { PLCEngine: E } = require('./plc-engine.js');
  for (const m of M)
    for (const s of m.sections)
      if (s.code && /OTE|TON|CTU|OTL/.test(s.code.text) && !/IF |FOR |:=/.test(s.code.text)) {
        const text = s.code.text.replace(/\s*\/\/.*$/gm, '');
        assert.doesNotThrow(() => E.parse(text), m.id + ' ' + s.code.title);
      }
});

t('The PLC Academy page loads every script it uses, and they all exist', () => {
  const html = read('plc-academy.html');
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
  for (const f of new Set(refs)) assert(fs.existsSync(__dirname + '/' + f), 'missing ' + f);
  for (const f of [
    'gfx3d.js',
    'plc-engine.js',
    'plc-calc.js',
    'ladder-view.js',
    'plc-content.js',
    'plc-academy.js'
  ])
    assert(refs.includes(f), f);
  assert(
    fs.existsSync(__dirname + '/vendor/three-bundle.js') &&
      fs.existsSync(__dirname + '/vendor/LICENSE-three.txt')
  );
});

t('Every lab id is registered by a lab script', () => {
  const src = [
    'plc-labs.js',
    'plc-labs-scenes.js',
    'plc-labs-more.js',
    'plc-labs-workshop.js',
    'plc-labs-well.js',
    'plc-labs-station.js',
    'plc-labs-industrial-a.js',
    'plc-labs-industrial-b.js'
  ]
    .map(read)
    .join('\n');
  for (const id of LABS) assert(new RegExp(`(register|makeLab)\\('${id}'`).test(src), id);
});

t('The home page links to PLC Academy and loads the 3D toolkit lazily', () => {
  const html = read('index.html');
  assert(html.includes('href="plc-academy.html"'));
  assert(!/vendor\/three/.test(html), 'three.js must not load with the main page');
  assert(/<script src="gfx3d.js">/.test(html));
});

console.log(`\n${n} passed`);
