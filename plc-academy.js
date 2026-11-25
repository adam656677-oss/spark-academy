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
  const kids = side === 'kids';
  document.body.dataset.audience = side;
  document.getElementById('sideBadge').textContent = kids ? 'Kids side' : 'Adults side';

  /* ---------- progress ---------- */
  let progress = { passed: {} };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.passed) progress = s;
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

  /* ---------- section renderer ---------- */
  const renderSection = s => {
    if (s.adult && kids) return null;
    if (s.kids && !kids) return null;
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
    const box = el('section', { class: 'quiz-sec', 'aria-labelledby': 'quizh' });
    box.append(
      el('h2', { id: 'quizh', text: 'Check yourself' }),
      el('p', {
        class: 'small',
        text: 'Five questions. Score 4 or more to pass this module. You can retry as often as you like.'
      })
    );
    const form = el('form', { class: 'quiz' });
    const items = m.quiz.map((qq, qi) => {
      const order = shuffle(qq.c.map((t, i) => ({ t, ok: i === 0 })));
      const name = m.id + '-q' + qi;
      const fs = el('fieldset', {}, el('legend', { text: qi + 1 + '. ' + qq.q }));
      order.forEach((o, oi) => {
        const id = name + '-' + oi;
        fs.append(
          el(
            'div',
            { class: 'opt' },
            el('input', { type: 'radio', name, id, value: o.ok ? '1' : '0' }),
            el('label', { for: id, text: o.t })
          )
        );
      });
      const fb = el('p', { class: 'qfb', 'aria-live': 'polite' });
      fs.append(fb);
      return { fs, fb, qq, name };
    });
    items.forEach(i => form.append(i.fs));
    const result = el('div', { class: 'phasecard', 'aria-live': 'polite' });
    const check = button(
      'Check my answers',
      () => {
        let score = 0,
          blank = 0;
        items.forEach(i => {
          const p = form.querySelector(`input[name="${i.name}"]:checked`);
          if (!p) {
            blank++;
            i.fb.textContent = 'Not answered.';
            i.fb.className = 'qfb bad';
            return;
          }
          const ok = p.value === '1';
          if (ok) score++;
          i.fb.textContent = (ok ? 'Correct. ' : 'Not quite. ') + i.qq.w;
          i.fb.className = 'qfb ' + (ok ? 'ok' : 'bad');
        });
        result.innerHTML = '';
        const pass = score >= 4;
        result.append(
          el('b', { text: `You scored ${score} out of ${m.quiz.length}.` }),
          el('p', {
            text: blank
              ? 'Some questions were left blank.'
              : pass
                ? 'Module passed. Well done!'
                : 'Read the explanations above, then try again.'
          })
        );
        if (pass) {
          progress.passed[m.id] = Math.max(progress.passed[m.id] || 0, score);
          save();
          updateProgressUI();
        }
      },
      { class: 'primary' }
    );
    form.append(el('div', { class: 'row' }, check), result);
    form.onsubmit = e => e.preventDefault();
    box.append(form);
    return box;
  };

  /* ---------- progress UI ---------- */
  const updateProgressUI = () => {
    const n = doneCount();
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
          text: kids ? 'Learn how machines think' : 'Learn PLCs from the inside out'
        }),
        el('p', {
          class: 'lead',
          text: kids
            ? 'PLCs are the little computers that run factories. Open 3D machines, press buttons, and watch what the PLC decides.'
            : 'Nineteen modules from "what is a PLC?" to building and fixing real control cabinets: 3D animated labs, a ladder logic workbench with live power flow and timing diagrams, quizzes, and the best free tutorials.'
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
          el('progress', { 'data-prog': '', value: 0, max: 19, 'aria-label': 'Modules passed' }),
          el('span', { 'data-prog-text': '' })
        )
      ),
      el(
        'div',
        { class: 'hero-view' },
        stage,
        el('p', { class: 'small', text: 'Drag the rack to look around. Click a module or the pushbutton.' })
      )
    );
    main.append(hero);
    keep(
      Scenes.rack(stage).then(c => {
        if (!c) return () => {};
        c.setExplode(0.35);
        c.S.autoRotate = !c.S.reduced;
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
          'Nine 3D labs built from Blender models: a PLC rack, the scan cycle, a conveyor packer, a water tank, a star-delta starter, a traffic controller, an industrial network, a three-phase water well and a control cabinet you wire yourself.'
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
        el('h2', { id: 'pathh', text: 'Nineteen modules, four stages' })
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
            el('p', { text: kids ? m.big.kids : m.big.adult }),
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
          el('p', { text: kids ? m.big.kids : m.big.adult })
        ),
        el(
          'p',
          { class: 'small' },
          el('span', { 'data-prog-text': '' }),
          progress.passed[m.id] !== undefined ? ' · this module: passed ✓' : ''
        )
      )
    );
    m.sections.forEach(s => {
      const e = renderSection(s);
      if (e) main.append(e);
    });
    // labs
    m.labs.forEach((l, i) => {
      const def = labDef(l.id);
      const sec = el('section', { class: 'lab-section', 'aria-labelledby': 'lab' + i });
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
    main.append(renderQuiz(m));
    main.append(
      el(
        'section',
        { class: 'res-sec', 'aria-labelledby': 'resh' },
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
        { class: 'words-sec', 'aria-labelledby': 'wh' },
        el('h2', { id: 'wh', text: 'Key words' }),
        el(
          'dl',
          { class: 'words' },
          m.terms.map(([t, d]) => [el('dt', { text: t }), el('dd', { text: d })]).flat()
        )
      )
    );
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
    const info = {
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
      ]
    };
    const grid = el('div', { class: 'mod-grid' });
    Object.keys(info).forEach(id => {
      const d = labDef(id);
      if (!d) return;
      grid.append(
        el(
          'a',
          { class: 'card mod-card', href: '#lab/' + id },
          el('span', { class: 'mnum', text: info[id][0] + ' lab' }),
          el('h4', { text: d.title }),
          el('p', { text: info[id][1] })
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

  /* ---------- router ---------- */
  let lastRoute = null;
  const route = () => {
    const h = (location.hash || '#home').slice(1);
    const [a, b] = h.split('/');
    if (a === 'path' && lastRoute === 'home') {
      const t = document.getElementById('path');
      t && t.scrollIntoView();
      return;
    }
    cleanup();
    const my = ++token;
    main.innerHTML = '';
    lastRoute = a === 'path' ? 'home' : a;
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
    if (a !== 'path') {
      window.scrollTo(0, 0);
      const h1 = document.getElementById('h1');
      if (h1 && lastFocusReady) h1.focus({ preventScroll: true });
    }
    lastFocusReady = true;
  };
  let lastFocusReady = false;
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', cleanup);
  route();
})();
