// The arcade: six games. All the rules live in `Games` as plain functions so they can be
// tested without a browser (tests-games.cjs). The render functions below only draw and
// handle clicks. Games are never timed, never flash, and work with a keyboard.
const Games = {
  shuffle: (a, rng) => {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  },
  // Stars for a score out of a total: all right is 3, three quarters is 2, half is 1.
  stars: (score, total) => (score >= total ? 3 : score >= total * 0.75 ? 2 : score >= total * 0.5 ? 1 : 0),
  // Points for one right answer: 10, plus 5 for each answer already in the streak (up to +20).
  points: streak => 10 + Math.min(streak, 4) * 5,

  // a: 0 = conductor, 1 = insulator
  conduct: [
    { q: 'Copper wire', a: 0, w: 'Metals such as copper let electric current flow easily.' },
    { q: 'Aluminum foil', a: 0, w: 'Aluminum is a metal, so it conducts.' },
    { q: 'Iron nail', a: 0, w: 'Iron is a metal, so it conducts.' },
    { q: 'Steel spoon', a: 0, w: 'Steel is a metal, so it conducts.' },
    { q: 'Gold ring', a: 0, w: 'Gold is a metal and a very good conductor.' },
    { q: 'Brass key', a: 0, w: 'Brass is a mix of copper and zinc. Both are metals, so it conducts.' },
    { q: 'Silver coin', a: 0, w: 'Silver is the best conductor of all the common metals.' },
    {
      q: 'Salt water',
      a: 0,
      w: 'Water with salt dissolved in it conducts. That is one reason water and electricity are dangerous together.'
    },
    {
      q: 'Pencil lead (graphite)',
      a: 0,
      w: 'Graphite is a form of carbon that conducts, though not as well as metals.'
    },
    { q: 'Rubber band', a: 1, w: 'Rubber resists current, which is why it covers wires and cords.' },
    { q: 'Plastic spoon', a: 1, w: 'Plastic resists current, so it is an insulator.' },
    { q: 'Glass marble', a: 1, w: 'Glass resists current, so it is an insulator.' },
    { q: 'Rubber eraser', a: 1, w: 'Rubber resists current, so it is an insulator.' },
    {
      q: 'Dry wooden stick',
      a: 1,
      w: 'Dry wood resists current. Wet wood does not insulate well, so never rely on wood for safety.'
    },
    {
      q: 'Ceramic mug',
      a: 1,
      w: 'Ceramic resists current. Power lines hang from ceramic or glass insulators.'
    },
    {
      q: 'Dry cotton sock',
      a: 1,
      w: 'Dry cloth resists current. Damp cloth does not, so it is no protection.'
    },
    {
      q: 'Air',
      a: 1,
      w: 'Air normally resists current, which is why a gap in a switch stops it. Lightning shows that a high enough voltage can still jump through.'
    },
    { q: 'Sheet of paper', a: 1, w: 'Dry paper resists current, so it is an insulator.' }
  ],
  // a: 0 = safe, 1 = unsafe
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
    },
    {
      q: 'Plugging one power strip into another power strip',
      a: 1,
      w: 'Chaining power strips can overload the first strip and the wall outlet.'
    },
    {
      q: 'Drying your hands before touching a light switch or a plug',
      a: 0,
      w: 'Wet skin lets current pass far more easily. Dry hands are safer.'
    },
    {
      q: 'Climbing a tree that has power lines running through it',
      a: 1,
      w: 'Branches can touch the lines, and so can you. Choose a tree well away from any wires.'
    },
    {
      q: 'Putting safety covers on outlets where toddlers play',
      a: 0,
      w: 'Covers keep small fingers and objects out of outlets.'
    },
    {
      q: 'Using a phone that is plugged in to charge while you are in the bath',
      a: 1,
      w: 'Anything plugged into the wall is dangerous near bath water.'
    },
    {
      q: 'Going indoors when you hear thunder',
      a: 0,
      w: 'Lightning is electricity. Indoors, or in a hard-topped car, is the safe place to be.'
    },
    {
      q: 'Sitting on the big green electrical box in the yard',
      a: 1,
      w: 'Those boxes hold high-voltage equipment. Stay off them and keep away.'
    },
    {
      q: 'Waiting for an adult to unplug the toaster before clearing a jam',
      a: 0,
      w: 'Unplugged, with an adult doing it, is the safe way.'
    }
  ],
  // Draw n rounds with an even split between the two answers.
  balanced: (items, n, rng) => {
    const half = Math.floor(n / 2),
      a = Games.shuffle(
        items.filter(x => x.a === 0),
        rng
      ).slice(0, half),
      b = Games.shuffle(
        items.filter(x => x.a === 1),
        rng
      ).slice(0, n - half);
    return Games.shuffle(a.concat(b), rng);
  },

  symbols: [
    { name: 'Battery', d: '<path d="M10 30H52M52 10V50M66 20V40M66 30H110" />' },
    { name: 'Resistor', d: '<path d="M10 30H30L38 14L50 46L62 14L74 46L82 30H110" />' },
    {
      name: 'Switch',
      d: '<path d="M10 40H40M80 40H110M40 40L78 18" /><circle cx="40" cy="40" r="3"/><circle cx="80" cy="40" r="3"/>'
    },
    {
      name: 'Lamp',
      d: '<path d="M10 30H44M76 30H110M49 19L71 41M71 19L49 41" /><circle cx="60" cy="30" r="16"/>'
    },
    { name: 'Capacitor', d: '<path d="M10 30H52M52 12V48M68 12V48M68 30H110" />' },
    { name: 'Ground', d: '<path d="M60 6V28M38 28H82M46 37H74M54 46H66" />' },
    { name: 'Diode', d: '<path d="M10 30H46M74 30H110M46 14V46L74 30ZM74 14V46" />' },
    { name: 'Fuse', d: '<path d="M10 30H110" /><rect x="38" y="20" width="44" height="20" />' },
    {
      name: 'Motor',
      d: '<path d="M10 30H42M78 30H110M51 39V21L60 32L69 21V39" /><circle cx="60" cy="30" r="18"/>'
    },
    {
      name: 'AC source',
      d: '<path d="M10 30H42M78 30H110M49 30Q54.5 18 60 30T71 30" /><circle cx="60" cy="30" r="18"/>'
    }
  ],
  symbolSvg: s =>
    `<svg viewBox="0 0 120 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${s.d}</svg>`,
  // A shuffled deck of 2 × pairs cards: one symbol card and one name card for each symbol.
  deck: (rng, pairs = 6) =>
    Games.shuffle(
      Games.shuffle(Games.symbols, rng)
        .slice(0, pairs)
        .flatMap(s => [
          { key: s.name, kind: 'symbol', s },
          { key: s.name, kind: 'name', s }
        ]),
      rng
    ),
  isPair: (a, b) => a.key === b.key && a.kind !== b.kind,
  matchStars: (turns, pairs = 6) =>
    turns <= pairs + 2 ? 3 : turns <= pairs + 5 ? 2 : turns <= pairs + 9 ? 1 : 0,

  // ---- Ohm's law dash ----
  fmt: n => String(Math.round(n * 100) / 100),
  ohmAdult: rng => {
    const V = [6, 9, 12, 24, 48, 120],
      R = [2, 3, 4, 8, 16, 30],
      pick = a => a[Math.floor(rng() * a.length)];
    let v, r;
    do {
      v = pick(V);
      r = pick(R);
    } while (v === r || !Number.isInteger((v * 100) / r));
    const i = v / r,
      kind = Math.floor(rng() * 3),
      f = Games.fmt;
    const mk = (q, right, wrongA, wrongB, w) => {
      const c = Games.shuffle([right, wrongA, wrongB], rng);
      return { q, c, a: c.indexOf(right), w };
    };
    if (kind === 0)
      return mk(
        `${v} V across ${r} Ω. What is the current?`,
        f(i) + ' A',
        f(v * r) + ' A',
        f(r / v) + ' A',
        `I = V ÷ R = ${v} ÷ ${r} = ${f(i)} A.`
      );
    if (kind === 1)
      return mk(
        `${f(i)} A flows through ${r} Ω. What is the voltage across it?`,
        v + ' V',
        f(i / r) + ' V',
        f(i + r) + ' V',
        `V = I × R = ${f(i)} × ${r} = ${v} V.`
      );
    return mk(
      `${v} V drives ${f(i)} A through a resistor. What is its resistance?`,
      r + ' Ω',
      f(v * i) + ' Ω',
      f(v + i) + ' Ω',
      `R = V ÷ I = ${v} ÷ ${f(i)} = ${r} Ω.`
    );
  },
  ohmKids: rng => {
    const cases = [
      [
        'We add more batteries, so the push (voltage) goes up. The bulb is the same.',
        0,
        'More push through the same resistance means more current.'
      ],
      [
        'We take a battery away, so the push (voltage) goes down. The bulb is the same.',
        1,
        'Less push through the same resistance means less current.'
      ],
      [
        'The batteries stay the same. We add resistance to the path.',
        1,
        'Same push, more resistance: less current flows.'
      ],
      [
        'The batteries stay the same. We take some resistance out of the path.',
        0,
        'Same push, less resistance: more current flows.'
      ],
      [
        'Nothing changes: same batteries, same bulb.',
        2,
        'Same push and same resistance means the same current.'
      ],
      [
        'We swap a thin, long wire for a short, thick one. The batteries stay the same.',
        0,
        'A short, thick wire has less resistance, so more current flows.'
      ],
      ['We open the switch.', 1, 'An open switch breaks the loop, so the current drops to zero.'],
      [
        'We double the push and double the resistance too.',
        2,
        'Twice the push through twice the resistance gives the same current.'
      ]
    ];
    const [q, a, w] = cases[Math.floor(rng() * cases.length)];
    return {
      q: q + ' What happens to the current?',
      c: ['It goes up', 'It goes down', 'It stays the same'],
      a,
      w
    };
  },
  ohmRounds: (rng, kids, n = 8) => {
    const out = [],
      seen = new Set();
    let guard = 0;
    while (out.length < n && guard++ < 500) {
      const r = kids ? Games.ohmKids(rng) : Games.ohmAdult(rng);
      if (seen.has(r.q) || new Set(r.c).size !== 3) continue;
      seen.add(r.q);
      out.push(r);
    }
    return out;
  },

  // ---- Breaker budget ---- amps are stored in tenths so the sums are exact.
  appliances: [
    ['Hair dryer', 125],
    ['Microwave', 100],
    ['Toaster', 75],
    ['Space heater', 125],
    ['Vacuum cleaner', 90],
    ['Coffee maker', 80],
    ['Electric kettle', 125],
    ['Clothes iron', 100],
    ['Blender', 30],
    ['Refrigerator', 35],
    ['Game console', 15],
    ['Television', 10],
    ['Desk fan', 8],
    ['Laptop charger', 5],
    ['LED lamp', 1],
    ['Phone charger', 1]
  ],
  LIMIT: 150,
  // The largest total that does not go over the limit, from any choice of the given loads.
  bestLoad: (tenths, limit) => {
    const ok = new Array(limit + 1).fill(false);
    ok[0] = true;
    for (const a of tenths) for (let s = limit; s >= a; s--) if (ok[s - a]) ok[s] = true;
    for (let s = limit; s >= 0; s--) if (ok[s]) return s;
    return 0;
  },
  // 0 if the circuit trips, otherwise up to 100 for matching the best possible load.
  loadScore: (total, best, limit) => (total > limit || best === 0 ? 0 : Math.round((100 * total) / best)),
  breakerRound: rng => Games.shuffle(Games.appliances, rng).slice(0, 6),

  // ---- Rung reader ---- a rung is a row of groups (AND); a group is a stack of contacts (OR).
  // Each contact is [input name, normally closed?].
  rungs: [
    [[['A', 0]], [['B', 0]]],
    [
      [
        ['A', 0],
        ['B', 0]
      ]
    ],
    [[['A', 0]], [['B', 1]]],
    [
      [
        ['A', 0],
        ['B', 0]
      ],
      [['C', 1]]
    ],
    [
      [['A', 0]],
      [
        ['B', 0],
        ['C', 0]
      ]
    ],
    [[['A', 1]], [['B', 0]]]
  ],
  passes: (contact, inputs) => !!inputs[contact[0]] !== !!contact[1],
  rungOn: (rung, inputs) => rung.every(group => group.some(c => Games.passes(c, inputs))),
  rungWhy: (rung, inputs) => {
    const blocked = rung.findIndex(g => !g.some(c => Games.passes(c, inputs)));
    if (blocked < 0) return 'Every part of the rung has a closed contact, so there is a path to the coil.';
    const g = rung[blocked];
    return (
      (g.length > 1
        ? `Contacts ${g.map(c => c[0]).join(' and ')} are both open`
        : `Contact ${g[0][0]} is open`) +
      (g.some(c => c[1]) ? ' (a normally closed contact opens when its input is ON)' : '') +
      ', so the path to the coil is broken.'
    );
  },
  rungRound: rng => {
    const rung = Games.rungs[Math.floor(rng() * Games.rungs.length)],
      inputs = {};
    rung.flat().forEach(c => (inputs[c[0]] = rng() < 0.5));
    return { rung, inputs, on: Games.rungOn(rung, inputs), w: Games.rungWhy(rung, inputs) };
  },
  // Drawn without showing which contacts are closed: working that out is the game.
  rungSvg: (rung, inputs) => {
    const gw = 560 / rung.length,
      wire = 'stroke="#b0a79b" stroke-width="5" fill="none"';
    let g = '<path d="M40 30V230M760 30V230" stroke="#eae3d7" stroke-width="6"/>';
    rung.forEach((group, gi) => {
      const x0 = 40 + gi * gw,
        cx = x0 + gw / 2;
      group.forEach((c, k) => {
        const y = 90 + k * 90,
          on = !!inputs[c[0]];
        g +=
          k === 0
            ? `<path d="M${x0} 90H${cx - 45}M${cx + 45} 90H${x0 + gw}" ${wire}/>`
            : `<path d="M${x0 + 18} 90V${y}H${cx - 45}M${cx + 45} ${y}H${x0 + gw - 18}V90" ${wire}/>`;
        g += `<rect x="${cx - 45}" y="${y - 24}" width="90" height="48" rx="7" fill="#3c3835" stroke="#b0a79b" stroke-width="2.5"/><text x="${cx}" y="${y + 6}" text-anchor="middle" fill="#faf9f7" font-size="17" font-weight="700">${c[0]} ${c[1] ? '|/|' : '| |'}</text><text x="${cx}" y="${y - 32}" text-anchor="middle" fill="${on ? '#ffda75' : '#eae3d7'}" font-size="13">${c[1] ? 'NC' : 'NO'} · input ${c[0]} is ${on ? 'ON' : 'OFF'}</text>`;
      });
    });
    g += `<path d="M600 90H672M728 90H760" ${wire}/><circle cx="700" cy="90" r="28" fill="#3c3835" stroke="#ffda75" stroke-width="3"/><text x="700" y="97" text-anchor="middle" fill="#ffda75" font-size="22" font-weight="700">?</text><text x="700" y="140" text-anchor="middle" fill="#eae3d7" font-size="13">output coil</text>`;
    return g;
  }
};

