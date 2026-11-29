/* PLC Academy, Stage 5 labs (part A): shared game widgets, and the labs for drawings, NEC 430 motor circuits,
   conductors and conduit fill, transformers, system grounding, and fault current / coordination.
   NEC table values: 2023 NEC as commonly published (selected rows). Teaching tool: check your code edition. */
const IndKit = (() => {
  const { el, button } = PLCLabs;
  const SAVE = 'spark-ind-v1';
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(SAVE)) || {};
    } catch (e) {
      return {};
    }
  };
  const store = (k, v) => {
    try {
      const all = load();
      all[k] = v;
      localStorage.setItem(SAVE, JSON.stringify(all));
    } catch (e) {}
  };
  const fx = () => window.SparkFX || { answer() {}, win() {}, award() {}, sound() {}, toast() {} };
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a =>
    a
      .map(v => [Math.random(), v])
      .sort((x, y) => x[0] - y[0])
      .map(x => x[1]);

  /* ---------- timed drill: numeric or multiple-choice questions, combo XP, best score and time ---------- */
  const drill = o => {
    // o: { key, title, rounds, gen: () => ({ q, a, unit, tol, choices, explain }) }
    const box = el('section', { class: 'drill', 'aria-label': o.title });
    const head = el('div', { class: 'drill-head' }, el('h4', { text: o.title }));
    const clock = el('span', { class: 'st-clock mono', text: '0:00', 'aria-hidden': 'true' });
    const score = el('span', { class: 'drill-score mono' });
    head.append(score, clock);
    const qEl = el('p', { class: 'drill-q', 'aria-live': 'polite' });
    const area = el('div', { class: 'drill-area' });
    const fb = el('p', { class: 'qfb', 'aria-live': 'polite' });
    const bestP = el('p', { class: 'small st-best' });
    const startB = button('▶ Start the challenge', () => start(), { class: 'primary big' });
    box.append(head, bestP, qEl, area, fb, el('div', { class: 'row' }, startB));
    let n = 0,
      ok = 0,
      t0 = 0,
      timer = 0,
      cur = null,
      wrongs = 0;
    const best = () => load()[o.key];
    const showBest = () => {
      const b = best();
      bestP.textContent = b
        ? `Your best: ${b.score}/${o.rounds || 8} in ${mmss(b.time)}`
        : 'Beat the clock: answer as many as you can, fast.';
    };
    showBest();
    const tick = () => {
      clock.textContent = mmss((performance.now() - t0) / 1000);
      timer = requestAnimationFrame(tick);
    };
    const start = () => {
      n = ok = wrongs = 0;
      t0 = performance.now();
      cancelAnimationFrame(timer);
      tick();
      startB.hidden = true;
      next();
    };
    const finish = () => {
      cancelAnimationFrame(timer);
      const secs = (performance.now() - t0) / 1000;
      const b = best();
      const record = !b || ok > b.score || (ok === b.score && secs < b.time);
      if (record) store(o.key, { score: ok, time: Math.round(secs) });
      area.innerHTML = '';
      qEl.textContent =
        `Done: ${ok} of ${o.rounds || 8} right in ${mmss(secs)}.` + (record ? ' New personal best!' : '');
      fb.textContent = '';
      fx().win(20 + ok * 10, 'Challenge complete' + (record ? ': new best!' : ''), box);
      startB.hidden = false;
      startB.textContent = '↻ Play again';
      showBest();
    };
    const answer = (good, el2) => {
      if (good) ok++;
      else wrongs++;
      fx().answer(good, el2, 10);
      fb.textContent = (good ? 'Correct. ' : 'Not quite. ') + (cur.explain || '');
      fb.className = 'qfb ' + (good ? 'ok' : 'bad');
      score.textContent = ok + ' ✓';
      area.querySelectorAll('button, input').forEach(x => (x.disabled = true));
      const nx = button(
        n >= (o.rounds || 8) ? 'See my result' : 'Next ▶',
        () => (n >= (o.rounds || 8) ? finish() : next()),
        {
          class: 'primary'
        }
      );
      area.append(nx);
      nx.focus({ preventScroll: true });
    };
    const next = () => {
      n++;
      cur = o.gen();
      fb.textContent = '';
      area.innerHTML = '';
      qEl.textContent = `${n}/${o.rounds || 8}  ${cur.q}`;
      if (cur.choices) {
        const wrap = el('div', { class: 'drill-choices' });
        cur.choices.forEach((c, i) => wrap.append(button(c, e => answer(i === cur.a, e.currentTarget))));
        area.append(wrap);
        wrap.querySelector('button').focus({ preventScroll: true });
      } else {
        const inp = el('input', {
          type: 'number',
          step: 'any',
          'aria-label': 'Your answer' + (cur.unit ? ' in ' + cur.unit : ''),
          class: 'drill-in'
        });
        const go = () => {
          const v = parseFloat(inp.value);
          if (isNaN(v)) return (fb.textContent = 'Type a number first.');
          const tol = cur.tol ?? 0.03;
          answer(Math.abs(v - cur.a) <= Math.max(Math.abs(cur.a) * tol, cur.abs || 0), inp);
          if (!(Math.abs(v - cur.a) <= Math.max(Math.abs(cur.a) * tol, cur.abs || 0)))
            fb.textContent =
              'Not quite: the answer is ' +
              fmtN(cur.a) +
              (cur.unit ? ' ' + cur.unit : '') +
              '. ' +
              (cur.explain || '');
        };
        inp.onkeydown = e => e.key === 'Enter' && go();
        area.append(
          el(
            'div',
            { class: 'row' },
            inp,
            cur.unit ? el('span', { class: 'mono', text: cur.unit }) : '',
            button('Check', go, { class: 'primary' })
          )
        );
        inp.focus({ preventScroll: true });
      }
    };
    return box;
  };
  const fmtN = v => (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : +v.toFixed(2) + '');

  /* ---------- put-in-order game ---------- */
  const order = o => {
    // o: { key, title, steps: [...in correct order] }
    const box = el('section', { class: 'drill order', 'aria-label': o.title });
    const clock = el('span', { class: 'st-clock mono', text: '0:00', 'aria-hidden': 'true' });
    box.append(el('div', { class: 'drill-head' }, el('h4', { text: o.title }), clock));
    const bestP = el('p', { class: 'small st-best' });
    const list = el('ol', { class: 'order-list' });
    const fb = el('p', { class: 'qfb', 'aria-live': 'polite' });
    let items = [],
      t0 = 0,
      timer = 0,
      tries = 0;
    const showBest = () => {
      const b = load()[o.key];
      bestP.textContent = b
        ? 'Your best: ' + mmss(b.time) + (b.tries ? ', ' + b.tries + ' extra tries' : ', first try')
        : 'Put the steps in order. Use ▲ ▼ to move a step.';
    };
    const render = () => {
      list.innerHTML = '';
      items.forEach((s, i) => {
        const li = el(
          'li',
          {},
          el('span', { class: 'order-t', text: s }),
          button('▲', () => move(i, -1), { 'aria-label': 'Move up: ' + s, disabled: i === 0 }),
          button('▼', () => move(i, 1), { 'aria-label': 'Move down: ' + s, disabled: i === items.length - 1 })
        );
        list.append(li);
      });
    };
    const move = (i, d) => {
      const j = i + d;
      if (j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
      fx().sound('click');
      render();
      const b = list.children[j] && list.children[j].querySelectorAll('button')[d < 0 ? 0 : 1];
      b && !b.disabled && b.focus();
    };
    const reset = () => {
      do items = shuffle(o.steps);
      while (items.join() === o.steps.join());
      tries = 0;
      t0 = performance.now();
      cancelAnimationFrame(timer);
      const tick = () => {
        clock.textContent = mmss((performance.now() - t0) / 1000);
        timer = requestAnimationFrame(tick);
      };
      tick();
      fb.textContent = '';
      render();
    };
    const check = () => {
      let right = 0;
      [...list.children].forEach((li, i) => {
        const good = items[i] === o.steps[i];
        if (good) right++;
        li.className = good ? 'ok' : 'bad';
      });
      if (right === o.steps.length) {
        cancelAnimationFrame(timer);
        const secs = (performance.now() - t0) / 1000;
        const b = load()[o.key];
        if (!b || secs < b.time) store(o.key, { time: Math.round(secs), tries });
        fb.textContent = 'All in order in ' + mmss(secs) + '!';
        fb.className = 'qfb ok';
        fx().win(Math.max(30, 90 - tries * 15), 'Sequence correct!', box);
        showBest();
      } else {
        tries++;
        fb.textContent = right + ' of ' + o.steps.length + ' in the right place. Keep going.';
        fb.className = 'qfb bad';
        fx().answer(false, list);
      }
    };
    showBest();
    box.append(
      bestP,
      list,
      el(
        'div',
        { class: 'row' },
        button('Check order', check, { class: 'primary' }),
        button('Shuffle', reset)
      ),
      fb
    );
    reset();
    return box;
  };

  const kv = rows =>
    el(
      'div',
      { class: 'ind-kv' },
      rows.map(([k, v, cls]) =>
        el(
          'div',
          { class: 'ind-kv-row ' + (cls || '') },
          el('span', { text: k }),
          el('b', { class: 'mono', text: v })
        )
      )
    );
  const select = (label, opts, val, on) => {
    const s = el(
      'select',
      {},
      opts.map(([v, t]) => el('option', { value: v, text: t }))
    );
    s.value = val;
    s.onchange = () => on(s.value);
    return PLCLabs.field(label, s);
  };
  return { drill, order, kv, select, load, store, fx, mmss, pick, shuffle, fmtN };
})();

