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
  const XL = typeof EXTRA_LABS !== 'undefined' ? EXTRA_LABS : [];
  const LABS = buildLabList(XL);
  // The side (Kids or Adults) is chosen on the start screen and remembered in this browser.
  // 'none' means no side is chosen yet, so only the start screen shows.
  const SIDE_KEY = 'spark-academy-side';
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
    scores = { kids: {}, adults: {} };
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
  function save() {
    try {
      localStorage.setItem('spark-academy-v1', JSON.stringify(passed));
      localStorage.setItem('spark-academy-scores-v1', JSON.stringify(scores));
    } catch (e) {
      storageOK = false;
    }
    $('storageStatus').textContent = storageOK
      ? 'Progress is saved only in this browser.'
      : 'Browser storage is unavailable; progress may not persist.';
  }
  function cards() {
    const q = $('search').value.toLowerCase().trim(),
      t = $('topic').value;
    const list = LESSONS.filter(
      l =>
        (t === 'all' || l.group === t) &&
        [l.title, l.group, l.kids, l.adult].join(' ').toLowerCase().includes(q)
    );
    $('lessonGrid').innerHTML = list
      .map(l => {
        const i = LESSONS.indexOf(l),
          d = passed[audience].includes(l.id);
        return `<article class="card ${d ? 'done' : ''}"><div class="tag">LESSON ${i + 1} · ${l.group}${d ? ' · PASSED' : ''}</div><h3>${l.title}</h3><p>${(audience === 'kids' ? l.kids : l.adult).split('. ')[0]}.</p><button data-lesson="${i}">Learn how it works →</button></article>`;
      })
      .join('');
    $('noResults').hidden = list.length > 0;
    const n = passed[audience].length;
    $('progress').max = LESSONS.length;
    $('progress').value = n;
    $('progressText').textContent = n + ' of ' + LESSONS.length + ' lessons passed';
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
    if (!$('reader').hidden) open(lesson, false);
    if (currentLab) lab(currentLab);
  }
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
    $('stepNumber').textContent = 'Step ' + (step + 1) + ' of ' + steps.length;
    $('stepText').textContent = steps[step];
    $('prevStep').disabled = step === 0;
    $('nextStep').disabled = step === steps.length - 1;
  }
  function quizIntro() {
    const l = LESSONS[lesson],
      b = scores[audience][l.id];
    quiz = null;
    $('question').textContent =
      'Ready to check your understanding? You will answer 3 questions and need 2 correct to pass.' +
      (b != null ? ' Your best score: ' + b + '/3.' : '');
    $('answers').innerHTML = '<button data-start="1">Start quiz</button>';
    $('feedback').textContent = '';
  }
  function open(i, focus = true) {
    lesson = i;
    step = 0;
    const l = LESSONS[i];
    $('reader').hidden = false;
    $('readerTag').textContent = l.group + ' · Lesson ' + (i + 1);
    $('readerTitle').textContent = l.title;
    $('readerIntro').textContent = audience === 'kids' ? l.kids : l.adult;
    $('example').textContent = forAudience(l).example;
    $('relatedLab').hidden = !l.lab;
    $('lessonSource').href = l.source;
    $('lessonSource').textContent = 'Read the reference';
    $('nextLesson').textContent = i === LESSONS.length - 1 ? 'Back to journey' : 'Next lesson →';
    quizIntro();
    showStep();
    if (focus) {
      $('reader').scrollIntoView();
      $('readerTitle').focus({ preventScroll: true });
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
    quiz = { items, i: 0, score: 0, done: false };
    showQ();
  }
  function showQ() {
    const it = quiz.items[quiz.i];
    quiz.done = false;
    $('question').textContent =
      `Question ${quiz.i + 1} of ${quiz.items.length}${it.from ? ' (review from "' + it.from + '")' : ''}: ${it.q}`;
    $('answers').innerHTML = it.c.map((c, n) => `<button data-answer="${n}">${c}</button>`).join('');
    $('feedback').textContent = '';
  }
  function pick(n) {
    if (!quiz || quiz.done) return;
    const it = quiz.items[quiz.i],
      ok = n === it.a;
    quiz.done = true;
    if (ok) quiz.score++;
    $('answers')
      .querySelectorAll('[data-answer]')
      .forEach((b, i) => {
        b.disabled = true;
        if (i === it.a) b.textContent = '✓ ' + b.textContent;
        else if (i === n) b.textContent = '✗ ' + b.textContent;
      });
    $('feedback').textContent = (ok ? 'Correct. ' : 'Not quite. ') + it.w;
    const btn = document.createElement('button');
    btn.dataset.next = '1';
    btn.textContent = quiz.i === quiz.items.length - 1 ? 'See result' : 'Next question';
    $('answers').appendChild(btn);
    btn.focus();
  }
  function finish() {
    const total = quiz.items.length,
      ok = quiz.score >= Quiz.need(total),
      l = LESSONS[lesson],
      prev = scores[audience][l.id],
      sc = quiz.score;
    if (prev == null || sc > prev) scores[audience][l.id] = sc;
    if (ok && !passed[audience].includes(l.id)) passed[audience].push(l.id);
    save();
    cards();
    quiz = null;
    $('question').textContent =
      `You scored ${sc} of ${total}. ` +
      (ok
        ? 'Lesson passed!'
        : `You need ${Quiz.need(total)} to pass. Review the steps above, then try again with new questions.`);
    $('answers').innerHTML = '<button data-start="1">' + (ok ? 'Practice again' : 'Try again') + '</button>';
    $('feedback').textContent = '';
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
  const sl = (id, t, min, max, v, s = 1) =>
    `<label for="${id}">${t}: <output id="${id}Value"></output><input id="${id}" type="range" min="${min}" max="${max}" value="${v}" step="${s}"></label>`;
  const out = t => {
    $('labResult').textContent = t;
  };
  let currentLab = null;
  // In the Kids view, put a one-line tip at the top of the lab (kids-content.js).
  function kidTip(name) {
    const tip = audience === 'kids' && typeof KIDS_LAB_TIPS !== 'undefined' && KIDS_LAB_TIPS[name];
    if (!tip) return;
    const el = document.createElement('p');
    el.className = 'kid-tip';
    el.textContent = '⭐ ' + tip;
    $('labPanel').prepend(el);
  }
  function lab(name, scroll) {
    currentLab = name;
    document
      .querySelectorAll('[data-lab]')
      .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lab === name)));
    const p = $('labPanel');
    const xl = XL.find(l => l.id === name);
    if (xl) {
      xl.render(p, { $, sl, out, Physics });
      kidTip(name);
      if (scroll) $('labs').scrollIntoView();
      return;
    }
    const core = typeof CORE_LABS !== 'undefined' && CORE_LABS[name];
    if (core) core(p, { $, sl, out, Physics });
    kidTip(name);
    if (scroll) $('labs').scrollIntoView();
  }
  [...new Set(LESSONS.map(l => l.group))].forEach(g => {
    const o = document.createElement('option');
    o.value = g;
    o.textContent = g;
    $('topic').appendChild(o);
  });
  $('labNav').innerHTML = LABS.map(
    ([id, t]) => `<button data-lab="${id}" aria-pressed="false">${t}</button>`
  ).join('');
  const setSide = a => {
    audience = a;
    try {
      if (a === 'none') localStorage.removeItem(SIDE_KEY);
      else localStorage.setItem(SIDE_KEY, a);
    } catch (e) {}
    if (a !== 'none') $('reader').hidden = true;
    view();
    window.scrollTo(0, 0);
    if (a === 'none') $('pickKids').focus();
    else $('headline').focus({ preventScroll: true });
  };
  $('pickKids').onclick = () => setSide('kids');
  $('pickAdults').onclick = () => setSide('adults');
  $('changeSide').onclick = () => setSide('none');
  $('search').oninput = $('topic').onchange = cards;
  $('lessonGrid').onclick = e => {
    const b = e.target.closest('[data-lesson]');
    if (b) open(+b.dataset.lesson);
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
  $('closeReader').onclick = () => {
    $('reader').hidden = true;
    $('continue').focus();
  };
  $('nextLesson').onclick = () => {
    if (lesson < LESSONS.length - 1) open(lesson + 1);
    else {
      $('reader').hidden = true;
      $('learn').scrollIntoView();
    }
  };
  $('relatedLab').onclick = () => {
    const l = LESSONS[lesson];
    if (l.lab) lab(l.lab, true);
  };
  $('labNav').onclick = e => {
    const b = e.target.closest('[data-lab]');
    if (!b) return;
    lab(b.dataset.lab);
    const pr = $('labPanel').getBoundingClientRect();
    if (pr.top > window.innerHeight * 0.6) $('labPanel').scrollIntoView({ block: 'start' });
  };
  $('resetProgress').onclick = () => {
    if (confirm('Reset ' + audience + ' lesson progress and quiz scores saved in this browser?')) {
      passed[audience] = [];
      scores[audience] = {};
      save();
      cards();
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
      .map(l => `<li>${l.title} — best score ${scores[audience][l.id] ?? '–'}/3</li>`)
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