// Shared frame: title, how to play, a heads-up display, the play area and the result line.
function gameFrame(p, cfg) {
  p.innerHTML = `<h3>${cfg.title}</h3><p>${cfg.intro}</p><div class="hud" id="gHud"></div><div id="gStage"></div><div class="readout" id="labResult" role="status"></div>${cfg.note ? `<p class="challenge">${cfg.note}</p>` : ''}`;
}
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function gameOver(h, id, stars, summary, again) {
  const { $, out } = h;
  $('gStage').innerHTML =
    `<p class="game-item"><span class="stars" aria-hidden="true">${starText(stars)}</span><br>${stars} of 3 stars</p><button id="gAgain" class="primary big">Play again</button>`;
  out(summary);
  if (h.award) h.award(id, stars);
  $('gAgain').onclick = again;
  $('gAgain').focus({ preventScroll: true });
}

// Answer-the-card games: conductor/insulator, safe/unsafe, Ohm's law, rung reader.
function playRounds(p, h, cfg) {
  const { $, out } = h;
  gameFrame(p, cfg);
  let rounds, i, right, streak, points, locked;
  const hud = () =>
    ($('gHud').innerHTML =
      `<span>Round ${Math.min(i + 1, rounds.length)} of ${rounds.length}</span><span>Points ${points}</span><span>Streak ${streak}</span>`);
  const show = () => {
    locked = false;
    const r = rounds[i];
    $('gStage').innerHTML =
      (r.visual || '') +
      `<p class="game-item">${r.q}</p><div class="${r.c.length === 2 ? 'bins' : 'answers'}" id="gC">${r.c.map((c, n) => `<button data-g="${n}">${c}</button>`).join('')}</div><div class="row" style="margin-top:12px"><button id="gNext" class="primary" hidden>Next</button></div>`;
    hud();
    out(cfg.prompt);
    $('gC').onclick = e => {
      const b = e.target.closest('[data-g]');
      if (!b || locked) return;
      locked = true;
      const n = +b.dataset.g,
        ok = n === r.a;
      if (ok) {
        points += Games.points(streak);
        right++;
        streak++;
      } else streak = 0;
      $('gC')
        .querySelectorAll('[data-g]')
        .forEach((x, k) => {
          x.disabled = true;
          if (k === r.a) {
            x.classList.add('is-right');
            x.textContent = '✓ ' + x.textContent;
          } else if (k === n) {
            x.classList.add('is-wrong');
            x.textContent = '✗ ' + x.textContent;
          } else x.classList.add('is-dim');
        });
      hud();
      out(`${ok ? 'Correct. ' : 'Not quite. '}${r.w}`);
      const nx = $('gNext');
      nx.textContent = i === rounds.length - 1 ? 'See result' : 'Next';
      nx.hidden = false;
      nx.focus({ preventScroll: true });
      nx.onclick = () => {
        i++;
        if (i < rounds.length) return show();
        const s = Games.stars(right, rounds.length);
        hud();
        gameOver(
          h,
          cfg.id,
          s,
          `You got ${right} of ${rounds.length} right and scored ${points} points. ${s === 3 ? 'Perfect!' : 'Play again to earn more stars.'}`,
          start
        );
      };
    };
  };
  const start = () => {
    rounds = cfg.rounds(Math.random);
    i = 0;
    right = 0;
    streak = 0;
    points = 0;
    show();
  };
  start();
}

