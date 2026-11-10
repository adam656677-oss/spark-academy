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

t('Six game labs are registered in order after the fault lab, each with a menu name and blurb', () => {
  const ids = EXTRA_LABS.filter(l => l.id.startsWith('game-')).map(l => l.id + '<' + l.after);
  assert.equal(
    ids.join(),
    'game-conduct<fault,game-symbols<game-conduct,game-safe<game-symbols,game-ohm<game-safe,game-breaker<game-ohm,game-logic<game-breaker'
  );
  GAME_LABS.forEach(g => assert(g.short && g.blurb && typeof g.render === 'function', g.id));
});
t('Conductor and safety cards: an even split, unique, all with explanations', () => {
  for (const [list, half] of [
    [Games.conduct, 9],
    [Games.safe, 8]
  ]) {
    assert.equal(list.length, half * 2);
    assert.equal(list.filter(x => x.a === 0).length, half);
    assert.equal(new Set(list.map(x => x.q)).size, list.length);
    list.forEach(x => assert(x.q && x.w && (x.a === 0 || x.a === 1)));
  }
});
t('Balanced rounds: the asked-for number, half of each answer, no repeats', () => {
  for (let s = 1; s < 100; s++) {
    const r = Games.balanced(Games.conduct, 10, seeded(s));
    assert.equal(r.length, 10);
    assert.equal(r.filter(x => x.a === 0).length, 5);
    assert.equal(new Set(r.map(x => x.q)).size, 10);
  }
  assert.equal(Games.balanced(Games.safe, 8, seeded(5)).filter(x => x.a === 1).length, 4);
});
t('Stars and streak points', () => {
  assert.deepEqual(
    [10, 8, 7, 5, 4, 0].map(s => Games.stars(s, 10)),
    [3, 2, 1, 1, 0, 0]
  );
  assert.deepEqual([0, 1, 2, 4, 9].map(Games.points), [10, 15, 20, 30, 30]);
});
t('Symbol deck: 12 cards, each symbol paired with its name, and only those are pairs', () => {
  assert.equal(new Set(Games.symbols.map(s => s.name)).size, Games.symbols.length);
  for (let s = 1; s < 100; s++) {
    const d = Games.deck(seeded(s));
    assert.equal(d.length, 12);
    const keys = [...new Set(d.map(c => c.key))];
    assert.equal(keys.length, 6);
    keys.forEach(k => {
      const two = d.filter(c => c.key === k);
      assert.equal(
        two
          .map(c => c.kind)
          .sort()
          .join(),
        'name,symbol'
      );
      assert(Games.isPair(two[0], two[1]));
    });
    assert(!Games.isPair(d[0], d[0]));
    assert(Games.symbolSvg(d[0].s).includes('<svg'));
  }
  assert.deepEqual(
    [6, 8, 9, 11, 12, 15, 16].map(x => Games.matchStars(x)),
    [3, 3, 2, 2, 1, 1, 0]
  );
});
t("Ohm's law rounds: 8 different questions, 3 different choices, and the right answer is right", () => {
  for (let s = 1; s < 150; s++) {
    for (const kids of [false, true]) {
      const r = Games.ohmRounds(seeded(s), kids, 8);
      assert.equal(r.length, 8);
      assert.equal(new Set(r.map(x => x.q)).size, 8);
      r.forEach(x => {
        assert.equal(new Set(x.c).size, 3);
        assert(x.a >= 0 && x.a < 3 && x.w);
      });
    }
    const q = Games.ohmAdult(seeded(s)),
      nums = q.q.match(/[\d.]+(?= (?:V|A|Ω))/g).map(Number),
      ans = parseFloat(q.c[q.a]);
    if (/What is the current/.test(q.q)) assert(Math.abs(ans - nums[0] / nums[1]) < 0.006, q.q);
    else if (/What is the voltage/.test(q.q)) assert(Math.abs(ans - nums[0] * nums[1]) < 0.3, q.q);
    else assert(Math.abs(ans - nums[0] / nums[1]) < 0.3, q.q);
  }
});
t('Breaker budget: best load never trips, is truly the best, and scoring punishes a trip', () => {
  assert.equal(Games.bestLoad([125, 100, 75], 150), 125);
  assert.equal(Games.bestLoad([100, 30, 15, 5], 150), 150);
  assert.equal(Games.bestLoad([200], 150), 0);
  assert.equal(Games.loadScore(160, 150, 150), 0);
  assert.equal(Games.loadScore(150, 150, 150), 100);
  assert.equal(Games.loadScore(75, 150, 150), 50);
  for (let s = 1; s < 100; s++) {
    const list = Games.breakerRound(seeded(s)),
      amps = list.map(x => x[1]),
      best = Games.bestLoad(amps, Games.LIMIT);
    assert.equal(new Set(list.map(x => x[0])).size, 6);
    let top = 0;
    for (let m = 0; m < 64; m++) {
      const sum = amps.reduce((a, v, i) => a + ((m >> i) & 1 ? v : 0), 0);
      if (sum <= Games.LIMIT && sum > top) top = sum;
    }
    assert.equal(best, top);
  }
});
t('Rung reader: AND, OR and normally closed contacts follow their truth tables', () => {
  const [AND, OR, ANDNOT] = Games.rungs;
  const on = (r, A, B, C) => Games.rungOn(r, { A, B, C });
  assert.deepEqual([on(AND, 1, 1), on(AND, 1, 0), on(AND, 0, 1), on(AND, 0, 0)], [true, false, false, false]);
  assert.deepEqual([on(OR, 1, 1), on(OR, 1, 0), on(OR, 0, 1), on(OR, 0, 0)], [true, true, true, false]);
  assert.deepEqual([on(ANDNOT, 1, 0), on(ANDNOT, 1, 1), on(ANDNOT, 0, 0)], [true, false, false]);
  const seen = new Set();
  for (let s = 1; s < 200; s++) {
    const r = Games.rungRound(seeded(s));
    assert.equal(r.on, Games.rungOn(r.rung, r.inputs));
    assert(r.w.length > 20);
    assert.equal(/broken/.test(r.w), !r.on);
    seen.add(r.on);
    // The drawing must not give the answer away by coloring closed contacts.
    assert(!/1f4f45|82e8d0/.test(Games.rungSvg(r.rung, r.inputs)));
  }
  assert.equal(seen.size, 2);
});
t('Shuffle keeps every element', () => {
  const a = [1, 2, 3, 4, 5];
  assert.equal(JSON.stringify(Array.from(Games.shuffle(a, seeded(3))).sort()), JSON.stringify(a));
});
console.log(n + ' game test groups passed');