(() => {
  const { register, el, button, segmented, range, note } = PLCLabs;
  const { drill, order, kv, select, pick, shuffle, fmtN } = IndKit;

  /* ======================================================== NEC tables (selected rows, 2023 NEC) */
  const HP = [
    '1/2',
    '3/4',
    '1',
    '1-1/2',
    '2',
    '3',
    '5',
    '7-1/2',
    '10',
    '15',
    '20',
    '25',
    '30',
    '40',
    '50',
    '60',
    '75',
    '100',
    '125',
    '150',
    '200'
  ];
  // Table 430.250, three-phase induction motors
  const FLC = {
    208: [
      2.4, 3.5, 4.6, 6.6, 7.5, 10.6, 16.7, 24.2, 30.8, 46.2, 59.4, 74.8, 88, 114, 143, 169, 211, 273, 343,
      396, 528
    ],
    230: [2.2, 3.2, 4.2, 6.0, 6.8, 9.6, 15.2, 22, 28, 42, 54, 68, 80, 104, 130, 154, 192, 248, 312, 360, 480],
    460: [1.1, 1.6, 2.1, 3.0, 3.4, 4.8, 7.6, 11, 14, 21, 27, 34, 40, 52, 65, 77, 96, 124, 156, 180, 240]
  };
  // Table 310.16 copper
  const SIZES = [
    '14',
    '12',
    '10',
    '8',
    '6',
    '4',
    '3',
    '2',
    '1',
    '1/0',
    '2/0',
    '3/0',
    '4/0',
    '250',
    '300',
    '350',
    '400',
    '500',
    '600'
  ];
  const A60 = [15, 20, 30, 40, 55, 70, 85, 95, 110, 125, 145, 165, 195, 215, 240, 260, 280, 320, 350];
  const A75 = [20, 25, 35, 50, 65, 85, 100, 115, 130, 150, 175, 200, 230, 255, 285, 310, 335, 380, 420];
  const A90 = [25, 30, 40, 55, 75, 95, 115, 130, 145, 170, 195, 225, 260, 290, 320, 350, 380, 430, 475];
  const sizeName = i => (i < 9 ? SIZES[i] + ' AWG' : i < 13 ? SIZES[i] : SIZES[i] + ' kcmil');
  // 240.6(A) standard ampere ratings
  const STD = [
    15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250, 300, 350, 400,
    450, 500, 600, 700, 800, 1000, 1200, 1600, 2000, 2500, 3000, 4000, 5000, 6000
  ];
  const nextStd = a => STD.find(s => s >= a - 1e-9) || STD[STD.length - 1];
  const OCPD = {
    itb: ['Inverse-time breaker', 2.5],
    de: ['Dual-element (time-delay) fuse', 1.75],
    ntd: ['Non-time-delay fuse', 3.0],
    inst: ['Instantaneous-trip breaker', 8.0]
  };
  const motor = (hpI, v, type, sf115, fla) => {
    const flc = FLC[v][hpI];
    const cond = flc * 1.25;
    const ci = A75.findIndex(a => a >= cond);
    const ocMax = flc * OCPD[type][1];
    const oc = nextStd(ocMax);
    const ol = fla * (sf115 ? 1.25 : 1.15);
    return { flc, cond, ci, ocMax, oc, ol, disc: flc * 1.15 };
  };

  /* ======================================================== 1. one-line hunt */
  const SYMS = [
    ['util', 'Utility source'],
    ['meter', 'Revenue meter'],
    ['ct', 'Current transformer'],
    ['relay', 'Protective relay (51)'],
    ['main', 'Main circuit breaker'],
    ['xfmr', 'Transformer'],
    ['bus', 'Bus'],
    ['disc', 'Disconnect switch'],
    ['fuse', 'Fuse'],
    ['motor', 'Motor'],
    ['vfd', 'Variable-frequency drive'],
    ['gen', 'Generator'],
    ['ats', 'Automatic transfer switch'],
    ['cap', 'Capacitor bank'],
    ['panel', 'Panelboard']
  ];
  const oneLineSVG = () => `
<svg viewBox="0 0 760 560" class="ind-svg oneline" role="group" aria-label="Plant one-line diagram">
  <defs><style>.ol{stroke:#e9e2d5;stroke-width:3;fill:none}.olt{fill:#cfc8bb;font:13px 'Barlow Condensed',sans-serif}.olb{fill:#ffcc00;font:700 12px 'JetBrains Mono',monospace}</style></defs>
  <g data-sym="util" tabindex="0"><circle cx="380" cy="34" r="22" class="ol"/><path d="M366 34q7-12 14 0t14 0" class="ol"/><text x="410" y="30" class="olt">13.8 kV utility</text></g>
  <path d="M380 56v26" class="ol"/>
  <g data-sym="meter" tabindex="0"><circle cx="380" cy="96" r="14" class="ol"/><text x="374" y="101" class="olb">M</text></g>
  <path d="M380 110v20" class="ol"/>
  <g data-sym="ct" tabindex="0"><circle cx="380" cy="140" r="9" class="ol"/><path d="M389 140h40" class="ol" stroke-dasharray="4 3"/></g>
  <g data-sym="relay" tabindex="0"><rect x="430" y="126" width="34" height="28" class="ol"/><text x="437" y="145" class="olb">51</text></g>
  <path d="M380 149v21" class="ol"/>
  <g data-sym="main" tabindex="0"><rect x="366" y="170" width="28" height="28" class="ol"/><text x="402" y="190" class="olt">Main 600 A</text></g>
  <path d="M380 198v14" class="ol"/>
  <g data-sym="xfmr" tabindex="0"><circle cx="380" cy="228" r="16" class="ol"/><circle cx="380" cy="252" r="16" class="ol"/><text x="402" y="244" class="olt">2000 kVA 13.8 kV–480Y/277 V 5.75 %Z</text></g>
  <path d="M380 268v22" class="ol"/>
  <g data-sym="bus" tabindex="0"><path d="M90 296h600" stroke="#e9e2d5" stroke-width="7"/><text x="610" y="288" class="olt">480 V bus 3000 A</text></g>
  <path d="M140 296v36" class="ol"/><g data-sym="disc" tabindex="0"><path d="M140 332l18-18M140 348v-6" class="ol"/><circle cx="140" cy="332" r="3" fill="#e9e2d5"/></g>
  <path d="M140 348v14" class="ol"/><g data-sym="fuse" tabindex="0"><rect x="132" y="362" width="16" height="30" rx="6" class="ol"/><path d="M140 362v30" class="ol"/></g>
  <path d="M140 392v40" class="ol"/><g data-sym="motor" tabindex="0"><circle cx="140" cy="452" r="20" class="ol"/><text x="133" y="458" class="olb">M</text><text x="110" y="492" class="olt">Well pump 200 hp</text></g>
  <path d="M290 296v40" class="ol"/><rect x="276" y="336" width="28" height="28" class="ol"/><path d="M290 364v20" class="ol"/>
  <g data-sym="vfd" tabindex="0"><rect x="266" y="384" width="48" height="40" class="ol"/><path d="M272 414l36-24" class="ol"/><text x="276" y="400" class="olt">~</text><text x="296" y="420" class="olt">~</text></g>
  <path d="M290 424v16" class="ol"/><circle cx="290" cy="458" r="18" class="ol"/><text x="283" y="464" class="olb">M</text><text x="262" y="496" class="olt">Fan 50 hp</text>
  <path d="M440 296v40" class="ol"/><rect x="426" y="336" width="28" height="28" class="ol"/><path d="M440 364v20" class="ol"/>
  <g data-sym="ats" tabindex="0"><path d="M420 384h40v40h-40z" class="ol"/><path d="M440 424v-12l14-16" class="ol"/><text x="425" y="404" class="olb">ATS</text></g>
  <path d="M460 404h50" class="ol"/><g data-sym="gen" tabindex="0"><circle cx="530" cy="404" r="20" class="ol"/><text x="524" y="410" class="olb">G</text><text x="505" y="442" class="olt">Standby 500 kW</text></g>
  <path d="M440 424v26" class="ol"/><g data-sym="panel" tabindex="0"><rect x="412" y="450" width="56" height="44" class="ol"/><path d="M420 462h40M420 472h40M420 482h40" class="ol"/><text x="404" y="512" class="olt">Panel EM-1</text></g>
  <path d="M620 296v40" class="ol"/><rect x="606" y="336" width="28" height="28" class="ol"/><path d="M620 364v26" class="ol"/>
  <g data-sym="cap" tabindex="0"><path d="M600 390h40M600 402h40" class="ol" stroke-width="4"/><path d="M620 402v20M608 422h24M612 428h16M616 434h8" class="ol"/><text x="586" y="456" class="olt">PF correction 300 kvar</text></g>
</svg>`;
  register('ind-oneline', {
    title: 'One-line symbol hunt',
    mount(panel) {
      const grid = el('div', { class: 'lab-grid ind-grid' });
      const fig = el('div', { class: 'ind-fig', html: oneLineSVG() });
      const side = el('div', { class: 'side' });
      grid.append(fig, side);
      panel.append(grid);
      const info = el('p', {
        class: 'lab-note',
        'aria-live': 'polite',
        text: 'Explore: click any symbol to name it. Then play the hunt.'
      });
      const syms = [...fig.querySelectorAll('[data-sym]')];
      syms.forEach((g, i) => {
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', 'Symbol ' + (i + 1));
      });
      let target = null,
        n = 0,
        ok = 0,
        t0 = 0;
      const prompt = el('p', { class: 'drill-q', 'aria-live': 'polite' });
      const clock = el('span', { class: 'st-clock mono', text: '0:00' });
      let raf = 0;
      const nextT = () => {
        n++;
        target = pick(SYMS);
        prompt.textContent = n + '/10  Find the ' + target[1].toLowerCase();
      };
      const hit = g => {
        const id = g.dataset.sym;
        const name = SYMS.find(s => s[0] === id)[1];
        g.classList.remove('hit-ok', 'hit-bad');
        void g.getBBox();
        if (!target) {
          info.textContent = name;
          g.classList.add('hit-ok');
          IndKit.fx().sound('click');
          return;
        }
        const good = id === target[0];
        if (good) ok++;
        g.classList.add(good ? 'hit-ok' : 'hit-bad');
        IndKit.fx().answer(good, g, 10);
        info.textContent = good ? 'Yes: ' + name : 'That is the ' + name.toLowerCase() + '.';
        if (n >= 10) {
          cancelAnimationFrame(raf);
          const secs = (performance.now() - t0) / 1000;
          const b = IndKit.load()['oneline'];
          if (!b || ok > b.score || (ok === b.score && secs < b.time))
            IndKit.store('oneline', { score: ok, time: Math.round(secs) });
          prompt.textContent = `Done: ${ok}/10 in ${IndKit.mmss(secs)}.`;
          IndKit.fx().win(20 + ok * 8, 'Symbol hunt complete', fig);
          target = null;
        } else nextT();
      };
      syms.forEach(g => {
        g.addEventListener('click', () => hit(g));
        g.addEventListener(
          'keydown',
          e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), hit(g))
        );
      });
      const b = IndKit.load()['oneline'];
      side.append(
        el('h4', { text: 'Symbol hunt' }),
        el('p', {
          class: 'small st-best',
          text: b
            ? 'Your best: ' + b.score + '/10 in ' + IndKit.mmss(b.time)
            : '10 symbols, against the clock.'
        }),
        el('div', { class: 'row' }, clock),
        prompt,
        button(
          '▶ Start the hunt',
          () => {
            n = ok = 0;
            t0 = performance.now();
            cancelAnimationFrame(raf);
            const tick = () => {
              clock.textContent = IndKit.mmss((performance.now() - t0) / 1000);
              raf = requestAnimationFrame(tick);
            };
            tick();
            nextT();
          },
          { class: 'primary big' }
        ),
        info,
        el('p', {
          class: 'small',
          text: "Read the ratings too: the transformer's 5.75 %Z sets the fault current on the 480 V bus (about 46 kA with an unlimited source)."
        })
      );
      return () => cancelAnimationFrame(raf);
    }
  });

  /* ======================================================== 2. motor circuit calculator */
  register('ind-motor', {
    title: 'Motor branch circuit calculator (NEC 430)',
    mount(panel) {
      const st = { hp: 14, v: 460, type: 'itb', sf: true, fla: null };
      const out = el('div', { class: 'ind-out' });
      const bars = el('div', { class: 'ind-bars', 'aria-hidden': 'true' });
      const flaIn = el('input', { type: 'number', step: '0.1', min: '0' });
      const calc = () => {
        const flc = FLC[st.v][st.hp];
        if (st.fla === null) flaIn.value = (flc * 0.95).toFixed(1);
        const fla = parseFloat(flaIn.value) || flc;
        const r = motor(st.hp, st.v, st.type, st.sf, fla);
        out.innerHTML = '';
        out.append(
          kv([
            ['1 · Full-load current (Table 430.250)', r.flc + ' A'],
            [
              '2 · Conductors: 125 % × FLC',
              fmtN(r.cond) +
                ' A → ' +
                (r.ci >= 0 ? sizeName(r.ci) + ' Cu 75 °C (' + A75[r.ci] + ' A)' : 'parallel sets')
            ],
            [
              '3 · ' + OCPD[st.type][0] + ': ' + OCPD[st.type][1] * 100 + ' % × FLC',
              fmtN(r.ocMax) + ' A → ' + r.oc + ' A (next standard size)',
              'hot'
            ],
            [
              '4 · Overloads: ' + (st.sf ? '125' : '115') + ' % × nameplate ' + fla + ' A',
              'max ' + fmtN(r.ol) + ' A'
            ],
            ['5 · Disconnect: at least 115 % × FLC', fmtN(r.disc) + ' A']
          ])
        );
        const max = r.oc;
        bars.innerHTML = [
          ['FLC', r.flc, '#cfc8bb'],
          ['Overload', r.ol, '#43e37f'],
          ['Conductor', r.ci >= 0 ? A75[r.ci] : r.cond, '#ffcc00'],
          ['Breaker / fuse', r.oc, '#ff6b1a']
        ]
          .map(
            ([t, v, c]) =>
              `<div class="ind-bar"><span>${t}</span><i style="width:${Math.min(100, (v / max) * 100)}%;background:${c}"></i><b>${fmtN(v)} A</b></div>`
          )
          .join('');
      };
      flaIn.oninput = () => ((st.fla = parseFloat(flaIn.value)), calc());
      const ctrls = el(
        'div',
        { class: 'side' },
        IndKit.select(
          'Motor horsepower',
          HP.map((h, i) => [i, h + ' hp']),
          st.hp,
          v => ((st.hp = +v), (st.fla = null), calc())
        ),
        segmented(
          'Voltage (three-phase)',
          [
            [208, '208 V'],
            [230, '230 V'],
            [460, '460 V']
          ],
          460,
          v => ((st.v = v), (st.fla = null), calc())
        ),
        IndKit.select(
          'Short-circuit protection',
          Object.entries(OCPD).map(([k, [t]]) => [k, t]),
          'itb',
          v => ((st.type = v), calc())
        ),
        segmented(
          'Service factor',
          [
            [true, '1.15 or more'],
            [false, '1.0']
          ],
          true,
          v => ((st.sf = v), calc())
        ),
        PLCLabs.field('Nameplate FLA (A)', flaIn)
      );
      const grid = el('div', { class: 'lab-grid ind-grid' }, el('div', {}, out, bars), ctrls);
      panel.append(
        grid,
        note(
          '',
          'Why is the breaker bigger than the wire? The overload relay protects the conductors against overload; the breaker only has to clear short circuits and ground faults and let the motor start (Article 430, Part IV).'
        ),
        drill({
          key: 'nec430',
          title: 'Challenge: size it',
          rounds: 8,
          gen: () => {
            const i = 6 + Math.floor(Math.random() * 15),
              v = pick([208, 230, 460]),
              type = pick(['itb', 'itb', 'de', 'ntd']);
            const r = motor(i, v, type, true, FLC[v][i]);
            const kind = pick(['flc', 'cond', 'oc', 'oc']);
            if (kind === 'flc')
              return {
                q: `Table FLC of a ${HP[i]} hp, ${v} V three-phase motor?`,
                a: r.flc,
                unit: 'A',
                tol: 0.001,
                explain: 'Table 430.250.'
              };
            if (kind === 'cond') {
              const choices = shuffle(
                [
                  r.ci,
                  Math.max(0, r.ci - 1),
                  Math.min(SIZES.length - 1, r.ci + 1),
                  Math.max(0, r.ci - 2)
                ].filter((x, k, a) => a.indexOf(x) === k)
              ).slice(0, 4);
              return {
                q: `Smallest 75 °C copper conductor for a ${HP[i]} hp, ${v} V motor (FLC ${r.flc} A)?`,
                choices: choices.map(sizeName),
                a: choices.indexOf(r.ci),
                explain: `${r.flc} × 1.25 = ${fmtN(r.cond)} A → ${sizeName(r.ci)} (${A75[r.ci]} A).`
              };
            }
            return {
              q: `Largest ${OCPD[type][0].toLowerCase()} for a ${HP[i]} hp, ${v} V motor (FLC ${r.flc} A), using the next standard size up?`,
              a: r.oc,
              unit: 'A',
              tol: 0.001,
              explain: `${r.flc} × ${OCPD[type][1] * 100} % = ${fmtN(r.ocMax)} A → ${r.oc} A.`
            };
          }
        })
      );
      calc();
    }
  });

  /* ======================================================== 3. ampacity and conduit fill */
  const CORR75 = [
    [30, 1],
    [35, 0.94],
    [40, 0.88],
    [45, 0.82],
    [50, 0.75],
    [55, 0.67]
  ];
  const CORR90 = [
    [30, 1],
    [35, 0.96],
    [40, 0.91],
    [45, 0.87],
    [50, 0.82],
    [55, 0.76]
  ];
  const corr = (t, tab) => (tab.find(([m]) => t <= m) || tab[tab.length - 1])[1];
  const adj = n =>
    n <= 3 ? 1 : n <= 6 ? 0.8 : n <= 9 ? 0.7 : n <= 20 ? 0.5 : n <= 30 ? 0.45 : n <= 40 ? 0.4 : 0.35;
  // Chapter 9 Table 5: THHN/THWN-2 approximate areas (in²); Table 4: EMT total area (in²)
  const AREA = [
    0.0097, 0.0133, 0.0211, 0.0366, 0.0507, 0.0824, 0.0973, 0.1158, 0.1562, 0.1855, 0.2223, 0.2679, 0.3237,
    0.397, 0.4608, 0.5242, 0.5863, 0.7073, 0.8676
  ];
  const EMT = [
    ['1/2', 0.304],
    ['3/4', 0.533],
    ['1', 0.864],
    ['1-1/4', 1.496],
    ['1-1/2', 2.036],
    ['2', 3.356],
    ['2-1/2', 5.858],
    ['3', 8.846],
    ['3-1/2', 11.545],
    ['4', 14.753]
  ];
  const derated = (i, amb, n) => Math.min(A90[i] * corr(amb, CORR90) * adj(n), A75[i]);
  register('ind-wire', {
    title: 'Ampacity and conduit fill',
    mount(panel) {
      const st = { load: 100, amb: 40, n: 6, size: null };
      const out = el('div', { class: 'ind-out' });
      const fig = el('div', { class: 'ind-fig conduit' });
      const calc = () => {
        const i = A75.findIndex((_, k) => derated(k, st.amb, st.n) >= st.load);
        const sz = i < 0 ? SIZES.length - 1 : i;
        const area = AREA[sz] * st.n;
        const ti = EMT.findIndex(([, a]) => area <= a * 0.4);
        const t = ti < 0 ? EMT.length - 1 : ti;
        const fill = area / EMT[t][1];
        out.innerHTML = '';
        out.append(
          kv([
            ['THHN 90 °C ampacity of ' + sizeName(sz), A90[sz] + ' A'],
            ['× ambient correction (' + st.amb + ' °C)', corr(st.amb, CORR90)],
            ['× adjustment (' + st.n + ' current-carrying)', adj(st.n)],
            [
              '= derated (limited to 75 °C column ' + A75[sz] + ' A)',
              fmtN(derated(sz, st.amb, st.n)) + ' A',
              'hot'
            ],
            [
              'Smallest conductor for ' + st.load + ' A',
              i < 0 ? 'too big for one set: use parallel sets' : sizeName(sz),
              'hot'
            ],
            ['Conductor area × ' + st.n, area.toFixed(3) + ' in²'],
            ['Smallest EMT at 40 % fill', EMT[t][0] + ' in (' + Math.round(fill * 100) + ' % full)']
          ])
        );
        // conduit cross-section
        const R = 120,
          r = Math.sqrt(AREA[sz] / EMT[t][1]) * R;
        const pts = [];
        let ring = 0;
        while (pts.length < st.n && ring < 12) {
          const rad = ring === 0 ? 0 : ring * r * 2;
          const cnt = ring === 0 ? 1 : Math.floor((2 * Math.PI * rad) / (2 * r));
          for (let k = 0; k < cnt && pts.length < st.n; k++) {
            const a = (k / cnt) * Math.PI * 2 + ring;
            if (rad + r <= R) pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
          }
          ring++;
        }
        const colors = ['#2a2622', '#ff3b30', '#2a2622', '#ffcc00', '#e9e2d5', '#43e37f'];
        fig.innerHTML = `<svg viewBox="-140 -140 280 300" class="ind-svg" role="img" aria-label="Conduit cross-section: ${st.n} conductors fill ${Math.round(fill * 100)} percent of ${EMT[t][0]} inch EMT">
          <circle r="${R + 8}" fill="#8a8f8c"/><circle r="${R}" fill="#15130f"/>
          ${pts.map(([x, y], k) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.96).toFixed(1)}" fill="${colors[k % colors.length]}" stroke="#000" stroke-width="1"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.55).toFixed(1)}" fill="#c47a45"/>`).join('')}
          <text x="0" y="150" text-anchor="middle" fill="${fill > 0.4 ? '#ff5a4a' : '#43e37f'}" font-family="JetBrains Mono" font-size="16" font-weight="700">${Math.round(fill * 100)} % fill (max 40 %)</text></svg>`;
      };
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, fig, out),
          el(
            'div',
            { class: 'side' },
            range(
              'Load current',
              10,
              400,
              st.load,
              5,
              v => ((st.load = v), calc()),
              v => v + ' A'
            ),
            range(
              'Ambient temperature',
              30,
              55,
              st.amb,
              5,
              v => ((st.amb = v), calc()),
              v => v + ' °C'
            ),
            range('Current-carrying conductors in the conduit', 3, 24, st.n, 1, v => ((st.n = v), calc()))
          )
        ),
        drill({
          key: 'ampacity',
          title: 'Challenge: derate it',
          rounds: 8,
          gen: () => {
            const k = pick([2, 3, 4, 5, 6, 9, 12, 13]),
              amb = pick([30, 35, 40, 45, 50]),
              n = pick([3, 4, 6, 7, 9, 12]);
            const kind = pick(['adj', 'der', 'der']);
            if (kind === 'adj')
              return {
                q: `Adjustment factor for ${n} current-carrying conductors in one raceway (as a decimal)?`,
                a: adj(n),
                tol: 0.001,
                explain: '310.15(C)(1): 4–6 0.8, 7–9 0.7, 10–20 0.5.'
              };
            const v = A90[k] * corr(amb, CORR90) * adj(n);
            return {
              q: `${sizeName(k)} THHN (90 °C = ${A90[k]} A) at ${amb} °C with ${n} current-carrying conductors: derated ampacity before the 75 °C check?`,
              a: v,
              unit: 'A',
              tol: 0.02,
              explain: `${A90[k]} × ${corr(amb, CORR90)} × ${adj(n)} = ${fmtN(v)} A.`
            };
          }
        })
      );
      calc();
    }
  });

  /* ======================================================== 4. transformers */
  const KVA = [15, 30, 45, 75, 112.5, 150, 225, 300, 500, 750, 1000, 1500, 2000, 2500];
  register('ind-xfmr', {
    title: 'Transformer sizing and delta-wye phasors',
    mount(panel) {
      const st = { kva: 75, vp: 480, vs: 208, z: 5 };
      const out = el('div', { class: 'ind-out' });
      const cv = el('canvas', {
        width: 560,
        height: 280,
        class: 'ind-canvas',
        role: 'img',
        'aria-label': 'Rotating phasors: the wye secondary lags the delta primary by 30 degrees'
      });
      const calc = () => {
        const ip = (st.kva * 1000) / (1.732 * st.vp),
          is = (st.kva * 1000) / (1.732 * st.vs);
        const ifault = is / (st.z / 100);
        out.innerHTML = '';
        out.append(
          kv([
            ['Primary full-load current', fmtN(ip) + ' A'],
            ['Secondary full-load current', fmtN(is) + ' A'],
            ['Secondary fault current (unlimited source)', fmtN(ifault) + ' A', 'hot'],
            ['Primary-only protection, 125 %', fmtN(ip * 1.25) + ' A → ' + nextStd(ip * 1.25) + ' A'],
            ['With secondary protection: primary 250 %', fmtN(ip * 2.5) + ' A max'],
            ['Secondary protection, 125 %', fmtN(is * 1.25) + ' A → ' + nextStd(is * 1.25) + ' A']
          ])
        );
      };
      let raf = 0,
        a = 0;
      const draw = () => {
        const g = cv.getContext('2d'),
          w = cv.width,
          h = cv.height;
        g.fillStyle = '#0b0d0a';
        g.fillRect(0, 0, w, h);
        const ph = (cx, label, shift, cols) => {
          g.fillStyle = '#cfc8bb';
          g.font = "700 14px 'Barlow Condensed', sans-serif";
          g.fillText(label, cx - 50, 24);
          ['A', 'B', 'C'].forEach((p, k) => {
            const ang = a - (k * 2 * Math.PI) / 3 + shift;
            const x = cx + Math.cos(ang) * 95,
              y = 150 - Math.sin(ang) * 95;
            g.strokeStyle = cols[k];
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(cx, 150);
            g.lineTo(x, y);
            g.stroke();
            g.fillStyle = cols[k];
            g.fillText(p, x + 6, y);
          });
          g.strokeStyle = '#3d3832';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(cx, 150);
          g.lineTo(cx + 110, 150);
          g.stroke();
        };
        ph(140, 'Primary (delta) ' + st.vp + ' V', 0, ['#ff6b1a', '#ffcc00', '#e9e2d5']);
        ph(420, 'Secondary (wye) ' + st.vs + ' V: 30° behind', -Math.PI / 6, [
          '#ff6b1a',
          '#ffcc00',
          '#e9e2d5'
        ]);
        if (!Gfx3D.reducedMotion()) a += 0.01;
        raf = requestAnimationFrame(draw);
      };
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, el('div', { class: 'st-chart-wrap' }, cv), out),
          el(
            'div',
            { class: 'side' },
            IndKit.select(
              'Rating',
              KVA.map(k => [k, k + ' kVA']),
              75,
              v => ((st.kva = +v), calc())
            ),
            segmented(
              'Primary voltage',
              [
                [480, '480 V'],
                [4160, '4160 V'],
                [13800, '13.8 kV']
              ],
              480,
              v => ((st.vp = v), calc())
            ),
            segmented(
              'Secondary voltage',
              [
                [208, '208Y/120 V'],
                [480, '480Y/277 V']
              ],
              208,
              v => ((st.vs = v), calc())
            ),
            range(
              'Impedance',
              2,
              8,
              st.z,
              0.25,
              v => ((st.z = v), calc()),
              v => v + ' %Z'
            )
          )
        ),
        drill({
          key: 'xfmr',
          title: 'Challenge: transformer currents',
          rounds: 8,
          gen: () => {
            const kva = pick([45, 75, 112.5, 150, 225, 300, 500, 750, 1000]),
              v = pick([208, 480]),
              z = pick([3, 4, 5, 5.75, 6]);
            const i = (kva * 1000) / (1.732 * v);
            return pick([
              {
                q: `Full-load current of a ${kva} kVA, ${v} V three-phase secondary?`,
                a: i,
                unit: 'A',
                explain: `${kva} × 1000 ÷ (1.732 × ${v}) = ${fmtN(i)} A.`
              },
              {
                q: `A ${kva} kVA, ${v} V, ${z} %Z transformer: secondary fault current with an unlimited source?`,
                a: i / (z / 100),
                unit: 'A',
                tol: 0.04,
                explain: `${fmtN(i)} A ÷ ${z / 100} = ${fmtN(i / (z / 100))} A.`
              }
            ]);
          }
        })
      );
      calc();
      draw();
      return () => cancelAnimationFrame(raf);
    }
  });

  /* ======================================================== 5. system grounding */
  register('ind-ground', {
    title: 'Ground faults on solid, ungrounded and HRG systems',
    mount(panel) {
      const st = { sys: 'hrg', fault: -1, pulser: false, feeder: 1 + Math.floor(Math.random() * 4) };
      const fig = el('div', { class: 'ind-fig' });
      const out = el('div', { class: 'ind-out', 'aria-live': 'polite' });
      const clampRow = el('div', { class: 'row clamp-row' });
      const calc = () => {
        const V = 480,
          VLN = 277;
        // phase-to-ground voltages
        let vg = [VLN, VLN, VLN],
          ig = 0,
          status = 'Normal: no ground fault.';
        let tripped = false;
        if (st.fault >= 0) {
          if (st.sys === 'solid') {
            tripped = true;
            vg = [0, 0, 0];
            ig = 20000;
            status =
              'Bolted ground fault: about 20 kA flows back on the equipment grounding conductor and the breaker trips in a few cycles. The feeder is off.';
          } else {
            vg = [0, 1, 2].map(k => (k === st.fault ? 0 : V));
            ig = st.sys === 'hrg' ? 5 : 1.5;
            status =
              st.sys === 'hrg'
                ? 'The neutral resistor limits the fault to about 5 A. The system keeps running and the HRG alarm is on. Find and fix the fault soon: a second fault on another phase is a short circuit.'
                : 'Ungrounded: only a tiny charging current flows. Everything keeps running, but the two healthy phases are now at full 480 V to ground. Watch the detector lamps.';
          }
        }
        // ground-detector lamps (one per phase, phase to ground): brightness ~ V²
        const lamp = v => Math.min(1, (v / VLN) ** 2 / 3);
        const cols = ['#ff6b1a', '#ffcc00', '#e9e2d5'];
        const cx = 170,
          cy = 150,
          r = 90;
        const P = [0, 1, 2].map(k => [
          cx + Math.cos(Math.PI / 2 - (k * 2 * Math.PI) / 3) * r,
          cy - Math.sin(Math.PI / 2 - (k * 2 * Math.PI) / 3) * r
        ]);
        const G = st.fault >= 0 && st.sys !== 'solid' ? P[st.fault] : [cx, cy];
        fig.innerHTML = `<svg viewBox="0 0 520 300" class="ind-svg" role="img" aria-label="Phasor diagram with the ground point and three detector lamps">
          <polygon points="${P.map(p => p.join(',')).join(' ')}" fill="none" stroke="#3d3832" stroke-width="2"/>
          ${P.map((p, k) => `<line x1="${G[0]}" y1="${G[1]}" x2="${p[0]}" y2="${p[1]}" stroke="${cols[k]}" stroke-width="4"/><text x="${p[0] + (k === 0 ? -6 : k === 1 ? 10 : -26)}" y="${p[1] + (k === 0 ? -10 : 18)}" fill="${cols[k]}" font-family="JetBrains Mono" font-size="14" font-weight="700">${'ABC'[k]} ${tripped ? 0 : Math.round(vg[k])} V</text>`).join('')}
          <circle cx="${G[0]}" cy="${G[1]}" r="9" fill="#43e37f"/><text x="${G[0] + 12}" y="${G[1] + 26}" fill="#43e37f" font-family="Barlow Condensed" font-size="15">ground</text>
          ${[0, 1, 2]
            .map(k => {
              const b = tripped ? 0 : lamp(vg[k]);
              return `<g transform="translate(${360 + k * 52},120)"><circle r="20" fill="rgba(255,214,90,${(0.12 + b * 0.88).toFixed(2)})" stroke="#000" stroke-width="2"/>${b > 0.2 ? `<circle r="34" fill="rgba(255,200,60,${(b * 0.25).toFixed(2)})"/>` : ''}<text y="48" text-anchor="middle" fill="#cfc8bb" font-family="Barlow Condensed" font-size="15">${'ABC'[k]}</text></g>`;
            })
            .join('')}
          <text x="360" y="60" fill="#cfc8bb" font-family="Barlow Condensed" font-size="15">Ground detector lamps</text>
          <text x="20" y="290" fill="#ffcc00" font-family="JetBrains Mono" font-size="14">Ground-fault current: ${ig >= 1000 ? (ig / 1000).toFixed(0) + ' kA' : ig + ' A'}</text></svg>`;
        out.innerHTML = '';
        out.append(el('p', { text: status }));
        clampRow.hidden = !(st.sys === 'hrg' && st.fault >= 0);
      };
      const clampBtns = [1, 2, 3, 4].map(f =>
        button('Clamp feeder ' + f, e => {
          const hitF = f === st.feeder;
          const read = st.pulser
            ? hitF
              ? 'pulsing 0 ↔ 5 A every 2 s'
              : 'steady 0 A'
            : hitF
              ? '5 A to ground'
              : '0 A';
          IndKit.fx().sound(hitF && st.pulser ? 'ok' : 'click');
          out.append(
            el('p', { class: 'mono small', text: 'Zero-sequence clamp on feeder ' + f + ': ' + read })
          );
          if (hitF && st.pulser) {
            IndKit.fx().win(60, 'Found the faulted feeder with the pulser!', e.currentTarget);
            st.feeder = 1 + Math.floor(Math.random() * 4);
          }
        })
      );
      clampRow.append(
        segmented(
          'HRG pulser',
          [
            [false, 'Pulser off'],
            [true, 'Pulser on']
          ],
          false,
          v => ((st.pulser = v), calc())
        ),
        ...clampBtns
      );
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, fig, out),
          el(
            'div',
            { class: 'side' },
            segmented(
              'System grounding',
              [
                ['solid', 'Solidly grounded wye'],
                ['ungrounded', 'Ungrounded delta'],
                ['hrg', 'High-resistance grounded']
              ],
              'hrg',
              v => ((st.sys = v), calc())
            ),
            segmented(
              'Ground fault',
              [
                [-1, 'None'],
                [0, 'Phase A'],
                [1, 'Phase B'],
                [2, 'Phase C']
              ],
              -1,
              v => ((st.fault = v), calc())
            ),
            el('h4', { text: 'Find the fault (HRG)' }),
            el('p', {
              class: 'small',
              text: 'With a fault on an HRG system, turn on the pulser and clamp each feeder: only the faulted feeder shows the pulsing current.'
            }),
            clampRow
          )
        )
      );
      calc();
    }
  });

  /* ======================================================== 6. coordination */
  register('ind-coord', {
    title: 'Time-current curves and selective coordination',
    mount(panel) {
      const st = { dnI: 100, dnInst: 10, upI: 400, upLt: 1, upSt: 4, upStd: 0.3, upInst: 0, fault: 22000 };
      const cv = el('canvas', {
        width: 640,
        height: 420,
        class: 'ind-canvas',
        role: 'img',
        'aria-label': 'Log-log time-current curves of the feeder and main breakers'
      });
      const verdict = el('p', { class: 'ind-verdict', 'aria-live': 'polite' });
      // trip time (s) of each breaker at current I
      const tDown = I => {
        const m = I / st.dnI;
        if (m < 1.05) return Infinity;
        if (I >= st.dnI * st.dnInst) return 0.02;
        return Math.min(1e4, 60 / (m * m - 1));
      };
      const tUp = I => {
        const pick2 = st.upI * st.upLt;
        const m = I / pick2;
        if (m < 1.05) return Infinity;
        if (st.upInst && I >= pick2 * st.upInst) return 0.03;
        if (I >= pick2 * st.upSt) return st.upStd;
        return Math.min(1e4, 120 / (m * m - 1));
      };
      const X = I => 60 + ((Math.log10(I) - 1) / 4) * 560,
        Y = t => 20 + ((2 - Math.log10(Math.max(0.01, Math.min(1e4, t)))) / 6) * 360;
      const draw = () => {
        const g = cv.getContext('2d');
        g.fillStyle = '#0b0d0a';
        g.fillRect(0, 0, cv.width, cv.height);
        g.strokeStyle = '#24211d';
        g.fillStyle = '#8a8276';
        g.font = '11px JetBrains Mono';
        for (let e = 1; e <= 5; e++) {
          g.beginPath();
          g.moveTo(X(10 ** e), 20);
          g.lineTo(X(10 ** e), 380);
          g.stroke();
          g.fillText(10 ** e >= 1000 ? 10 ** (e - 3) + 'k A' : 10 ** e + ' A', X(10 ** e) - 12, 396);
        }
        for (let e = -2; e <= 4; e++) {
          g.beginPath();
          g.moveTo(60, Y(10 ** e));
          g.lineTo(620, Y(10 ** e));
          g.stroke();
          g.fillText(10 ** e + ' s', 4, Y(10 ** e) + 4);
        }
        // overlap check
        let bad = null;
        for (let I = st.dnI * 1.06; I <= st.fault; I *= 1.03) {
          const d = tDown(I),
            u = tUp(I);
          if (u <= d * 1.0 + 0.01 && u !== Infinity) {
            bad = I;
            break;
          }
        }
        const curve = (f, col) => {
          g.strokeStyle = col;
          g.lineWidth = 3;
          g.beginPath();
          let started = false;
          for (let I = 10; I <= 1e5; I *= 1.02) {
            const t = f(I);
            if (t === Infinity) continue;
            const x = X(I),
              y = Y(t);
            started ? g.lineTo(x, y) : g.moveTo(x, y);
            started = true;
          }
          g.stroke();
        };
        curve(tDown, '#43e37f');
        curve(tUp, '#ff6b1a');
        g.strokeStyle = '#ffcc00';
        g.setLineDash([6, 5]);
        g.beginPath();
        g.moveTo(X(st.fault), 20);
        g.lineTo(X(st.fault), 380);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = '#ffcc00';
        g.fillText('fault ' + (st.fault / 1000).toFixed(0) + ' kA', X(st.fault) - 60, 34);
        g.fillStyle = '#43e37f';
        g.fillText('Feeder ' + st.dnI + ' A', 70, 40);
        g.fillStyle = '#ff6b1a';
        g.fillText('Main ' + st.upI + ' A', 70, 56);
        if (bad) {
          g.fillStyle = 'rgba(255,90,74,.25)';
          g.fillRect(X(bad), 20, X(st.fault) - X(bad), 360);
        }
        verdict.textContent = bad
          ? `Not selective: above about ${fmtN(bad)} A the main is as fast as the feeder, so a feeder fault could black out everything.`
          : 'Selective: for every fault up to the available current, only the feeder breaker trips.';
        verdict.className = 'ind-verdict ' + (bad ? 'bad' : 'ok');
        return !bad;
      };
      let wasOk = true; // only reward turning an overlap into a coordinated system
      const upd = () => {
        const ok = draw();
        if (ok && !wasOk) IndKit.fx().win(40, 'Coordinated!', cv);
        wasOk = ok;
      };
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, el('div', { class: 'st-chart-wrap' }, cv), verdict),
          el(
            'div',
            { class: 'side' },
            el('h4', { text: 'Main breaker (electronic trip)' }),
            range(
              'Long-time pickup',
              0.5,
              1,
              st.upLt,
              0.05,
              v => ((st.upLt = v), upd()),
              v => '× ' + v
            ),
            range(
              'Short-time pickup',
              2,
              10,
              st.upSt,
              0.5,
              v => ((st.upSt = v), upd()),
              v => '× ' + v
            ),
            range(
              'Short-time delay',
              0.05,
              0.5,
              st.upStd,
              0.05,
              v => ((st.upStd = v), upd()),
              v => v + ' s'
            ),
            segmented(
              'Instantaneous',
              [
                [0, 'Off'],
                [6, '6 ×'],
                [12, '12 ×']
              ],
              0,
              v => ((st.upInst = v), upd())
            ),
            el('h4', { text: 'Feeder breaker (thermal-magnetic)' }),
            range(
              'Instantaneous',
              5,
              10,
              st.dnInst,
              1,
              v => ((st.dnInst = v), upd()),
              v => '× ' + v
            ),
            range(
              'Available fault current',
              5000,
              65000,
              st.fault,
              1000,
              v => ((st.fault = v), upd()),
              v => (v / 1000).toFixed(0) + ' kA'
            )
          )
        ),
        note(
          '',
          "Try: turn the main's instantaneous to 6 × and watch it overlap the feeder; then turn it off and raise the short-time delay. Real studies also use the manufacturers' tolerance bands and let-through curves."
        )
      );
      upd();
    }
  });

  window.IndTables = { HP, FLC, SIZES, A60, A75, A90, STD, nextStd, sizeName };
})();