function playMatch(p, h) {
  const { $, out } = h;
  gameFrame(p, {
    title: 'Symbol match',
    intro:
      'Engineers draw parts as simple symbols. Turn over two cards at a time and match each symbol to its name.'
  });
  let deck, open, found, turns;
  const face = (c, i) => {
    const up = open.includes(i) || found.has(i);
    if (!up) return `<button data-card="${i}" class="down" aria-label="Card ${i + 1}, face down">?</button>`;
    return `<button data-card="${i}" class="${found.has(i) ? 'matched' : ''}" aria-label="Card ${i + 1}: ${c.key} ${c.kind}"${found.has(i) ? ' disabled' : ''}>${c.kind === 'symbol' ? Games.symbolSvg(c.s) : c.key}</button>`;
  };
  const draw = keep => {
    $('gHud').innerHTML =
      `<span>Turns ${turns}</span><span>Pairs ${found.size / 2} of ${deck.length / 2}</span>`;
    $('gStage').innerHTML = `<div class="cards" id="gCards">${deck.map(face).join('')}</div>`;
    if (keep != null) {
      const b = $('gCards').querySelector(`[data-card="${keep}"]`);
      if (b && !b.disabled) b.focus({ preventScroll: true });
    }
    $('gCards').onclick = e => {
      const b = e.target.closest('[data-card]');
      if (!b) return;
      const i = +b.dataset.card;
      if (found.has(i)) return;
      if (open.length === 2) open = [];
      if (open.includes(i)) return;
      open.push(i);
      if (open.length === 2) {
        turns++;
        const [a, c] = open.map(k => deck[k]);
        if (Games.isPair(a, c)) {
          open.forEach(k => found.add(k));
          open = [];
          out(`A pair! That is the symbol for a ${a.key.toLowerCase()}.`);
          if (found.size === deck.length) {
            const s = Games.matchStars(turns, deck.length / 2);
            $('gHud').innerHTML = `<span>Turns ${turns}</span><span>All pairs found</span>`;
            return gameOver(
              h,
              'game-symbols',
              s,
              `All six pairs found in ${turns} turns. Fewer turns earns more stars.`,
              start
            );
          }
        } else out('Not a pair. Remember where they are, then turn over another card.');
      } else out('Now turn over a second card.');
      draw(i);
    };
  };
  const start = () => {
    deck = Games.deck(Math.random);
    open = [];
    found = new Set();
    turns = 0;
    draw();
    out('Turn over any card to begin.');
  };
  start();
}

