/* PLC Academy page: the home screen and learning path, the lesson reader, the labs list, the tutorials
   list, the word bank, the quizzes and saved progress. Content is in plc-content.js, labs in plc-labs*.js. */
(() => {
  const { el, button } = PLCLabs;
  const main = document.getElementById('main');
  const KEY = 'spark-plc-v1';
  let side = 'kids';
  try {
    if (localStorage.getItem('spark-academy-side') === 'adults') side = 'adults';
  } catch (e) {}
  document.body.dataset.audience = side;
  document.getElementById('sideBadge').textContent = side === 'kids' ? 'Kids side' : 'Adults side';
  // Lesson mode: Easy shows the plain-language version, Advanced the full technical one. It starts from
  // the side (Kids → Easy, Adults → Advanced) and the learner can switch at any time.
  const MODE_KEY = 'spark-plc-mode';
  let easy = side === 'kids';
  try {
    const m = localStorage.getItem(MODE_KEY);
    if (m === 'easy' || m === 'advanced') easy = m === 'easy';
  } catch (e) {}
  document.body.dataset.mode = easy ? 'easy' : 'advanced';

  /* ---------- progress ---------- */
  let progress = { passed: {}, labs: {} };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.passed) progress = Object.assign({ labs: {} }, s);
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch (e) {}
  };
  const doneCount = () => PLC_MODULES.filter(m => progress.passed[m.id] !== undefined).length;

  /* ---------- helpers ---------- */
  let disposers = [];
  let token = 0;
  const cleanup = () => {
    disposers.splice(0).forEach(d => {
      try {
        d();
      } catch (e) {}
    });
  };
  const keep = (promiseOrFn, my) => {
    Promise.resolve(promiseOrFn)
      .then(d => {
        if (typeof d !== 'function') return;
        if (my !== token) d();
        else disposers.push(d);
      })
      .catch(err => console.warn(err));
  };
  const modById = id => PLC_MODULES.find(m => m.id === id);
  const shuffle = a => {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };
  const link = (t, u, d) =>
    el(
      'li',
      { class: 'res' },
      el(
        'a',
        { href: u, target: '_blank', rel: 'noopener noreferrer' },
        t,
        el('span', { class: 'sr', text: ' (opens in a new tab)' })
      ),
      d ? el('span', { class: 'rd', text: ' ' + d }) : ''
    );
  const labDef = id => PLCLabs.labs[id];

  const LAB_INFO = {
    rack: ['3D', 'Explode a PLC rack and follow a signal from pushbutton to lamp.'],
    scan: ['3D', 'Watch one scan in slow motion: read, solve, write.'],
    conveyor: ['3D', 'A conveyor and carton packer run by a ladder program with a counter and timer.'],
    tank: ['3D', 'Analog 4–20 mA level control, ON/OFF versus PID, with fault injection.'],
    starter: ['3D', 'Star-delta motor starting with a rotating magnetic field and contactor interlocks.'],
    traffic: ['3D', 'A four-step sequencer drives a 3D intersection.'],
    network: ['3D', 'Packets crossing a network for Modbus, EtherNet/IP, PROFINET, OPC UA and MQTT.'],
    ladder: [
      '2D',
      'The ladder workbench: 14 examples, editable text programs, live power flow and timing diagrams.'
    ],
    wiring: ['2D', 'Sinking and sourcing inputs, and matching output modules to loads.'],
    data: ['2D', 'Integer overflow, scaling a 4–20 mA signal, binary, hex and BCD.'],
    languages: ['2D', 'The same logic in ladder, function blocks, Structured Text and boolean form.'],
    safety: ['2D', 'One-channel versus two-channel emergency stop with a welded contact.'],
    troubleshoot: ['2D', 'Six faulty machines to diagnose from the live ladder view.'],
    well: [
      '3D',
      'A three-phase water well cutaway with an HMI: pressure switch control, drawdown, short cycling, dry-run and rotation faults.'
    ],
    'cabinet-build': [
      '3D',
      'Build a three-phase well pump panel: choose the parts, mount them, wire them from the schematic, then commission it.'
    ],
    'cabinet-fix': [
      '3D',
      'Eight faulty cabinets: trace the voltage with the multimeter, diagnose, repair and prove it.'
    ],
    station: [
      '3D',
      'A real well station panel with an autotransformer starter: tour it, watch the start sequence, and troubleshoot eleven call-outs.'
    ],
    softstart: [
      '3D',
      'A second real well panel with a soft starter, MAIN and BYPASS contactors: tour it, watch the ramp and soft stop, and troubleshoot eleven call-outs.'
    ],
    'ind-oneline': ['2D', 'Plant one-line diagram: hunt the symbols against the clock.'],
    'ind-motor': ['2D', 'Motor branch circuit calculator to NEC Article 430, plus a timed sizing challenge.'],
    'ind-wire': ['2D', 'Ampacity derating and a live conduit cross-section filling up.'],
    'ind-xfmr': ['2D', 'Transformer currents, fault current through %Z, and rotating delta-wye phasors.'],
    'ind-ground': [
      '2D',
      'Ground faults on solid, ungrounded and HRG systems; find the faulted feeder with a pulser.'
    ],
    'ind-coord': ['2D', 'Drag breaker settings on time-current curves until they coordinate.'],
    'ind-arc': ['2D', 'NFPA 70E table method, approach boundaries, and dress the worker against the clock.'],
    'ind-vfd': ['2D', 'Run a VFD: DC bus, PWM, V/Hz; then fix five drive call-outs.'],
    'ind-mcc': ['3D', 'A 3D motor control center lineup: find buckets and put the lockout steps in order.'],
    'ind-ats': ['2D', 'Standby generator and transfer switch: pull the utility and watch the timers.'],
    'ind-pq': ['2D', 'Build harmonics into a wave, watch the neutral current, and size PF capacitors.'],
    'ind-hazloc': ['2D', 'Classify hazardous locations and decode equipment markings, rapid fire.']
  };

  /* ---------- section renderer ---------- */
  const renderSection = s => {
    if (s.adult && easy) return null;
    if (s.kids && !easy) return null;
    const box = el('section', { class: 'lesson-sec' });
    if (s.h) box.append(el('h3', { text: s.h }));
    (s.p || []).forEach(t => box.append(el('p', { text: t })));
    if (s.list)
      box.append(
        el(
          'ul',
          { class: 'plain' },
          s.list.map(t => el('li', { text: t }))
        )
      );
    if (s.table) {
      const tb = el('table', { class: 'plc-table' });
      tb.append(
        el(
          'thead',
          {},
          el(
            'tr',
            {},
            s.table.head.map(h => el('th', { scope: 'col', text: h }))
          )
        )
      );
      tb.append(
        el(
          'tbody',
          {},
          s.table.rows.map(r =>
            el(
              'tr',
              {},
              r.map((c, i) => (i === 0 ? el('th', { scope: 'row', text: c }) : el('td', { text: c })))
            )
          )
        )
      );
      box.append(
        el(
          'div',
          { class: 'table-wrap', role: 'region', 'aria-label': (s.h || 'Table') + ' table', tabindex: '0' },
          tb
        )
      );
    }
    if (s.code)
      box.append(
        el(
          'figure',
          { class: 'code-fig' },
          el('figcaption', { text: s.code.title }),
          el('pre', { class: 'code-view', text: s.code.text })
        )
      );
    if (s.note) {
      const label = { tip: 'Tip', safety: 'Safety', myth: 'Myth buster' }[s.note.kind] || 'Note';
      box.append(
        el('aside', { class: 'callout c-' + s.note.kind }, el('b', { text: label + ': ' }), s.note.text)
      );
    }
    return box;
  };

  /* ---------- quiz ---------- */
  const renderQuiz = m => {
    // One question at a time: answer, get instant feedback (and XP for a streak), then move on.
    const box = el('section', { class: 'quiz-sec', 'aria-labelledby': 'quizh' });
    box.append(
      el('h2', { id: 'quizh', text: 'Challenge: check yourself' }),
      el('p', {
        class: 'small',
        text: 'Five questions, one at a time. Answer and you find out straight away. Get 4 or more to pass. Answers in a row build a combo.'
      })
    );
    const form = el('form', { class: 'quiz qz' });
    form.onsubmit = e => e.preventDefault();
    const pips = el('ol', { class: 'qz-pips', 'aria-label': 'Question progress' });
    const stage = el('div', { class: 'qz-stage' });
    const nav = el('div', { class: 'row qz-nav' });
    const result = el('div', { class: 'phasecard qz-result', 'aria-live': 'polite' });
    form.append(pips, stage, nav, result);
    let score = 0,
      at = 0,
      items = [];
    const build = () => {
      score = 0;
      at = 0;
      stage.innerHTML = '';
      pips.innerHTML = '';
      result.innerHTML = '';
      result.hidden = true;
      items = m.quiz.map((qq, qi) => {
        const order = shuffle(qq.c.map((t, i) => ({ t, ok: i === 0 })));
        const name = m.id + '-q' + qi;
        const fs = el('fieldset', { class: 'qz-card' }, el('legend', { text: qi + 1 + '. ' + qq.q }));
        const fb = el('p', { class: 'qfb', 'aria-live': 'polite' });
        order.forEach((o, oi) => {
          const id = name + '-' + oi;
          const input = el('input', { type: 'radio', name, id, value: o.ok ? '1' : '0' });
          input.onchange = () => grade(qi, input);
          fs.append(el('div', { class: 'opt' }, input, el('label', { for: id, text: o.t })));
        });
        fs.append(fb);
        fs.hidden = qi !== 0;
        stage.append(fs);
        pips.append(
          el(
            'li',
            { class: qi === 0 ? 'now' : '' },
            el('span', { class: 'sr', text: 'Question ' + (qi + 1) })
          )
        );
        return { fs, fb, qq, done: false };
      });
      nav.innerHTML = '';
    };
    const grade = (qi, input) => {
      const it = items[qi];
      if (it.done) return;
      it.done = true;
      const ok = input.value === '1';
      if (ok) score++;
      it.fs.classList.add(ok ? 'right' : 'wrong');
      input.closest('.opt').classList.add(ok ? 'picked-ok' : 'picked-bad');
      it.fs.querySelectorAll('input').forEach(x => {
        x.disabled = true;
        if (x.value === '1') x.closest('.opt').classList.add('the-answer');
      });
      it.fb.textContent = (ok ? 'Correct! ' : 'Not quite. ') + it.qq.w;
      it.fb.className = 'qfb ' + (ok ? 'ok' : 'bad');
      pips.children[qi].className = ok ? 'ok' : 'bad';
      if (window.SparkFX) SparkFX.answer(ok, input.closest('.opt'), 10);
      nav.innerHTML = '';
      const last = qi === items.length - 1;
      const next = button(last ? 'See my score' : 'Next question', () => (last ? finish() : show(qi + 1)), {
        class: 'primary big'
      });
      nav.append(next);
      next.focus({ preventScroll: true });
    };
    const show = qi => {
      at = qi;
      items.forEach((it, i) => (it.fs.hidden = i !== qi));
      [...pips.children].forEach((p, i) => i === qi && (p.className = 'now'));
      nav.innerHTML = '';
      const first = items[qi].fs.querySelector('input');
      first && first.focus({ preventScroll: true });
    };
    const finish = () => {
      items.forEach(it => (it.fs.hidden = true));
      nav.innerHTML = '';
      const pass = score >= 4;
      result.hidden = false;
      result.innerHTML = '';
      result.append(
        el(
          'div',
          { class: 'qz-score' },
          el('b', { text: score + '/' + m.quiz.length }),
          el('span', { text: pass ? 'PASSED' : 'TRY AGAIN' })
        ),
        el('b', { text: `You scored ${score} out of ${m.quiz.length}.` }),
        el('p', {
          text: pass
            ? score === m.quiz.length
              ? 'Perfect run. Module passed!'
              : 'Module passed. Well done!'
            : 'So close. Read the explanations, then have another go: the questions shuffle.'
        }),
        button('Try again', () => build(), { class: pass ? '' : 'primary' })
      );
      if (pass) {
        const first = progress.passed[m.id] === undefined;
        progress.passed[m.id] = Math.max(progress.passed[m.id] || 0, score);
        save();
        updateProgressUI();
        if (window.SparkFX)
          SparkFX.win(
            first ? 100 + (score === 5 ? 50 : 0) : 20,
            first ? 'Module passed: ' + m.title : 'Passed again',
            result
          );
      }
      result.querySelector('button').focus({ preventScroll: true });
    };
    build();
    box.append(form);
    void at;
    return box;
  };

  /* ---------- progress UI ---------- */
  const updateProgressUI = () => {
    const n = doneCount();
    buildNav();
    markNav(...navAt);
    document
      .querySelectorAll('[data-prog-text]')
      .forEach(e => (e.textContent = `${n} of ${PLC_MODULES.length} modules passed`));
    document.querySelectorAll('progress[data-prog]').forEach(p => {
      p.value = n;
      p.max = PLC_MODULES.length;
    });
    document.querySelectorAll('[data-mod-card]').forEach(c => {
      const id = c.getAttribute('data-mod-card');
      const done = progress.passed[id] !== undefined;
      c.classList.toggle('done', done);
      const st = c.querySelector('.mstate');
      if (st) st.textContent = done ? 'Passed ✓' : 'Not started';
    });
  };

  /* ---------- views ---------- */
  const viewHome = my => {
    const hero = el('section', { class: 'plc-hero', 'aria-labelledby': 'h1' });
    const stage = el('div', { class: 'hero-stage' });
    const next = PLC_MODULES.find(m => progress.passed[m.id] === undefined) || PLC_MODULES[0];
    hero.append(
      el(
        'div',
        { class: 'hero-copy' },
        el('div', { class: 'eyebrow', text: 'PLC Academy' }),
        el('h1', {
          id: 'h1',
          tabindex: '-1',
          text: easy ? 'Learn how machines think' : 'Learn PLCs from the inside out'
        }),
        el('p', {
          class: 'lead',
          text: easy
            ? 'PLCs are the little computers that run factories. Open 3D machines, press buttons, and watch what the PLC decides.'
            : PLC_MODULES.length +
              ' modules from "what is a PLC?" to building and fixing real control cabinets and a full industrial electricity stage: 3D animated labs, a ladder logic workbench with live power flow and timing diagrams, quizzes, and the best free tutorials.'
        }),
        el(
          'div',
          { class: 'row' },
          el('a', {
            class: 'button primary big',
            href: '#m/' + next.id,
            text: doneCount() ? 'Continue: ' + next.title : 'Start with: ' + PLC_MODULES[0].title
          }),
          el('a', { class: 'button big', href: '#labs', text: 'Open the labs' })
        ),
        el(
          'div',
          { class: 'hero-prog' },
          el('progress', {
            'data-prog': '',
            value: 0,
            max: PLC_MODULES.length,
            'aria-label': 'Modules passed'
          }),
          el('span', { 'data-prog-text': '' })
        )
      ),
      el(
        'div',
        { class: 'hero-view' },
        stage,
        el('p', {
          class: 'small',
          text: 'Drag the rack to look around. Click a module, or the green START button.'
        })
      )
    );
    main.append(hero, dashboard());
    keep(
      Scenes.rack(stage).then(c => {
        if (!c) return () => {};
        // the rack is wall-mounted, so it stays put; the assembly animation and the scan do the moving
        return () => c.dispose();
      }),
      my
    );
    const feat = el(
      'section',
      { class: 'plc-feats', 'aria-label': 'What you get' },
      ...[
        [
          '3D labs',
          'Twelve 3D labs built from Blender models: a PLC rack, the scan cycle, a conveyor packer, a water tank, a star-delta starter, a traffic controller, an industrial network, a three-phase water well, a control cabinet you wire yourself, faulty cabinets to fix, and two real well panels: one with an autotransformer starter, one with a soft starter and bypass.'
        ],
        [
          'Ladder workbench',
          'Edit real ladder programs, watch power flow through the rungs, see timing diagrams, and read the same logic as Structured Text.'
        ],
        [
          'Curated tutorials',
          'Every module links to free courses, videos, standards and a free textbook, plus OpenPLC so you can practise on a real runtime.'
        ]
      ].map(([h, t]) => el('div', { class: 'card' }, el('h3', { text: h }), el('p', { text: t })))
    );
    main.append(feat);
    const path = el(
      'section',
      { id: 'path', 'aria-labelledby': 'pathh' },
      el(
        'div',
        { class: 'sec-head' },
        el('div', { class: 'eyebrow', text: 'Learning path' }),
        el('h2', { id: 'pathh', text: PLC_MODULES.length + ' modules, ' + PLC_STAGES.length + ' stages' })
      )
    );
    PLC_STAGES.forEach(([sid, title, desc]) => {
      path.append(el('h3', { class: 'stage-h', text: title }), el('p', { class: 'small', text: desc }));
      const grid = el('div', { class: 'mod-grid' });
      PLC_MODULES.filter(m => m.stage === sid).forEach(m => {
        const n = PLC_MODULES.indexOf(m) + 1;
        grid.append(
          el(
            'a',
            { class: 'card mod-card', href: '#m/' + m.id, 'data-mod-card': m.id },
            el('span', { class: 'mnum', text: 'Module ' + n }),
            el('h4', { text: m.title }),
            el('p', { text: easy ? m.big.kids : m.big.adult }),
            el(
              'span',
              { class: 'meta' },
              el('span', { text: m.level + ' · ' + m.minutes + ' min' }),
              el('span', { class: 'mstate', text: 'Not started' })
            )
          )
        );
      });
      path.append(grid);
    });
    main.append(path);
    main.append(
      el('p', {
        class: 'small',
        html: 'More: <a href="#labs">all labs</a> · <a href="#resources">tutorials</a> · <a href="#words">word bank</a> · <a href="index.html">the rest of Spark Academy</a>'
      })
    );
  };

  const mountLabInto = (panel, lab, my) => {
    const def = labDef(lab.id);
    if (!def) return panel.append(el('p', { text: 'This lab is missing.' }));
    if (!progress.labs[lab.id]) {
      progress.labs[lab.id] = Date.now();
      save();
      if (window.SparkFX) SparkFX.award(15, 'New lab unlocked', panel);
    }
    keep(def.mount(panel, lab), my);
  };

  const viewModule = (m, my) => {
    const idx = PLC_MODULES.indexOf(m);
    const stage = PLC_STAGES.find(s => s[0] === m.stage);
    main.append(
      el(
        'nav',
        { class: 'crumbs', 'aria-label': 'Breadcrumb' },
        el('a', { href: '#home', text: 'PLC Academy' }),
        ' › ',
        el('a', { href: '#path', text: stage[1] }),
        ' › ',
        m.title
      ),
      el(
        'header',
        { class: 'mod-head' },
        el('div', {
          class: 'eyebrow',
          text:
            'Module ' +
            (idx + 1) +
            ' of ' +
            PLC_MODULES.length +
            ' · ' +
            m.level +
            ' · about ' +
            m.minutes +
            ' minutes'
        }),
        el('h1', { id: 'h1', tabindex: '-1', text: m.title }),
        el(
          'div',
          { class: 'big-idea' },
          el('b', { text: 'The big idea' }),
          el('p', { text: easy ? m.big.kids : m.big.adult })
        ),
        el(
          'p',
          { class: 'small' },
          el('span', { 'data-prog-text': '' }),
          progress.passed[m.id] !== undefined ? ' · this module: passed ✓' : ''
        )
      )
    );
    if (progress.last !== m.id) {
      progress.last = m.id;
      save();
    }
    const toc = el('nav', { class: 'toc', 'aria-label': 'On this page' });
    main.append(toc);
    const tocItems = [];
    m.sections.forEach((s, i) => {
      const e = renderSection(s);
      if (!e) return;
      e.id = 'sec-' + i;
      if (s.h) tocItems.push(['sec-' + i, s.h]);
      main.append(e);
    });
    // Focus mode: one lesson part at a time, with a big Next button and XP for each part.
    const parts = [...main.querySelectorAll('.lesson-sec')];
    if (window.SparkFX && SparkFX.focus && parts.length > 1) {
      let cur = 0;
      const seen = new Set([0]);
      const label = el('span', { class: 'fr-label' });
      const pipsF = el(
        'ol',
        { class: 'qz-pips fr-pips', 'aria-hidden': 'true' },
        parts.map(() => el('li'))
      );
      const prevB = button('◀ Back', () => go(cur - 1));
      const nextB = button('Next part ▶', () => go(cur + 1), { class: 'primary big' });
      const bar = el(
        'div',
        { class: 'fr-bar', role: 'group', 'aria-label': 'Lesson parts' },
        label,
        pipsF,
        el('span', { class: 'spacer' }),
        prevB,
        nextB
      );
      parts[parts.length - 1].after(bar);
      const go = i => {
        if (i >= parts.length) {
          const lab = document.getElementById('labsec-0');
          lab && lab.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        cur = Math.max(0, i);
        parts.forEach((p, k) => (p.hidden = k !== cur));
        [...pipsF.children].forEach((p, k) => (p.className = k < cur ? 'ok' : k === cur ? 'now' : ''));
        label.textContent = 'Part ' + (cur + 1) + ' of ' + parts.length;
        prevB.disabled = cur === 0;
        nextB.textContent = cur === parts.length - 1 ? 'On to the lab ▶' : 'Next part ▶';
        if (!seen.has(cur)) {
          seen.add(cur);
          SparkFX.award(5, 'Read a lesson part', nextB);
        }
        parts[cur].scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      go(0);
      window.scrollTo(0, 0);
    }
    // labs
    m.labs.forEach((l, i) => {
      const def = labDef(l.id);
      const sec = el('section', { class: 'lab-section', id: 'labsec-' + i, 'aria-labelledby': 'lab' + i });
      tocItems.push(['labsec-' + i, (def ? def.title : 'Lab').replace(/^(.{34}).+$/, '$1…'), 'lab']);
      sec.append(
        el('div', { class: 'eyebrow', text: 'Lab' + (m.labs.length > 1 ? ' ' + (i + 1) : '') }),
        el('h2', { id: 'lab' + i, text: def ? def.title : l.id }),
        el('p', { text: l.intro || '' })
      );
      const panel = el('div', { class: 'lab-panel' });
      if (i === 0) {
        sec.append(panel);
        main.append(sec);
        mountLabInto(panel, l, my);
      } else {
        const go = button(
          'Open this lab',
          () => {
            go.remove();
            mountLabInto(panel, l, my);
          },
          { class: 'primary' }
        );
        sec.append(go, panel);
        main.append(sec);
      }
    });
    const quiz = renderQuiz(m);
    quiz.id = 'quiz';
    main.append(quiz);
    tocItems.push(['quiz', 'Quiz', 'quiz'], ['res', 'Tutorials'], ['words', 'Key words']);
    main.append(
      el(
        'section',
        { class: 'res-sec', id: 'res', 'aria-labelledby': 'resh' },
        el('h2', { id: 'resh', text: 'Go deeper: tutorials and references' }),
        el(
          'ul',
          { class: 'plain reslist' },
          m.resources.map(r => link(r.t, r.u, r.d))
        ),
        el('p', { class: 'small', text: 'External sites are not part of Spark Academy and may change.' })
      ),
      el(
        'section',
        { class: 'words-sec', id: 'words', 'aria-labelledby': 'wh' },
        el('h2', { id: 'wh', text: 'Key words' }),
        el(
          'dl',
          { class: 'words' },
          m.terms.map(([t, d]) => [el('dt', { text: t }), el('dd', { text: d })]).flat()
        )
      )
    );
    toc.append(
      el('span', { class: 'toc-h', text: 'On this page' }),
      el(
        'ul',
        {},
        tocItems.map(([id, t, kind]) =>
          el(
            'li',
            {},
            el('a', {
              href: '#m/' + m.id + '/' + id,
              'data-toc': id,
              class: kind ? 'k-' + kind : '',
              text: t
            })
          )
        )
      )
    );
    // Highlight the chip for the part of the page being read.
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        es => {
          es.forEach(e => {
            if (!e.isIntersecting) return;
            toc.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.toc === e.target.id));
            const on = toc.querySelector('a.on');
            const ul = toc.querySelector('ul');
            if (on && ul) ul.scrollLeft = on.offsetLeft - ul.clientWidth / 2 + on.clientWidth / 2;
          });
        },
        { rootMargin: '-20% 0px -70% 0px' }
      );
      tocItems.forEach(([id]) => {
        const t = document.getElementById(id);
        t && io.observe(t);
      });
      disposers.push(() => io.disconnect());
    }
    const prev = PLC_MODULES[idx - 1],
      nxt = PLC_MODULES[idx + 1];
    main.append(
      el(
        'nav',
        { class: 'pager', 'aria-label': 'Module navigation' },
        prev ? el('a', { class: 'button', href: '#m/' + prev.id, text: '← ' + prev.title }) : el('span'),
        nxt
          ? el('a', { class: 'button primary', href: '#m/' + nxt.id, text: nxt.title + ' →' })
          : el('a', { class: 'button primary', href: '#home', text: 'Back to the learning path' })
      )
    );
  };

  const viewLabs = my => {
    main.append(
      el(
        'header',
        { class: 'mod-head' },
        el('div', { class: 'eyebrow', text: 'Lab bench' }),
        el('h1', { id: 'h1', tabindex: '-1', text: 'All labs' }),
        el('p', {
          class: 'lead',
          text: 'Open any lab on its own. The 3D labs need a browser with WebGL; everything else works anywhere.'
        })
      )
    );
    const grid = el('div', { class: 'mod-grid' });
    Object.keys(LAB_INFO).forEach(id => {
      const d = labDef(id);
      if (!d) return;
      grid.append(
        el(
          'a',
          { class: 'card mod-card', href: '#lab/' + id },
          el('span', { class: 'mnum', text: LAB_INFO[id][0] + ' lab' }),
          el('h4', { text: d.title }),
          el('p', { text: LAB_INFO[id][1] })
        )
      );
    });
    main.append(grid);
    void my;
  };
  const viewLab = (id, my) => {
    const d = labDef(id);
    if (!d) return viewNotFound();
    main.append(
      el(
        'nav',
        { class: 'crumbs', 'aria-label': 'Breadcrumb' },
        el('a', { href: '#labs', text: 'All labs' }),
        ' › ',
        d.title
      ),
      el('header', { class: 'mod-head' }, el('h1', { id: 'h1', tabindex: '-1', text: d.title }))
    );
    const panel = el('div', { class: 'lab-panel' });
    main.append(panel);
    mountLabInto(panel, { id }, my);
  };
  const viewResources = () => {
    main.append(
      el(
        'header',
        { class: 'mod-head' },
        el('div', { class: 'eyebrow', text: 'Tutorials and references' }),
        el('h1', { id: 'h1', tabindex: '-1', text: 'The best free ways to keep learning' }),
        el('p', {
          class: 'lead',
          text: 'A short list picked for being free, clear and well known. Start with one beginner course, practise in OpenPLC, and keep the free textbook handy.'
        })
      )
    );
    PLC_RESOURCE_GROUPS.forEach(([h, list]) =>
      main.append(
        el(
          'section',
          {},
          el('h2', { text: h }),
          el(
            'ul',
            { class: 'plain reslist' },
            list.map(r => link(r.t, r.u, r.d))
          )
        )
      )
    );
    main.append(
      el('p', {
        class: 'small',
        text: 'External sites are not part of Spark Academy, can change or disappear, and some products are commercial. Links were checked in November 2026.'
      })
    );
  };
  const viewWords = () => {
    main.append(
      el(
        'header',
        { class: 'mod-head' },
        el('div', { class: 'eyebrow', text: 'Word bank' }),
        el('h1', { id: 'h1', tabindex: '-1', text: 'PLC words' })
      )
    );
    const all = [];
    PLC_MODULES.forEach(m => m.terms.forEach(([t, d]) => all.push([t, d, m])));
    all.sort((a, b) => a[0].localeCompare(b[0]));
    main.append(
      el(
        'dl',
        { class: 'words big' },
        all
          .map(([t, d, m]) => [
            el('dt', { text: t }),
            el('dd', {}, d + ' ', el('a', { href: '#m/' + m.id, text: '(' + m.title + ')' }))
          ])
          .flat()
      )
    );
  };
  const viewNotFound = () =>
    main.append(
      el('h1', { id: 'h1', tabindex: '-1', text: 'Page not found' }),
      el('p', {}, el('a', { href: '#home', text: 'Go to PLC Academy home' }))
    );

  /* ---------- parts library: spin the real components in 3D ---------- */
  const viewParts = my => {
    main.append(
      el(
        'header',
        { class: 'mod-head' },
        el('div', { class: 'eyebrow', text: 'Parts library' }),
        el('h1', { id: 'h1', tabindex: '-1', text: 'The real parts in the well panels' }),
        el('p', {
          class: 'lead',
          text: 'Every major component from the two well panels: what it does, the datasheet facts, and the manufacturer’s own page. Pick a part to spin our 3D model of it. Photos, logos and CAD files belong to the manufacturers, so we link to them instead of copying them.'
        })
      )
    );
    const wrap = el('div', { class: 'parts-wrap' });
    const list = el('div', { class: 'parts-list', role: 'list' });
    const viewer = el('div', { class: 'parts-view' });
    const host = el('div', { class: 'stage parts-stage' });
    const card = el('div', { class: 'parts-card', 'aria-live': 'polite' });
    viewer.append(host, card);
    wrap.append(list, viewer);
    main.append(wrap);
    let cur = null,
      lib = null,
      S = null;
    const show = p => {
      [...list.children].forEach(c => c.setAttribute('aria-current', String(c.dataset.id === p.id)));
      card.innerHTML = '';
      card.append(
        el('div', { class: 'eyebrow', text: p.maker }),
        el('h2', { text: p.name }),
        el('p', { class: 'mono parts-model', text: p.model }),
        el('p', { text: p.what }),
        el('p', { class: 'small' }, el('b', { text: 'In the panel: ' }), p.where),
        el(
          'table',
          { class: 'plc-table parts-facts' },
          el(
            'tbody',
            {},
            p.facts.map(([k, v]) => el('tr', {}, el('th', { scope: 'row', text: k }), el('td', { text: v })))
          )
        ),
        p.links.length
          ? el(
              'ul',
              { class: 'plain reslist' },
              p.links.map(([t, u]) => link(t, u, ''))
            )
          : el('p', {
              class: 'small',
              text: 'Find the catalogue number on the device label and look it up on the manufacturer’s site.'
            })
      );
      if (S && lib) {
        if (cur) S.scene.remove(cur);
        cur = S.k.model(lib, p.asset, [0, 0, 0]);
        const b = new S.THREE.Box3().setFromObject(cur);
        const c = b.getCenter(new S.THREE.Vector3());
        cur.position.sub(c);
        const size = b.getSize(new S.THREE.Vector3()).length();
        S.flyTo({ az: 0.6, el: 0.25, r: size * 1.35, target: [0, 0, 0] }, 700);
        S.requestRender();
      }
    };
    PARTS_LIBRARY.forEach((p, i) => {
      const b = el(
        'button',
        { type: 'button', class: 'parts-item', role: 'listitem', 'data-id': p.id, 'aria-current': 'false' },
        el('span', { class: 'parts-n', text: String(i + 1).padStart(2, '0') }),
        el('span', { class: 'parts-t' }, el('b', { text: p.name }), el('span', { text: p.model }))
      );
      b.onclick = () => show(p);
      list.append(b);
    });
    keep(
      Gfx3D.stage(host, {
        label: '3D model of the selected part. Drag to turn it.',
        cam: { az: 0.6, el: 0.25, r: 12, target: [0, 0, 0] },
        autoRotate: true,
        exposure: 0.75,
        envIntensity: 0.35,
        bgTop: '#2a2621',
        bgMid: '#1b1916',
        bgBottom: '#0f0e0c'
      }).then(async st => {
        if (!st) {
          host.append(
            el('p', { class: 'small', text: 'The 3D view needs WebGL. The facts and links still work.' })
          );
          return () => {};
        }
        S = st;
        try {
          lib = await Gfx3D.models();
        } catch (e) {}
        show(PARTS_LIBRARY[0]);
        return () => st.dispose();
      }),
      my
    );
    if (!S) show(PARTS_LIBRARY[0]);
  };

  /* ---------- shell: course sidebar, lesson mode switch, search palette ---------- */
  const sidenav = document.getElementById('sidenav');
  const navBtn = document.getElementById('navBtn');
  const scrim = el('div', { class: 'nav-scrim', 'aria-hidden': 'true' });
  document.body.append(scrim);
  const closeNav = () => {
    if (!document.body.classList.contains('nav-open')) return;
    document.body.classList.remove('nav-open');
    navBtn.setAttribute('aria-expanded', 'false');
  };
  const openNav = () => {
    document.body.classList.add('nav-open');
    navBtn.setAttribute('aria-expanded', 'true');
    const cur = sidenav.querySelector('[aria-current]') || sidenav.querySelector('a');
    cur && cur.focus();
  };
  navBtn.onclick = () => (document.body.classList.contains('nav-open') ? closeNav() : openNav());
  scrim.onclick = closeNav;

  const stageOf = sid => PLC_STAGES.find(s => s[0] === sid);
  const buildNav = () => {
    sidenav.innerHTML = '';
    const top = el(
      'ul',
      { class: 'sn-top' },
      [
        ['#home', '⌂', 'Home and dashboard'],
        ['#labs', '◆', 'All labs'],
        ['#parts', '⚙', 'Parts library'],
        ['#resources', '↗', 'Tutorials'],
        ['#words', 'Aa', 'Word bank']
      ].map(([h, i, t]) =>
        el(
          'li',
          {},
          el(
            'a',
            { href: h, 'data-nav': h.slice(1) },
            el('span', { class: 'sn-i', 'aria-hidden': 'true', text: i }),
            t
          )
        )
      )
    );
    const find = button('', openFinder, { class: 'sn-find', 'aria-keyshortcuts': 'Control+K /' });
    find.append(
      el('span', { text: 'Search the course' }),
      el('kbd', { 'aria-hidden': 'true', text: 'Ctrl K' })
    );
    sidenav.append(find, top);
    PLC_STAGES.forEach(([sid, title]) => {
      const mods = PLC_MODULES.filter(m => m.stage === sid);
      const done = mods.filter(m => progress.passed[m.id] !== undefined).length;
      sidenav.append(
        el(
          'p',
          { class: 'sn-stage' },
          el('span', { text: title.replace('Stage ', '') }),
          el('span', { class: 'sn-count', text: done + '/' + mods.length })
        ),
        el(
          'ol',
          { class: 'sn-mods', start: PLC_MODULES.indexOf(mods[0]) + 1 },
          mods.map(m => {
            const ok = progress.passed[m.id] !== undefined;
            return el(
              'li',
              {},
              el(
                'a',
                { href: '#m/' + m.id, 'data-nav': 'm/' + m.id, class: ok ? 'passed' : '' },
                el('span', {
                  class: 'sn-dot',
                  'aria-hidden': 'true',
                  text: ok ? '✓' : PLC_MODULES.indexOf(m) + 1
                }),
                el('span', { class: 'sn-t', text: m.title }),
                ok ? el('span', { class: 'sr', text: ' (passed)' }) : ''
              )
            );
          })
        )
      );
    });
  };
  let navAt = ['home'];
  const markNav = (a, b) => {
    navAt = [a, b];
    const k = a === 'm' ? 'm/' + b : a === 'lab' ? 'labs' : a === 'path' || !a ? 'home' : a;
    sidenav.querySelectorAll('a[data-nav]').forEach(x => {
      if (x.dataset.nav === k) x.setAttribute('aria-current', 'page');
      else x.removeAttribute('aria-current');
    });
    const cur = sidenav.querySelector('[aria-current]');
    if (cur && cur.scrollIntoViewIfNeeded) cur.scrollIntoViewIfNeeded(false);
  };

  // Lesson mode switch in the header.
  const modeBox = document.getElementById('modeSwitch');
  const modeBtns = [
    ['easy', 'Easy'],
    ['advanced', 'Advanced']
  ].map(([v, t]) =>
    button(
      t,
      () => {
        if ((v === 'easy') === easy) return;
        easy = v === 'easy';
        document.body.dataset.mode = v;
        try {
          localStorage.setItem(MODE_KEY, v);
        } catch (e) {}
        modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
        toast(
          easy
            ? 'Easy mode: plain-language lessons, the deep technical extras are hidden.'
            : 'Advanced mode: full technical detail, standards and calculations.'
        );
        route(true);
      },
      { 'data-v': v, 'aria-pressed': String((v === 'easy') === easy) }
    )
  );
  modeBox.append(...modeBtns);

  const toastBox = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite' });
  document.body.append(toastBox);
  let toastT = 0;
  const toast = t => {
    toastBox.textContent = t;
    toastBox.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastBox.classList.remove('show'), 3800);
  };

  // Search palette (Ctrl+K or "/"): modules, their sections, labs and every key word.
  let index = null;
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const buildIndex = () => {
    const out = [];
    PLC_MODULES.forEach((m, i) => {
      out.push({
        kind: 'Module',
        t: m.title,
        d: 'Module ' + (i + 1) + ' · ' + stageOf(m.stage)[1].split(' · ')[1] + ' · ' + m.minutes + ' min',
        h: '#m/' + m.id,
        hay: norm(m.title + ' ' + m.big.adult + ' ' + m.big.kids)
      });
      m.sections.forEach((s, si) => {
        if (!s.h || (s.adult && easy) || (s.kids && !easy)) return;
        out.push({
          kind: 'Section',
          t: s.h,
          d: 'in ' + m.title,
          h: '#m/' + m.id + '/sec-' + si,
          hay: norm(s.h + ' ' + (s.p || []).join(' ') + ' ' + (s.list || []).join(' '))
        });
      });
      m.terms.forEach(([t, d]) =>
        out.push({ kind: 'Word', t, d, h: '#m/' + m.id + '/words', hay: norm(t + ' ' + d) })
      );
    });
    Object.keys(LAB_INFO).forEach(id => {
      const d = labDef(id);
      if (d)
        out.push({
          kind: 'Lab',
          t: d.title,
          d: LAB_INFO[id][0] + ' lab · ' + LAB_INFO[id][1],
          h: '#lab/' + id,
          hay: norm(d.title + ' ' + LAB_INFO[id][1])
        });
    });
    (typeof PARTS_LIBRARY !== 'undefined' ? PARTS_LIBRARY : []).forEach(p =>
      out.push({
        kind: 'Part',
        t: p.name,
        d: p.maker + ' · ' + p.model,
        h: '#parts',
        hay: norm(p.name + ' ' + p.maker + ' ' + p.model + ' ' + p.what)
      })
    );
    return out;
  };
  const rank = { Lab: 0, Module: 1, Part: 2, Section: 2, Word: 3 };
  const search = q => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length)
      return index
        .filter(x => x.kind === 'Module' || x.kind === 'Lab')
        .sort((a, b) => rank[a.kind] - rank[b.kind]);
    const res = [];
    index.forEach(x => {
      const title = norm(x.t);
      if (!words.every(w => x.hay.includes(w) || title.includes(w))) return;
      let sc = rank[x.kind];
      if (title.startsWith(words[0])) sc -= 6;
      else if (words.every(w => title.includes(w))) sc -= 4;
      res.push([sc, x]);
    });
    return res.sort((a, b) => a[0] - b[0]).map(r => r[1]);
  };
  const finder = el('dialog', { class: 'finder', 'aria-label': 'Search PLC Academy' });
  const fInput = el('input', {
    type: 'search',
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'finder-list',
    'aria-autocomplete': 'list',
    'aria-label': 'Search lessons, labs and words',
    placeholder: 'Search: timer, megger, pressure switch, seal-in…',
    autocomplete: 'off',
    spellcheck: 'false'
  });
  const fList = el('ul', { id: 'finder-list', role: 'listbox', 'aria-label': 'Results' });
  const fCount = el('p', { class: 'finder-count', 'aria-live': 'polite' });
  finder.append(
    el(
      'div',
      { class: 'finder-bar' },
      el('span', { class: 'finder-ico', 'aria-hidden': 'true', text: '⌕' }),
      fInput,
      button('Close', () => finder.close(), { class: 'finder-x' })
    ),
    fList,
    el(
      'div',
      { class: 'finder-foot' },
      fCount,
      el('span', {
        'aria-hidden': 'true',
        html: '<kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close'
      })
    )
  );
  document.body.append(finder);
  let results = [],
    active = 0;
  const mark = (text, words) => {
    const span = el('span');
    if (!words.length) return ((span.textContent = text), span);
    const n = norm(text);
    let i = 0;
    const hits = [];
    words.forEach(w => {
      let k = n.indexOf(w);
      while (k >= 0) (hits.push([k, k + w.length]), (k = n.indexOf(w, k + 1)));
    });
    hits.sort((a, b) => a[0] - b[0]);
    hits.forEach(([a, b]) => {
      if (a < i) return;
      span.append(text.slice(i, a), el('mark', { text: text.slice(a, b) }));
      i = b;
    });
    span.append(text.slice(i));
    return span;
  };
  const renderFinder = () => {
    const q = fInput.value;
    const words = norm(q).split(/\s+/).filter(Boolean);
    results = search(q).slice(0, 40);
    active = 0;
    fList.innerHTML = '';
    results.forEach((r, i) => {
      const li = el(
        'li',
        {
          role: 'option',
          id: 'fr-' + i,
          'aria-selected': String(i === 0),
          class: 'k-' + r.kind.toLowerCase()
        },
        el('span', { class: 'fr-kind', text: r.kind }),
        el(
          'span',
          { class: 'fr-main' },
          el('b', {}, mark(r.t, words)),
          el('span', { class: 'fr-d', text: r.d })
        )
      );
      li.onclick = () => go(i);
      li.onpointermove = () => setActive(i);
      fList.append(li);
    });
    if (!results.length)
      fList.append(el('li', { class: 'fr-none', text: 'Nothing found. Try a shorter word.' }));
    fInput.setAttribute('aria-activedescendant', results.length ? 'fr-0' : '');
    fCount.textContent = q
      ? results.length + (results.length === 40 ? '+' : '') + ' results'
      : 'Modules and labs';
  };
  const setActive = i => {
    if (!results.length) return;
    active = (i + results.length) % results.length;
    fList
      .querySelectorAll('[role=option]')
      .forEach((o, k) => o.setAttribute('aria-selected', String(k === active)));
    const o = document.getElementById('fr-' + active);
    fInput.setAttribute('aria-activedescendant', 'fr-' + active);
    o && o.scrollIntoView({ block: 'nearest' });
  };
  const go = i => {
    const r = results[i];
    if (!r) return;
    finder.close();
    if (location.hash === r.h) route(true);
    else location.hash = r.h;
  };
  fInput.oninput = renderFinder;
  fInput.onkeydown = e => {
    if (e.key === 'ArrowDown') (setActive(active + 1), e.preventDefault());
    else if (e.key === 'ArrowUp') (setActive(active - 1), e.preventDefault());
    else if (e.key === 'Enter') (go(active), e.preventDefault());
  };
  finder.addEventListener('click', e => e.target === finder && finder.close());
  function openFinder() {
    index = buildIndex();
    closeNav();
    if (!finder.open) finder.showModal();
    fInput.value = '';
    renderFinder();
    fInput.focus();
  }
  document.getElementById('findBtn').onclick = openFinder;
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      openFinder();
    } else if (e.key === '/' && !typing && !finder.open) {
      e.preventDefault();
      openFinder();
    } else if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
      closeNav();
      navBtn.focus();
    }
  });

  /* ---------- dashboard (home) ---------- */
  const workshop = () => {
    try {
      return JSON.parse(localStorage.getItem('spark-plc-workshop-v1')) || {};
    } catch (e) {
      return {};
    }
  };
  const ring = (frac, label) => {
    const r = 52,
      c = 2 * Math.PI * r;
    return el('div', {
      class: 'ring',
      role: 'img',
      'aria-label': label,
      html: `<svg viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--good)"/></linearGradient></defs><circle cx="64" cy="64" r="${r}" class="ring-bg"/><circle cx="64" cy="64" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - frac)}" transform="rotate(-90 64 64)"/></svg><span class="ring-n"><b>${Math.round(frac * 100)}%</b><i>complete</i></span>`
    });
  };
  const badgesFor = (ws, labsOpened, fixed, station) => {
    const p = id => progress.passed[id] !== undefined;
    const n = doneCount();
    return [
      ['⚡', 'First spark', 'Pass your first module quiz', n >= 1],
      [
        '▤',
        'Ladder logician',
        'Pass Ladder logic, Latching and Timers',
        p('ladder') && p('latch') && p('timers')
      ],
      ['◆', 'Lab rat', 'Open 8 different labs', labsOpened >= 8],
      ['≋', 'Well tender', 'Pass the water well module', p('well')],
      ['▦', 'Panel builder', 'Commission a cabinet you built', !!(ws.built_basic || ws.built_adv)],
      [
        '★',
        'No hints needed',
        'Build a cabinet without the helper buttons',
        ws.built_basic === 'solo' || ws.built_adv === 'solo'
      ],
      ['⚙', 'Pro panel', 'Build the advanced panel with the dry-run relay', !!ws.built_adv],
      ['⌁', 'Troubleshooter', 'Fix 3 faulty cabinets', fixed >= 3],
      ['✚', 'Master electrician', 'Fix all 8 faulty cabinets', fixed >= 8],
      ['⚑', 'Well station tech', 'Solve 6 call-outs on the well station panel', station >= 6],
      ['🎓', 'Graduate', 'Pass all ' + PLC_MODULES.length + ' modules', n === PLC_MODULES.length]
    ];
  };
  const dashboard = () => {
    const ws = workshop();
    const n = doneCount();
    const labsOpened = Object.keys(progress.labs || {}).length;
    const labsTotal = Object.keys(LAB_INFO).filter(labDef).length;
    const fixed = Object.keys(ws.faults || {}).length;
    let station = 0;
    try {
      station = Object.keys(
        (JSON.parse(localStorage.getItem('spark-plc-station-v1')) || {}).solved || {}
      ).length;
    } catch (e) {}
    const built = (ws.built_basic ? 1 : 0) + (ws.built_adv ? 1 : 0);
    const last = modById(progress.last);
    const next =
      last && progress.passed[last.id] === undefined
        ? last
        : PLC_MODULES.find(m => progress.passed[m.id] === undefined) || PLC_MODULES[PLC_MODULES.length - 1];
    const ni = PLC_MODULES.indexOf(next);
    const badges = badgesFor(ws, labsOpened, fixed, station);
    const got = badges.filter(b => b[3]).length;
    const stat = (v, of, t, h) =>
      el(
        'a',
        { class: 'stat', href: h },
        el('b', {}, String(v), of ? el('small', { text: ' / ' + of }) : ''),
        el('span', { text: t }),
        of ? el('i', { class: 'bar', style: `--p:${Math.min(1, v / of)}` }) : ''
      );
    return el(
      'section',
      { class: 'dash', 'aria-labelledby': 'dashh' },
      el('h2', { id: 'dashh', class: 'sr', text: 'Your progress' }),
      el(
        'div',
        { class: 'dash-card dash-main' },
        ring(n / PLC_MODULES.length, `${n} of ${PLC_MODULES.length} modules passed`),
        el(
          'div',
          { class: 'dash-next' },
          el('span', { class: 'eyebrow', text: n ? 'Pick up where you left off' : 'Start here' }),
          el('h3', { text: next.title }),
          el('p', {
            class: 'small',
            text:
              'Module ' +
              (ni + 1) +
              ' · ' +
              stageOf(next.stage)[1] +
              ' · ' +
              next.level +
              ' · about ' +
              next.minutes +
              ' min'
          }),
          el(
            'div',
            { class: 'row' },
            el('a', {
              class: 'button primary',
              href: '#m/' + next.id,
              text: n ? 'Continue' : 'Start learning'
            }),
            button('Search', openFinder)
          )
        )
      ),
      el(
        'div',
        { class: 'dash-card dash-stats' },
        stat(n, PLC_MODULES.length, 'modules passed', '#path'),
        stat(labsOpened, labsTotal, 'labs opened', '#labs'),
        stat(built, 2, 'cabinets commissioned', '#lab/cabinet-build'),
        stat(fixed, 8, 'faulty cabinets fixed', '#lab/cabinet-fix'),
        stat(station, StationSim.FAULTS.length, 'station call-outs solved', '#lab/station')
      ),
      el(
        'div',
        { class: 'dash-card dash-badges' },
        el(
          'h3',
          {},
          'Badges ',
          el('span', { class: 'small', text: got + ' of ' + badges.length + ' earned' })
        ),
        el(
          'ul',
          { class: 'badges' },
          badges.map(([i, t, d, ok]) =>
            el(
              'li',
              { class: ok ? 'got' : '', title: d },
              el('span', { class: 'bdg', 'aria-hidden': 'true', text: i }),
              el('b', { text: t }),
              el('span', { class: 'small', text: (ok ? 'Earned · ' : 'Locked · ') + d })
            )
          )
        )
      )
    );
  };

  /* ---------- router ---------- */
  let lastRoute = null;
  const jump = id => {
    const t = document.getElementById(id);
    if (!t) return false;
    t.scrollIntoView({ behavior: Gfx3D.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    return true;
  };
  const route = force => {
    const h = (location.hash || '#home').slice(1);
    const [a, b, c] = h.split('/');
    const key = a === 'path' ? 'home' : a === 'm' || a === 'lab' ? a + '/' + b : a;
    closeNav();
    if (force !== true && key === lastRoute && (a === 'path' || c)) {
      jump(a === 'path' ? 'path' : c);
      return;
    }
    cleanup();
    const my = ++token;
    main.innerHTML = '';
    lastRoute = key;
    if (a === 'm' && modById(b)) {
      viewModule(modById(b), my);
      document.title = modById(b).title + ' · PLC Academy · Spark Academy';
    } else if (a === 'labs') {
      viewLabs(my);
      document.title = 'Labs · PLC Academy · Spark Academy';
    } else if (a === 'lab') {
      viewLab(b, my);
      document.title = (labDef(b) ? labDef(b).title : 'Lab') + ' · PLC Academy · Spark Academy';
    } else if (a === 'resources') {
      viewResources();
      document.title = 'Tutorials · PLC Academy · Spark Academy';
    } else if (a === 'parts') {
      viewParts(my);
      document.title = 'Parts library · PLC Academy · Spark Academy';
    } else if (a === 'words') {
      viewWords();
      document.title = 'Word bank · PLC Academy · Spark Academy';
    } else if (a === 'home' || a === 'path' || a === '') {
      viewHome(my);
      document.title = 'PLC Academy · Spark Academy';
      if (a === 'path') {
        const t = document.getElementById('path');
        t && t.scrollIntoView();
      }
    } else viewNotFound();
    updateProgressUI();
    markNav(a, b);
    if (c && jump(c)) {
      lastFocusReady = true;
      return;
    }
    if (a !== 'path') {
      window.scrollTo(0, 0);
      const h1 = document.getElementById('h1');
      if (h1 && lastFocusReady) h1.focus({ preventScroll: true });
    }
    lastFocusReady = true;
  };
  let lastFocusReady = false;
  window.addEventListener('hashchange', () => route());
  if (window.SparkFX) SparkFX.onFocus(() => route(true));
  window.addEventListener('pagehide', cleanup);
  route();
})();
