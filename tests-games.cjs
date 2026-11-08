const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
const ctx = vm.createContext({ console });
const src =
  ['curriculum.js', 'questions.js', 'content-power.js', 'lab-games.js']
    .map(f => fs.readFileSync(__dirname + '/' + f, 'utf8'))
    .join('\n') + '\napplyContent(LESSONS);\nthis.OUT={EXTRA_LABS,Games,GAME_LABS};';
vm.runInContext(src, ctx);
const { EXTRA_LABS, Games, GAME_LABS } = ctx.OUT;
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const seeded = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
t('Three game labs are registered in order after the fault lab', () => {
  const ids = EXTRA_LABS.filter(l => l.id.startsWith('game-')).map(l => l.id + '<' + l.after);
  assert.equal(
    JSON.stringify(ids),
    JSON.stringify(['game-conduct<fault', 'game-symbols<game-conduct', 'game-safe<game-symbols'])
  );
});
t('Conductor items: 4 conductors and 4 insulators, all with explanations', () => {
  assert.equal(Games.conduct.length, 8);
  assert.equal(Games.conduct.filter(x => x.a === 0).length, 4);
  assert.equal(Games.conduct.filter(x => x.a === 1).length, 4);
  Games.conduct.forEach(x => assert(x.q && x.w));
});
t('Safety cards: 8 cards, 4 safe and 4 unsafe, all with explanations', () => {
  assert.equal(Games.safe.length, 8);
  assert.equal(Games.safe.filter(x => x.a === 0).length, 4);
  Games.safe.forEach(x => assert(x.q && x.w && (x.a === 0 || x.a === 1)));
});
t('Fixed-choice rounds map to the two labels', () => {
  const r = Games.fixed(Games.conduct, ['Conductor', 'Insulator']);
  assert.equal(r[0].c[r[0].a], 'Conductor');
  assert.equal(r[4].c[r[4].a], 'Insulator');
});
t('Symbol rounds: six rounds, three unique choices, correct answer present, symbol drawn', () => {
  for (let s = 1; s < 200; s++) {
    const r = Games.symbolRounds(seeded(s));
    assert.equal(r.length, 6);
    assert.equal(new Set(r.map(x => x.w)).size, 6);
    r.forEach(x => {
      assert.equal(x.c.length, 3);
      assert.equal(new Set(x.c).size, 3);
      assert(x.a >= 0 && x.a < 3);
      assert(x.visual.includes('<svg'));
    });
  }
});
t('Shuffle keeps every element and moves the correct symbol position around', () => {
  const pos = new Set();
  for (let s = 1; s < 80; s++) {
    const r = Games.symbolRounds(seeded(s))[0];
    pos.add(r.a);
  }
  assert(pos.size >= 2);
  const a = [1, 2, 3, 4, 5];
  assert.equal(JSON.stringify(Array.from(Games.shuffle(a, seeded(3))).sort()), JSON.stringify(a));
});
console.log(n + ' game test groups passed');