function playBreaker(p, h) {
  const { $, out } = h,
    A = t => (t / 10).toFixed(1);
  gameFrame(p, {
    title: 'Breaker budget',
    intro:
      'This kitchen circuit has a 15 A breaker. Switch on as much as you can without tripping it. Three kitchens to fill.',
    note: '<b>Example numbers.</b> Real appliances vary, and real circuits have more rules than this game. If a breaker at home keeps tripping, an adult should unplug things and call an electrician.'
  });
  const ROUNDS = 3;
  let round, total, list, on;
  const draw = () => {
    const sum = list.reduce((s, x, i) => s + (on[i] ? x[1] : 0), 0);
    $('gHud').innerHTML =
      `<span>Kitchen ${round + 1} of ${ROUNDS}</span><span>Points ${total}</span><span>Load ${A(sum)} of 15.0 A</span>`;
    $('gFill').style.width = Math.min(100, (sum / Games.LIMIT) * 100) + '%';
    $('gFill').className = sum > Games.LIMIT ? 'over' : '';
    $('gBar').setAttribute('aria-valuenow', A(sum));
    return sum;
  };
  const show = () => {
    list = Games.breakerRound(Math.random);
    on = list.map(() => false);
    $('gStage').innerHTML =
      `<div class="loadbar" id="gBar" role="meter" aria-label="Circuit load in amperes" aria-valuemin="0" aria-valuemax="15" aria-valuenow="0"><span id="gFill"></span></div><div class="picks" id="gPicks">${list.map((x, i) => `<button data-pick="${i}" aria-pressed="false">${x[0]} <small>${A(x[1])} A</small></button>`).join('')}</div><div class="row"><button id="gLock" class="primary">Lock it in</button><button id="gNext" hidden>Next kitchen</button></div>`;
    draw();
    out('Switch appliances on and off. Stay at or under 15 A.');
    $('gPicks').onclick = e => {
      const b = e.target.closest('[data-pick]');
      if (!b || b.disabled) return;
      const i = +b.dataset.pick;
      on[i] = !on[i];
      b.setAttribute('aria-pressed', on[i]);
      const s = draw();
      out(
        s > Games.LIMIT
          ? `${A(s)} A is over the limit. The breaker would trip.`
          : `${A(s)} A so far. Room left: ${A(Games.LIMIT - s)} A.`
      );
    };
    $('gLock').onclick = () => {
      const s = draw(),
        best = Games.bestLoad(
          list.map(x => x[1]),
          Games.LIMIT
        ),
        pts = Games.loadScore(s, best, Games.LIMIT);
      total += pts;
      $('gPicks')
        .querySelectorAll('button')
        .forEach(b => (b.disabled = true));
      $('gLock').disabled = true;
      draw();
      out(
        (s > Games.LIMIT
          ? `Click! ${A(s)} A is more than 15 A, so the breaker trips and everything goes off. 0 points.`
          : `${A(s)} A, and the breaker holds. ${pts} points.`) +
          ` The best possible load here was ${A(best)} A.`
      );
      const nx = $('gNext');
      nx.hidden = false;
      nx.textContent = round === ROUNDS - 1 ? 'See result' : 'Next kitchen';
      nx.focus({ preventScroll: true });
      nx.onclick = () => {
        round++;
        if (round < ROUNDS) return show();
        const s3 = Games.stars(total, ROUNDS * 100 * 0.97);
        $('gHud').innerHTML = `<span>Points ${total} of ${ROUNDS * 100}</span>`;
        gameOver(
          h,
          'game-breaker',
          s3,
          `You scored ${total} of ${ROUNDS * 100}. Getting close to 15 A without going over earns the most.`,
          start
        );
      };
    };
  };
  const start = () => {
    round = 0;
    total = 0;
    show();
  };
  start();
}

