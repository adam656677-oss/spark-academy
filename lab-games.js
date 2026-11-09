const Games = {
  shuffle: (a, rng) => {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  },
  conduct: [
    { q: 'Copper wire', a: 0, w: 'Metals such as copper let electric current flow easily.' },
    { q: 'Aluminum foil', a: 0, w: 'Aluminum is a metal, so it conducts.' },
    { q: 'Iron nail', a: 0, w: 'Iron is a metal, so it conducts.' },
    { q: 'Steel spoon', a: 0, w: 'Steel is a metal, so it conducts.' },
    { q: 'Rubber band', a: 1, w: 'Rubber resists current, which is why it covers wires and cords.' },
    { q: 'Plastic spoon', a: 1, w: 'Plastic resists current, so it is an insulator.' },
    { q: 'Glass marble', a: 1, w: 'Glass resists current, so it is an insulator.' },
    { q: 'Rubber eraser', a: 1, w: 'Rubber resists current, so it is an insulator.' }
  ],
  safe: [
    {
      q: 'Telling a grown-up about a frayed cord',
      a: 0,
      w: 'Damaged cords can shock or start fires. An adult should handle them.'
    },
    {
      q: 'Pulling a plug out of the wall by its cord',
      a: 1,
      w: 'Pulling on the cord can damage it. Hold the plug itself, ideally with an adult nearby.'
    },
    {
      q: 'Using a hair dryer while sitting in the bathtub',
      a: 1,
      w: 'Water and plugged-in electrical devices are a deadly mix.'
    },
    {
      q: 'Staying far away from a fallen power line and telling an adult',
      a: 0,
      w: 'Fallen lines can be live. Stay far away and tell an adult so they can call for help.'
    },
    {
      q: 'Flying a kite near power lines',
      a: 1,
      w: 'A kite or string can touch the lines and carry electricity to you. Fly kites in open areas.'
    },
    {
      q: 'Asking an adult for help with a broken appliance',
      a: 0,
      w: 'Broken appliances should be handled by an adult or a qualified repair person.'
    },
    {
      q: 'Poking a fork into a plugged-in toaster to get toast out',
      a: 1,
      w: 'Metal in a plugged-in toaster can shock you. Unplug first with adult help.'
    },
    {
      q: 'Keeping cords out from under rugs and away from water',
      a: 0,
      w: 'Cords under rugs can overheat, and water near electricity is dangerous.'
    }
  ],
  symbols: [
    { name: 'Battery', d: '<path d="M10 30H52M52 10V50M66 20V40M66 30H110" />' },
    { name: 'Resistor', d: '<path d="M10 30H30L38 14L50 46L62 14L74 46L82 30H110" />' },
    {
      name: 'Switch',
      d: '<path d="M10 40H40M80 40H110M40 40L78 18" /><circle cx="40" cy="40" r="3"/><circle cx="80" cy="40" r="3"/>'
    },
    {
      name: 'Light bulb',
      d: '<path d="M10 30H44M76 30H110M46 16L74 44M74 16L46 44" /><circle cx="60" cy="30" r="16" fill="none"/>'
    },
    { name: 'Capacitor', d: '<path d="M10 30H52M52 12V48M68 12V48M68 30H110" />' },
    { name: 'Ground', d: '<path d="M60 6V28M38 28H82M46 37H74M54 46H66" />' }
  ],
  fixed: (items, c) => items.map(x => ({ q: x.q, c, a: x.a, w: x.w })),
  symbolRounds: rng =>
    Games.shuffle(Games.symbols, rng).map(s => {
      const others = Games.shuffle(
          Games.symbols.filter(o => o.name !== s.name),
          rng
        )
          .slice(0, 2)
          .map(o => o.name),
        c = Games.shuffle([s.name, ...others], rng);
      return {
        q: 'Which part is this symbol?',
        visual: `<svg viewBox="0 0 120 60" width="180" height="90" role="img" aria-label="A circuit symbol" fill="none" stroke="#f2f7ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${s.d}</svg>`,
        c,
        a: c.indexOf(s.name),
        w: 'This is the symbol for a ' + s.name.toLowerCase() + '.'
      };
    })
};
function playGame(p, h, cfg) {
  const { $, out } = h;
  let rounds, i, score, locked;
  p.innerHTML = `<h3>${cfg.title}</h3><p>${cfg.intro}</p><div id="gQ"></div><div id="gC" class="answers"></div><div class="row"><button id="gNext" hidden>Next</button></div><div class="readout" id="labResult" role="status"></div><p class="challenge"><b>Virtual only.</b> Never test what conducts or insulates with real electricity.</p>`;
  const show = () => {
    locked = false;
    const r = rounds[i];
    $('gQ').innerHTML =
      `<p><b>Round ${i + 1} of ${rounds.length}</b></p>${r.visual || ''}<p class="lead">${r.q}</p>`;
    $('gC').innerHTML = r.c.map((c, n) => `<button data-g="${n}">${c}</button>`).join('');
    $('gNext').hidden = true;
    out(`Score so far: ${score} of ${i}.`);
  };
  const start = () => {
    rounds = cfg.rounds(Math.random);
    i = 0;
    score = 0;
    show();
  };
  $('gC').onclick = e => {
    const b = e.target.closest('[data-g]');
    if (!b && e.target.id === 'gAgain') {
      start();
      return;
    }
    if (!b || locked) return;
    locked = true;
    const n = +b.dataset.g,
      r = rounds[i],
      ok = n === r.a;
    if (ok) score++;
    $('gC')
      .querySelectorAll('[data-g]')
      .forEach((x, k) => {
        x.disabled = true;
        if (k === r.a) x.textContent = '✓ ' + x.textContent;
        else if (k === n) x.textContent = '✗ ' + x.textContent;
      });
    out(`${ok ? 'Correct. ' : 'Not quite. '}${r.w} Score: ${score} of ${i + 1}.`);
    $('gNext').textContent = i === rounds.length - 1 ? 'See result' : 'Next';
    $('gNext').hidden = false;
    $('gNext').focus();
  };
  $('gNext').onclick = () => {
    i++;
    if (i >= rounds.length) {
      $('gQ').innerHTML = '';
      $('gC').innerHTML = '<button id="gAgain">Play again</button>';
      $('gNext').hidden = true;
      out(
        `Final score: ${score} of ${rounds.length}. ${score === rounds.length ? 'Perfect!' : 'Play again to improve your score.'}`
      );
    } else show();
  };
  start();
}
const GAME_LABS = [
  {
    id: 'game-conduct',
    title: 'Game: conductor or insulator',
    after: 'fault',
    render(p, h) {
      playGame(p, h, {
        title: 'Conductor or insulator?',
        intro:
          'Does current flow easily through the material, or does it resist current? Decide for each of the eight things.',
        rounds: rng => Games.shuffle(Games.fixed(Games.conduct, ['Conductor', 'Insulator']), rng)
      });
    }
  },
  {
    id: 'game-symbols',
    title: 'Game: name that symbol',
    after: 'game-conduct',
    render(p, h) {
      playGame(p, h, {
        title: 'Name that circuit symbol',
        intro: 'Engineers draw parts as simple symbols. Can you name all six?',
        rounds: rng => Games.symbolRounds(rng)
      });
    }
  },
  {
    id: 'game-safe',
    title: 'Game: safe or unsafe',
    after: 'game-symbols',
    render(p, h) {
      playGame(p, h, {
        title: 'Safe or unsafe?',
        intro: 'Decide whether each choice is safe or unsafe around electricity.',
        rounds: rng => Games.shuffle(Games.fixed(Games.safe, ['Safe', 'Unsafe']), rng)
      });
    }
  }
];
if (typeof EXTRA_LABS !== 'undefined') GAME_LABS.forEach(l => EXTRA_LABS.push(l));
(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !('speechSynthesis' in window))
    return;
  const intro = document.getElementById('readerIntro'),
    title = document.getElementById('readerTitle');
  if (!intro || !title || document.getElementById('speakBtn')) return;
  const b = document.createElement('button');
  b.id = 'speakBtn';
  b.type = 'button';
  b.textContent = 'Read aloud';
  b.setAttribute('aria-pressed', 'false');
  intro.insertAdjacentElement('afterend', b);
  const stop = () => {
    window.speechSynthesis.cancel();
    b.setAttribute('aria-pressed', 'false');
    b.textContent = 'Read aloud';
  };
  b.onclick = () => {
    if (b.getAttribute('aria-pressed') === 'true') {
      stop();
      return;
    }
    const ex = document.getElementById('example'),
      t = [title.textContent, intro.textContent, ex ? ex.textContent : ''].join('. '),
      u = new window.SpeechSynthesisUtterance(t);
    u.rate = 0.95;
    u.onend = u.onerror = stop;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    b.setAttribute('aria-pressed', 'true');
    b.textContent = 'Stop reading';
  };
  new MutationObserver(stop).observe(title, { childList: true, characterData: true, subtree: true });
})();
if (typeof module !== 'undefined') module.exports = { Games, GAME_LABS };
