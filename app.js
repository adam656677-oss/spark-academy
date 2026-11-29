const Physics = {
  current: (v, r) => v / r,
  equivalent: (a, b, m) => (m === 'series' ? a + b : 1 / (1 / a + 1 / b)),
  phases: d => [0, 120, 240].map(k => Math.sin(((d - k) * Math.PI) / 180)),
  split: a => {
    const l1 = Math.sin((a * Math.PI) / 180);
    return { l1, l2: -l1, l12: 2 * l1 };
  },
  led: (s, r, f) => (f ? Math.max(0, (s - 2) / r) : 0),
  capacitor: (v, r, c, t) => v * (1 - Math.exp(-t / (r * c))),
  run: (a, b) => a && b,
  scan: (s, req, box) => {
    const n = { ...s };
    if (s.stage === 0) {
      n.request = req;
      n.box = box;
      n.stage = 1;
    } else if (s.stage === 1) {
      n.result = s.request && s.box;
      n.stage = 2;
    } else {
      n.output = s.result;
      n.stage = 0;
    }
    return n;
  }
};
const Quiz = {
  shuffle: (arr, rng) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  build: (pool, n, rng) =>
    Quiz.shuffle(pool, rng)
      .slice(0, n)
      .map(q => {
        const idx = Quiz.shuffle(
          q.c.map((_, i) => i),
          rng
        );
        return { q: q.q, c: idx.map(i => q.c[i]), a: idx.indexOf(q.a), w: q.w };
      }),
  need: n => Math.ceil((n * 2) / 3)
};
Physics.Quiz = Quiz;
// Progress files: what Download writes and Load accepts. clean() keeps only known lesson ids
// and whole-number scores from 0 to 3, so a damaged or edited file cannot break the page.
const Progress = {
  make: (passed, scores, now) => ({ app: 'spark-academy', version: 1, exported: now, passed, scores }),
  clean: (data, ids) => {
    if (!data || data.app !== 'spark-academy' || typeof data.passed !== 'object' || !data.passed)
      throw new Error('This is not a Spark Academy progress file.');
    const out = { passed: { kids: [], adults: [] }, scores: { kids: {}, adults: {} } };
    for (const a of ['kids', 'adults']) {
      if (Array.isArray(data.passed[a]))
        out.passed[a] = [...new Set(data.passed[a].filter(id => ids.includes(id)))];
      const s = data.scores && data.scores[a];
      if (s && typeof s === 'object')
        for (const id in s)
          if (ids.includes(id) && Number.isInteger(s[id]) && s[id] >= 0 && s[id] <= 3)
            out.scores[a][id] = s[id];
    }
    return out;
  }
};
Physics.Progress = Progress;
if (typeof module !== 'undefined') module.exports = Physics;
if (typeof document !== 'undefined') {
  applyContent(LESSONS);
  const $ = id => document.getElementById(id);
  const esc = s =>
    String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const XL = typeof EXTRA_LABS !== 'undefined' ? EXTRA_LABS : [];
  const LABS = buildLabList(XL);
  const EX = typeof LESSON_EXTRAS !== 'undefined' ? LESSON_EXTRAS : {};
  const GUIDES = typeof LAB_GUIDES !== 'undefined' ? LAB_GUIDES : {};
  const UNITS = typeof UNIT_INFO !== 'undefined' ? UNIT_INFO : {};
  const PICS = typeof DIAGRAMS !== 'undefined' ? DIAGRAMS : {};
  const GAMES = typeof GAME_LABS !== 'undefined' ? GAME_LABS : [];
  // Games have a short name for menus ("Symbol match"); other labs use their title.
  const labTitle = id =>
    (GAMES.find(g => g.id === id) || {}).short || (LABS.find(l => l[0] === id) || [id, id])[1];
  // Menu order: the groups in ui-polish.js, then anything not grouped yet.
  const grouped = (typeof LAB_GROUPS !== 'undefined' ? LAB_GROUPS : []).map(([t, ids]) => [
    t,
    ids.filter(id => LABS.some(l => l[0] === id))
  ]);
  const rest = LABS.map(l => l[0]).filter(id => !grouped.some(g => g[1].includes(id)));
  if (rest.length) grouped.push(['More', rest]);
  const labOrder = grouped.flatMap(g => g[1]);
  const labGroupOf = id => (grouped.find(g => g[1].includes(id)) || [''])[0];
  const ICON = {
    shield: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z',
    wave: 'M2 12c3-9 6-9 10 0s7 9 10 0',
    loop: 'M4 7h16v10H4zM9 7V4M15 7V4M9 12h6',
    chip: 'M7 7h10v10H7zM10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3',
    tri: 'M12 4l8 15H4z',
    gear: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    search: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM15.5 15.5L21 21',
    bolt: 'M13 2L5 13h6l-1 9 8-11h-6z',
    play: 'M7 5l12 7-12 7z'
  };
  const GROUP_ICON = {
    'Circuits and electronics': 'loop',
    'AC power and motors': 'wave',
    'Electrical safety': 'shield',
    'Controls and PLCs': 'gear',
    Games: 'play'
  };
  const ico = n =>
    `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n] || ICON.bolt}"/></svg>`;
  const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  // The side (Kids or Adults) is chosen on the start screen and remembered in this browser.
  // 'none' means no side is chosen yet, so only the start screen shows.
  const SIDE_KEY = 'spark-academy-side',
    PLAY_KEY = 'spark-academy-play-v1';
  let savedSide = 'none';
  try {
    const v = localStorage.getItem(SIDE_KEY);
    if (v === 'kids' || v === 'adults') savedSide = v;
  } catch (e) {}
  let audience = savedSide,
    lesson = 0,
    step = 0,
    quiz = null,
    storageOK = true,
    passed = { kids: [], adults: [] },
    scores = { kids: {}, adults: {} },
    // Labs opened and game stars earned, per side. Kept apart from lesson progress.
    play = { kids: { labs: [], stars: {} }, adults: { labs: [], stars: {} } };
  try {
    const s = JSON.parse(localStorage.getItem('spark-academy-v1'));
    for (const a of ['kids', 'adults'])
      if (Array.isArray(s && s[a]))
        passed[a] = [...new Set(s[a].filter(id => LESSONS.some(l => l.id === id)))];
  } catch (e) {
    storageOK = false;
  }
  try {
    const s = JSON.parse(localStorage.getItem('spark-academy-scores-v1'));
    for (const a of ['kids', 'adults'])
      if (s && s[a] && typeof s[a] === 'object')
        for (const id in s[a]) {
          const v = s[a][id];
          if (LESSONS.some(l => l.id === id) && Number.isInteger(v) && v >= 0 && v <= 3) scores[a][id] = v;
        }
  } catch (e) {
    storageOK = false;
  }
  try {
    const s = JSON.parse(localStorage.getItem(PLAY_KEY));
    for (const a of ['kids', 'adults']) {
      const x = s && s[a];
      if (!x) continue;
      if (Array.isArray(x.labs)) play[a].labs = [...new Set(x.labs.filter(id => labOrder.includes(id)))];
      if (x.stars && typeof x.stars === 'object')
        for (const id in x.stars)
          if (labOrder.includes(id) && [0, 1, 2, 3].includes(x.stars[id])) play[a].stars[id] = x.stars[id];
    }
  } catch (e) {}
  function save() {
    try {
      localStorage.setItem('spark-academy-v1', JSON.stringify(passed));
      localStorage.setItem('spark-academy-scores-v1', JSON.stringify(scores));
      localStorage.setItem(PLAY_KEY, JSON.stringify(play));
    } catch (e) {
      storageOK = false;
    }
    $('storageStatus').textContent = storageOK
      ? 'Progress is saved only in this browser.'
      : 'Browser storage is unavailable; progress may not persist.';
  }

  // ---- Home and the lesson list ----
  const firstSentence = s => s.split('. ')[0].replace(/\.$/, '') + '.';
  const ideaOf = l =>
    EX[l.id] && EX[l.id].idea
      ? EX[l.id].idea[audience]
      : firstSentence(l[audience === 'kids' ? 'kids' : 'adult']);
  function home() {
    const n = passed[audience].length,
      i = LESSONS.findIndex(l => !passed[audience].includes(l.id));
    $('progress').max = LESSONS.length;
    $('progress').value = n;
    $('progressText').textContent = n + ' of ' + LESSONS.length + ' lessons passed';
    $('nextUp').textContent =
      i < 0 ? 'Every lesson passed. Pick any lesson to review.' : `Lesson ${i + 1}: ${LESSONS[i].title}`;
    $('continue').textContent = i < 0 ? 'Review lessons →' : n ? 'Continue learning →' : 'Start learning →';
    $('statLessons').textContent = n;
    $('statLabs').textContent = play[audience].labs.length;
    $('statStars').textContent = Object.values(play[audience].stars).reduce((a, b) => a + b, 0);
  }
  function cards() {
    const q = $('search').value.toLowerCase().trim(),
      t = $('topic').value;
    const match = l =>
      (t === 'all' || l.group === t) &&
      [l.title, l.group, l.kids, l.adult].join(' ').toLowerCase().includes(q);
    let html = '',
      shown = 0;
    for (const g of [...new Set(LESSONS.map(l => l.group))]) {
      const all = LESSONS.filter(l => l.group === g),
        list = all.filter(match);
      if (!list.length) continue;
      shown += list.length;
      const done = all.filter(l => passed[audience].includes(l.id)).length,
        info = UNITS[g] || ['bolt', ''];
      html +=
        `<div class="unit"><div class="unit-head"><span class="unit-ico">${ico(info[0])}</span><div><h3>${esc(g)}</h3><p>${esc(info[1])}</p></div><span class="unit-count">${done} / ${all.length} passed</span></div><div class="grid">` +
        list
          .map(l => {
            const i = LESSONS.indexOf(l),
              d = passed[audience].includes(l.id),
              b = scores[audience][l.id];
            return `<article class="card lesson-card ${d ? 'done' : ''}"><div class="lesson-top"><span class="num">${i + 1}</span><span>${l.lab ? 'Lesson + lab' : 'Lesson'}</span>${d ? `<span class="badge">✓ Passed${b != null ? ' · ' + b + '/3' : ''}</span>` : ''}</div><h4>${esc(l.title)}</h4><p>${esc(ideaOf(l))}</p><button data-lesson="${i}" aria-label="${d ? 'Review' : 'Start'} lesson ${i + 1}: ${esc(l.title)}">${d ? 'Review' : 'Start'} lesson →</button></article>`;
          })
          .join('') +
        '</div></div>';
    }
    $('lessonGrid').innerHTML = html;
    $('noResults').hidden = shown > 0;
    home();
  }
  function arcade() {
    $('arcadeGrid').innerHTML = GAMES.map(g => {
      const s = play[audience].stars[g.id] || 0;
      return `<article class="card game-card"><div class="stars"><span aria-hidden="true">${starText(s)}</span><span class="visually-hidden">${s} of 3 stars</span></div><h3>${esc(g.short)}</h3><p>${esc(g.blurb)}</p><button class="primary" data-play="${g.id}" aria-label="Play ${esc(g.short)}">Play ▶</button></article>`;
    }).join('');
  }
  // Word bank: every key word from every lesson, A to Z.
  const WORDS = [];
  LESSONS.forEach((l, i) =>
    ((EX[l.id] || {}).terms || []).forEach(([w, d]) => {
      if (!WORDS.some(x => x.w.toLowerCase() === w.toLowerCase())) WORDS.push({ w, d, i });
    })
  );
  WORDS.sort((a, b) => a.w.localeCompare(b.w));
  function words() {
    const q = $('wordSearch').value.toLowerCase().trim(),
      list = WORDS.filter(x => (x.w + ' ' + x.d).toLowerCase().includes(q));
    $('wordList').innerHTML = list
      .map(
        x =>
          `<div><dt>${esc(x.w)}</dt><dd>${esc(x.d)} <button data-goto="${x.i}">Lesson ${x.i + 1}: ${esc(LESSONS[x.i].title)}</button></dd></div>`
      )
      .join('');
    $('noWords').hidden = list.length > 0;
  }
  function triedMarks() {
    if (audience === 'none') return;
    document.querySelectorAll('[data-lab]').forEach(b => {
      b.querySelector('.tried').hidden = !play[audience].labs.includes(b.dataset.lab);
    });
  }
  function view() {
    document.body.dataset.audience = audience;
    if (audience === 'none') return;
    $('sideBadge').textContent = audience === 'kids' ? 'Kids side' : 'Adults side';
    $('audienceLabel').textContent = audience === 'kids' ? 'Kids discovery zone' : 'Adult learning studio';
    $('headline').textContent =
      audience === 'kids' ? 'Big discoveries. Bright ideas.' : 'Understand electricity from the inside out.';
    $('intro').textContent =
      audience === 'kids'
        ? 'Learn how electricity works. Explore circuits, compare electrical waves, and tell a virtual machine what to do.'
        : 'Build a connected understanding of single-phase power, electronics, three-phase systems, motors, and PLC logic.';
    cards();
    arcade();
    words();
    triedMarks();
    if (!$('reader').hidden) open(lesson, false);
    if (currentLab) lab(currentLab);
  }

  // ---- Lesson reader ----
  // The lesson as the current audience sees it: Kids get their own steps, example and questions.
  const forAudience = l =>
    audience === 'kids'
      ? {
          steps: l.kidSteps || l.steps,
          example: l.kidExample || l.example,
          pool: l.kidPool && l.kidPool.length >= 3 ? l.kidPool : l.pool
        }
      : { steps: l.steps, example: l.example, pool: l.pool };
  function showStep() {
    const steps = forAudience(LESSONS[lesson]).steps;
    $('stepDone').innerHTML = steps
      .slice(0, step)
      .map((s, i) => `<li data-n="${i + 1}">${esc(s)}</li>`)
      .join('');
    $('stepNumber').textContent = 'Step ' + (step + 1) + ' of ' + steps.length;
    $('stepText').textContent = steps[step];
    $('prevStep').disabled = step === 0;
    $('nextStep').disabled = step === steps.length - 1;
  }
  function pips() {
    $('quizPips').innerHTML = quiz
      ? quiz.items
          .map((_, i) => `<span class="${quiz.marks[i] || (i === quiz.i ? 'now' : '')}"></span>`)
          .join('')
      : '';
  }
  function quizIntro() {
    const l = LESSONS[lesson],
      b = scores[audience][l.id];
    quiz = null;
    pips();
    $('question').textContent =
      'Ready to check your understanding? You will answer 3 questions and need 2 correct to pass.' +
      (b != null ? ' Your best score: ' + b + '/3.' : '');
    $('answers').innerHTML = '<button data-start="1" class="primary big">Start quiz</button>';
    $('feedback').textContent = '';
  }
  function open(i, focus = true) {
    lesson = i;
    step = 0;
    const l = LESSONS[i],
      x = EX[l.id] || {};
    document.body.classList.add('reading');
    $('reader').hidden = false;
    $('readerTag').textContent = l.group + ' · Lesson ' + (i + 1) + ' of ' + LESSONS.length;
    $('readerTitle').textContent = l.title;
    $('readerIdea').textContent = ideaOf(l);
    $('readerDiagram').innerHTML = PICS[l.id] ? PICS[l.id]() : '';
    $('readerCaption').textContent = x.cap || '';
    $('readerDiagram').parentNode.hidden = !PICS[l.id];
    $('readerIntro').textContent = audience === 'kids' ? l.kids : l.adult;
    $('readerAnalogy').textContent = x.analogy || '';
    $('readerAnalogy').parentNode.hidden = !x.analogy;
    $('readerMyth').textContent = x.myth || '';
    $('readerTruth').textContent = x.truth || '';
    $('readerMyth').closest('section').hidden = !x.myth;
    $('readerTerms').innerHTML = (x.terms || [])
      .map(([w, d]) => `<div><dt>${esc(w)}</dt><dd>${esc(d)}</dd></div>`)
      .join('');
    $('r-words').hidden = !(x.terms || []).length;
    $('example').textContent = forAudience(l).example;
    $('tryLab').hidden = $('relatedLab').hidden = !l.lab;
    if (l.lab) {
      $('tryLabText').textContent =
        `The "${labTitle(l.lab)}" lab lets you test this idea. ` + ((GUIDES[l.lab] || [])[0] || '');
      $('relatedLab').textContent = 'Open the lab: ' + labTitle(l.lab);
    }
    $('lessonSource').href = l.source;
    $('lessonSource').textContent = 'Read the reference';
    $('nextLesson').textContent = i === LESSONS.length - 1 ? 'Back to journey' : 'Next lesson →';
    $('backToLesson').hidden = false;
    quizIntro();
    showStep();
    if (focus) {
      window.scrollTo(0, 0);
      $('readerTitle').focus({ preventScroll: true });
    }
  }
  function closeReader(focusCard = true) {
    if ($('reader').hidden) return;
    $('reader').hidden = true;
    document.body.classList.remove('reading');
    $('backToLesson').hidden = true;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    const b = document.querySelector(`[data-lesson="${lesson}"]`);
    if (focusCard && b) {
      b.scrollIntoView({ block: 'center' });
      b.focus({ preventScroll: true });
    }
  }
  function startQuiz() {
    const l = LESSONS[lesson],
      others = LESSONS.filter(x => x.id !== l.id && passed[audience].includes(x.id));
    let items = Quiz.build(forAudience(l).pool, others.length ? 2 : 3, Math.random);
    if (others.length) {
      const o = others[Math.floor(Math.random() * others.length)],
        r = Quiz.build(forAudience(o).pool, 1, Math.random)[0];
      r.from = o.title;
      items.push(r);
    }
    quiz = { items, i: 0, score: 0, done: false, marks: [] };
    showQ();
  }
  function showQ() {
    const it = quiz.items[quiz.i];
    quiz.done = false;
    pips();
    $('question').textContent =
      `Question ${quiz.i + 1} of ${quiz.items.length}${it.from ? ' (review from "' + it.from + '")' : ''}: ${it.q}`;
    $('answers').innerHTML = it.c.map((c, n) => `<button data-answer="${n}">${esc(c)}</button>`).join('');
    $('feedback').textContent = '';
  }
  function pick(n) {
    if (!quiz || quiz.done) return;
    const it = quiz.items[quiz.i],
      ok = n === it.a;
    quiz.done = true;
    quiz.marks[quiz.i] = ok ? 'ok' : 'no';
    if (ok) quiz.score++;
    pips();
    $('answers')
      .querySelectorAll('[data-answer]')
      .forEach((b, i) => {
        b.disabled = true;
        if (i === it.a) {
          b.textContent = '✓ ' + b.textContent;
          b.classList.add('is-right');
        } else if (i === n) {
          b.textContent = '✗ ' + b.textContent;
          b.classList.add('is-wrong');
        } else b.classList.add('is-dim');
      });
    $('feedback').textContent = (ok ? 'Correct. ' : 'Not quite. ') + it.w;
    if (window.SparkFX) SparkFX.answer(ok, $('answers').querySelectorAll('[data-answer]')[n], 10);
    const btn = document.createElement('button');
    btn.dataset.next = '1';
    btn.className = 'primary';
    btn.textContent = quiz.i === quiz.items.length - 1 ? 'See result' : 'Next question';
    $('answers').appendChild(btn);
    btn.focus({ preventScroll: true });
  }
  function finish() {
    const total = quiz.items.length,
      ok = quiz.score >= Quiz.need(total),
      l = LESSONS[lesson],
      prev = scores[audience][l.id],
      sc = quiz.score;
    if (prev == null || sc > prev) scores[audience][l.id] = sc;
    const firstPass = ok && !passed[audience].includes(l.id);
    if (firstPass) passed[audience].push(l.id);
    save();
    if (ok && window.SparkFX)
      SparkFX.win(
        firstPass ? 80 : 15,
        firstPass ? 'Lesson passed: ' + l.title : 'Practice round passed',
        $('question')
      );
    cards();
    pips();
    quiz = null;
    $('question').textContent =
      `You scored ${sc} of ${total}. ` +
      (ok
        ? 'Lesson passed!'
        : `You need ${Quiz.need(total)} to pass. Review the steps above, then try again with new questions.`);
    $('answers').innerHTML = '<button data-start="1">' + (ok ? 'Practice again' : 'Try again') + '</button>';
    $('feedback').textContent = ok
      ? l.lab
        ? 'Nice work. Try the lab next, or move on to the next lesson.'
        : 'Nice work. Move on to the next lesson when you are ready.'
      : '';
  }
  $('answers').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.start) startQuiz();
    else if (b.dataset.answer !== undefined) pick(+b.dataset.answer);
    else if (b.dataset.next) {
      if (quiz.i === quiz.items.length - 1) finish();
      else {
        quiz.i++;
        showQ();
      }
    }
  };

  // ---- Labs ----
  const sl = (id, t, min, max, v, s = 1) =>
    `<label for="${id}">${t}: <output id="${id}Value"></output><input id="${id}" type="range" min="${min}" max="${max}" value="${v}" step="${s}"></label>`;
  const out = t => {
    $('labResult').textContent = t;
  };
  // Games call this when a round ends. The best star count is kept per side.
  const award = (id, stars) => {
    if (audience === 'none' || !labOrder.includes(id)) return;
    const gained = stars - (play[audience].stars[id] || 0);
    if (stars > (play[audience].stars[id] || 0)) play[audience].stars[id] = stars;
    save();
    if (window.SparkFX && stars > 0)
      SparkFX.win(gained > 0 ? gained * 30 : 5, stars + (stars === 1 ? ' star!' : ' stars!'));
    arcade();
    home();
  };
  let currentLab = null,
    guideStep = 0;
  // In the Kids view, put a one-line tip at the top of the lab (kids-content.js).
  function kidTip(name) {
    const tip = audience === 'kids' && typeof KIDS_LAB_TIPS !== 'undefined' && KIDS_LAB_TIPS[name];
    if (!tip) return;
    const el = document.createElement('p');
    el.className = 'kid-tip';
    el.textContent = '⭐ ' + tip;
    $('labPanel').prepend(el);
  }
  function showGuide() {
    const g = GUIDES[currentLab] || [];
    $('labGuide').hidden = !g.length;
    if (!g.length) return;
    $('guideCount').textContent = `Guide · ${guideStep + 1} of ${g.length}`;
    $('guideText').textContent = g[guideStep];
    // The Kids guide sits on a pale enamel panel; force its dark ink directly so
    // later theme or lab styles cannot lower the text below WCAG AA contrast.
    $('guideText').style.color = audience === 'kids' ? '#17130e' : '';
    $('guidePrev').disabled = guideStep === 0;
    $('guideNext').disabled = guideStep === g.length - 1;
  }
  function lab(name, scroll, user) {
    if (name !== currentLab) guideStep = 0;
    currentLab = name;
    document
      .querySelectorAll('[data-lab]')
      .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lab === name)));
    const p = $('labPanel'),
      helpers = { $, sl, out, Physics, award },
      xl = XL.find(l => l.id === name),
      core = typeof CORE_LABS !== 'undefined' && CORE_LABS[name];
    if (xl) xl.render(p, helpers);
    else if (core) core(p, helpers);
    kidTip(name);
    $('labGroup').textContent = labGroupOf(name);
    $('labName').textContent = labTitle(name);
    const k = labOrder.indexOf(name);
    $('labPrev').disabled = k <= 0;
    $('labNext').disabled = k === labOrder.length - 1;
    showGuide();
    if (user && audience !== 'none' && !play[audience].labs.includes(name)) {
      play[audience].labs.push(name);
      save();
      home();
      if (window.SparkFX) SparkFX.award(15, 'New lab unlocked', $('labResult'));
    }
    triedMarks();
    if (scroll) $('labStage').scrollIntoView({ block: 'start' });
  }
  // Bring the lab into view when it is not already near the top of the window.
  function revealLab() {
    const top = $('labStage').getBoundingClientRect().top,
      limit = window.matchMedia('(max-width: 1000px)').matches ? 80 : window.innerHeight * 0.35;
    if (top > limit || top < -20) $('labStage').scrollIntoView({ block: 'start' });
  }

  // ---- Build the fixed parts of the page ----
  [...new Set(LESSONS.map(l => l.group))].forEach(g => {
    const o = document.createElement('option');
    o.value = g;
    o.textContent = g;
    $('topic').appendChild(o);
  });
  $('labNav').innerHTML = grouped
    .map(
      ([t, ids]) =>
        `<div class="labgroup" role="group" aria-label="${esc(t)}"><div class="eyebrow">${ico(GROUP_ICON[t])}${esc(t)}</div><div class="row">` +
        ids
          .map(
            id =>
              `<button data-lab="${id}" aria-pressed="false"><span>${esc(labTitle(id))}</span><span class="tried" hidden>✓<span class="visually-hidden"> tried</span></span></button>`
          )
          .join('') +
        '</div></div>'
    )
    .join('');

  const setSide = a => {
    audience = a;
    try {
      if (a === 'none') localStorage.removeItem(SIDE_KEY);
      else localStorage.setItem(SIDE_KEY, a);
    } catch (e) {}
    closeReader(false);
    endTour();
    view();
    window.scrollTo(0, 0);
    if (a === 'none') $('pickKids').focus();
    else $('headline').focus({ preventScroll: true });
  };
  $('pickKids').onclick = () => setSide('kids');
  $('pickAdults').onclick = () => setSide('adults');
  $('changeSide').onclick = () => setSide('none');
  $('search').oninput = $('topic').onchange = cards;
  $('wordSearch').oninput = words;
  $('lessonGrid').onclick = e => {
    const b = e.target.closest('[data-lesson]');
    if (b) open(+b.dataset.lesson);
  };
  $('wordList').onclick = e => {
    const b = e.target.closest('[data-goto]');
    if (b) open(+b.dataset.goto);
  };
  $('arcadeGrid').onclick = e => {
    const b = e.target.closest('[data-play]');
    if (b) lab(b.dataset.play, true, true);
  };
  $('prevStep').onclick = () => {
    if (step > 0) step--;
    showStep();
  };
  $('nextStep').onclick = () => {
    if (step < forAudience(LESSONS[lesson]).steps.length - 1) step++;
    showStep();
  };
  $('continue').onclick = () => {
    const i = LESSONS.findIndex(l => !passed[audience].includes(l.id));
    open(i < 0 ? 0 : i);
  };
  $('closeReader').onclick = () => closeReader();
  $('nextLesson').onclick = () => {
    if (lesson < LESSONS.length - 1) open(lesson + 1);
    else {
      closeReader(false);
      $('learn').scrollIntoView();
    }
  };
  $('relatedLab').onclick = () => {
    const l = LESSONS[lesson];
    if (l.lab) lab(l.lab, true, true);
  };
  $('backToLesson').onclick = () => {
    $('tryLab').scrollIntoView({ block: 'center' });
    $('relatedLab').focus({ preventScroll: true });
  };
  $('labNav').onclick = e => {
    const b = e.target.closest('[data-lab]');
    if (!b) return;
    lab(b.dataset.lab, false, true);
    revealLab();
  };
  const stepLab = d => {
    const id = labOrder[labOrder.indexOf(currentLab) + d];
    if (id) lab(id, false, true);
  };
  $('labPrev').onclick = () => stepLab(-1);
  $('labNext').onclick = () => stepLab(1);
  $('guidePrev').onclick = () => {
    if (guideStep > 0) guideStep--;
    showGuide();
  };
  $('guideNext').onclick = () => {
    if (guideStep < (GUIDES[currentLab] || []).length - 1) guideStep++;
    showGuide();
  };
  // Menu links to a section that is hidden while a lesson is open close the lesson first.
  document.querySelector('.top').addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && ['#home', '#learn', '#arcade'].includes(a.getAttribute('href'))) closeReader(false);
  });

  // ---- Read aloud ----
  if ('speechSynthesis' in window && window.SpeechSynthesisUtterance) {
    const b = $('speakBtn');
    b.hidden = false;
    const stop = () => {
      window.speechSynthesis.cancel();
      b.setAttribute('aria-pressed', 'false');
      b.textContent = 'Read aloud';
    };
    b.onclick = () => {
      if (b.getAttribute('aria-pressed') === 'true') return stop();
      const l = LESSONS[lesson],
        t = [
          $('readerTitle').textContent,
          $('readerIdea').textContent,
          $('readerIntro').textContent,
          $('readerAnalogy').textContent,
          ...forAudience(l).steps.map((s, i) => `Step ${i + 1}. ${s}`),
          'Example. ' + $('example').textContent
        ].join('. '),
        u = new window.SpeechSynthesisUtterance(t);
      u.rate = 0.95;
      u.onend = u.onerror = stop;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      b.setAttribute('aria-pressed', 'true');
      b.textContent = 'Stop reading';
    };
    new MutationObserver(stop).observe($('readerTitle'), {
      childList: true,
      characterData: true,
      subtree: true
    });
  }

  // ---- Guided tour ----
  const TOUR = [
    [
      'home',
      'Welcome to Spark Academy',
      'This is home base. The big button always takes you to your next lesson, and the card beside it shows how far you have come.'
    ],
    [
      'learn',
      'Lessons',
      'Lessons are grouped into units. Each one has a big idea, a picture, steps, an example and a short quiz. Two right answers out of three is a pass.'
    ],
    ['arcade', 'The arcade', 'Six quick games. You can earn up to three stars in each one.'],
    [
      'labs',
      'The discovery lab',
      'Pick a lab from the list. The guide at the top gives you three things to try. Nothing here is real, so experiment freely.'
    ],
    ['words', 'Word bank', 'Forgot what a word means? Every key word from every lesson is listed here.'],
    [
      'about',
      'Your progress',
      'Save your progress to a file, print a certificate, or reset and start again. That is the whole tour.'
    ]
  ];
  let tourAt = -1;
  const clearFocus = () =>
    document.querySelectorAll('.tour-focus').forEach(e => e.classList.remove('tour-focus'));
  function endTour() {
    tourAt = -1;
    clearFocus();
    $('tour').hidden = true;
  }
  function tour(n) {
    closeReader(false);
    tourAt = n;
    const [id, title, text] = TOUR[n];
    clearFocus();
    $(id).classList.add('tour-focus');
    $(id).scrollIntoView({ block: 'start' });
    $('tour').hidden = false;
    $('tourCount').textContent = `Tour · ${n + 1} of ${TOUR.length}`;
    $('tourTitle').textContent = title;
    $('tourText').textContent = text;
    $('tourBack').disabled = n === 0;
    $('tourNext').textContent = n === TOUR.length - 1 ? 'Finish' : 'Next';
    $('tourTitle').focus({ preventScroll: true });
  }
  $('tourStart').onclick = () => tour(0);
  $('tourBack').onclick = () => tourAt > 0 && tour(tourAt - 1);
  $('tourNext').onclick = () => {
    if (tourAt < TOUR.length - 1) return tour(tourAt + 1);
    endTour();
    window.scrollTo(0, 0);
    $('continue').focus({ preventScroll: true });
  };
  $('tourClose').onclick = () => {
    endTour();
    $('tourStart').focus();
  };

  $('resetProgress').onclick = () => {
    if (
      confirm('Reset ' + audience + ' lesson progress, quiz scores and game stars saved in this browser?')
    ) {
      passed[audience] = [];
      scores[audience] = {};
      play[audience] = { labs: [], stars: {} };
      save();
      cards();
      arcade();
      triedMarks();
      if (!$('reader').hidden) quizIntro();
    }
  };
  // ---- Download, load, and print progress ----
  const ids = LESSONS.map(l => l.id);
  const note = t => ($('progressNote').textContent = t);
  $('downloadProgress').onclick = () => {
    const data = Progress.make(passed, scores, new Date().toISOString());
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'spark-academy-progress.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    note('Progress file downloaded. Load it on another device or browser to continue there.');
  };
  $('loadProgress').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    f.text()
      .then(t => {
        const c = Progress.clean(JSON.parse(t), ids);
        if (!confirm('Replace the progress in this browser with the progress in this file?')) return;
        passed = c.passed;
        scores = c.scores;
        save();
        cards();
        if (!$('reader').hidden) quizIntro();
        note(`Loaded: ${c.passed.kids.length} Kids and ${c.passed.adults.length} Adults lessons passed.`);
      })
      .catch(err => note('Could not load that file. ' + (err.message || '')))
      .finally(() => (e.target.value = ''));
  };
  $('printCertificate').onclick = () => {
    const done = LESSONS.filter(l => passed[audience].includes(l.id)),
      all = done.length === LESSONS.length,
      name = $('certName').value.trim() || 'Spark Academy learner';
    $('certTitle').textContent = all ? 'Certificate of completion' : 'Progress report';
    $('certName2').textContent = name;
    $('certText').textContent =
      (all ? 'has passed every lesson in ' : `has passed ${done.length} of ${LESSONS.length} lessons in `) +
      `Spark Academy (${audience === 'kids' ? 'Kids' : 'Adults'} view).`;
    $('certList').innerHTML = done
      .map(l => `<li>${esc(l.title)} — best score ${scores[audience][l.id] ?? '–'}/3</li>`)
      .join('');
    $('certDate').textContent = new Date().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    document.body.classList.add('printing-certificate');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-certificate'), 500);
  };
  view();
  lab('circuit');
  save();
}