const kidsSide = () => typeof document !== 'undefined' && document.body.dataset.audience === 'kids';
const GAME_LABS = [
  {
    id: 'game-conduct',
    title: 'Game: conductor or insulator',
    short: 'Conductor or insulator?',
    blurb: 'Sort ten everyday things. Does current flow through them easily, or not?',
    after: 'fault',
    render: (p, h) =>
      playRounds(p, h, {
        id: 'game-conduct',
        title: 'Conductor or insulator?',
        intro: 'Ten things, one at a time. Decide whether current flows through each one easily.',
        prompt: 'Conductor or insulator?',
        note: '<b>Virtual only.</b> Never test what conducts or insulates with real electricity.',
        rounds: rng =>
          Games.balanced(Games.conduct, 10, rng).map(x => ({ ...x, c: ['Conductor', 'Insulator'] }))
      })
  },
  {
    id: 'game-symbols',
    title: 'Game: symbol match',
    short: 'Symbol match',
    blurb: 'A memory game. Pair each circuit symbol with its name in as few turns as you can.',
    after: 'game-conduct',
    render: playMatch
  },
  {
    id: 'game-safe',
    title: 'Game: safe or unsafe',
    short: 'Safe or unsafe?',
    blurb: 'Eight things people do around electricity. Spot the ones that could hurt someone.',
    after: 'game-symbols',
    render: (p, h) =>
      playRounds(p, h, {
        id: 'game-safe',
        title: 'Safe or unsafe?',
        intro: 'Eight things people do around electricity. Decide whether each one is safe.',
        prompt: 'Safe or unsafe?',
        rounds: rng => Games.balanced(Games.safe, 8, rng).map(x => ({ ...x, c: ['Safe', 'Unsafe'] }))
      })
  },
  {
    id: 'game-ohm',
    title: "Game: Ohm's law dash",
    short: "Ohm's law dash",
    blurb: 'Eight quick questions on voltage, current and resistance. Build a streak.',
    after: 'game-safe',
    render: (p, h) =>
      playRounds(p, h, {
        id: 'game-ohm',
        title: "Ohm's law dash",
        intro: kidsSide()
          ? 'We change one thing in a simple circuit. Does the current go up, go down, or stay the same?'
          : 'Eight questions using V = I × R. Work each one out before you look at the answers.',
        prompt: kidsSide() ? 'What happens to the current?' : 'Use V = I × R.',
        rounds: rng => Games.ohmRounds(rng, kidsSide(), 8)
      })
  },
  {
    id: 'game-breaker',
    title: 'Game: breaker budget',
    short: 'Breaker budget',
    blurb: 'Run as many appliances as you can on a 15 A circuit without tripping the breaker.',
    after: 'game-ohm',
    render: playBreaker
  },
  {
    id: 'game-logic',
    title: 'Game: rung reader',
    short: 'Rung reader',
    blurb: 'Read a ladder rung and its inputs. Will the output turn ON or stay OFF?',
    after: 'game-breaker',
    render: (p, h) =>
      playRounds(p, h, {
        id: 'game-logic',
        title: 'Rung reader',
        intro:
          'Each rung has contacts and a coil. NO contacts close when their input is ON. NC contacts close when their input is OFF. Is there a path to the coil?',
        prompt: 'Will the output be ON or OFF?',
        note: '<b>Learning example only.</b> Real machine safety never depends on ordinary PLC logic alone.',
        rounds: rng =>
          Array.from({ length: 8 }, () => {
            const r = Games.rungRound(rng);
            return {
              q: 'Is the output ON or OFF?',
              visual: `<svg class="visual" viewBox="0 0 800 250" role="img" aria-label="A ladder rung with ${r.rung.flat().length} contacts and an output coil" style="margin-bottom:12px">${Games.rungSvg(r.rung, r.inputs)}</svg>`,
              c: ['ON', 'OFF'],
              a: r.on ? 0 : 1,
              w: r.w
            };
          })
      })
  }
];
if (typeof EXTRA_LABS !== 'undefined') GAME_LABS.forEach(l => EXTRA_LABS.push(l));
if (typeof module !== 'undefined') module.exports = { Games, GAME_LABS };
