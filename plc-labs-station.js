/* PLC Academy labs: real well panels in 3D (an autotransformer starter, and a soft starter with bypass).
   Each has the same tabs: Tour (click any part), Start sequence (narrated animation with a live current chart),
   Troubleshoot (eleven faults: measure, diagnose, lock out, repair, prove). */
(() => {
  const { register, el, button, segmented, field, note } = PLCLabs;
  const loadKey = key => {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch (e) {
      return {};
    }
  };
  const storeKey = (key, v) => {
    try {
      localStorage.setItem(key, JSON.stringify(Object.assign(loadKey(key), v)));
    } catch (e) {}
  };

  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  /* ---------- live strip chart: motor amps, line amps, speed ---------- */
  const chart = FLA => {
    const c = el('canvas', {
      class: 'st-chart',
      width: 900,
      height: 240,
      role: 'img',
      'aria-label': 'Chart of motor current, line current and motor speed over the last minute'
    });
    const hist = [];
    const draw = s => {
      hist.push([s.motor.amps[0], s.line.amps[0], s.motor.speed, s.conn]);
      if (hist.length > 240) hist.shift();
      const g = c.getContext('2d'),
        w = c.width,
        h = c.height;
      g.fillStyle = '#171412';
      g.fillRect(0, 0, w, h);
      const top = 6 * FLA;
      const y = a => h - 18 - (a / top) * (h - 30);
      g.strokeStyle = '#3a3632';
      g.lineWidth = 1;
      g.font = '13px monospace';
      g.fillStyle = '#aea599';
      [0, 2, 4, 6].forEach(m => {
        g.beginPath();
        g.moveTo(34, y(m * FLA));
        g.lineTo(w, y(m * FLA));
        g.stroke();
        g.fillText(m + '×', 4, y(m * FLA) + 4);
      });
      g.fillText('FLA', 4, 12);
      const x = i => 34 + (i / 239) * (w - 38);
      // shade where the motor is on the tap
      hist.forEach((p, i) => {
        if (p[3] === 'tap' || p[3] === 'reactor') {
          g.fillStyle = p[3] === 'tap' ? '#ffb34722' : '#c58cff22';
          g.fillRect(x(i), 0, (w - 38) / 239 + 1, h - 18);
        }
      });
      const line = (k, col, sc = 1, off = 0) => {
        g.strokeStyle = col;
        g.lineWidth = 2;
        g.beginPath();
        hist.forEach((p, i) =>
          (i ? g.lineTo : g.moveTo).call(g, x(i), sc === 1 ? y(p[k]) : h - 18 - (p[k] * sc + off))
        );
        g.stroke();
      };
      line(1, '#ffb347');
      line(0, '#7af4a3');
      line(2, '#9dff7a', (h - 60) * 0.5, (h - 60) * 0.25);
      g.fillStyle = '#7af4a3';
      g.fillText('motor A', w - 210, h - 4);
      g.fillStyle = '#ffb347';
      g.fillText('line A', w - 145, h - 4);
      g.fillStyle = '#9dff7a';
      g.fillText('speed', w - 90, h - 4);
    };
    return { c, draw, clear: () => (hist.length = 0) };
  };

  /** One lab per real panel: cfg supplies the scene, the simulator, its faults and its narrated steps. */
  const makeLab = (labId, cfg) =>
    register(labId, {
      title: cfg.title,
      async mount(panel) {
        const FLA = cfg.FLA;
        const pre = 'st-' + labId + '-';
        const load = () => loadKey(cfg.save);
        const store = v => storeKey(cfg.save, v);
        const grid = el('div', { class: 'lab-grid ws-grid' });
        const stageWrap = el('div', { class: 'stage-wrap' });
        const host = el('div', { class: 'stage tall cabinet' });
        stageWrap.append(host);
        const side = el('div', { class: 'side st-side' });
        grid.append(stageWrap, side);
        panel.append(grid);
        const view = await cfg.scene(host);
        if (!view) {
          side.append(
            note(
              'warn',
              'The 3D panel needs WebGL. The lesson above explains the same panel and how to troubleshoot it.'
            )
          );
          return () => {};
        }
        stageWrap.append(
          el(
            'div',
            { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
            ...cfg.views.map(([v, t]) => button(t, () => view.focus(v)))
          ),
          el('p', {
            class: 'small',
            text: cfg.note
          })
        );

        /* ---------- simulator loop ---------- */
        let sim = cfg.newSim();
        let speed = 1;
        let paused = false;
        const ch = chart(FLA);
        const listeners = [];
        let last = performance.now();
        let raf = 0,
          acc = 0;
        const loop = now => {
          raf = requestAnimationFrame(loop);
          const dt = Math.min(0.1, (now - last) / 1000);
          last = now;
          if (paused) return;
          let simDt = dt * speed;
          while (simDt > 0) {
            const d = Math.min(0.05, simDt);
            sim.step(d);
            simDt -= d;
          }
          acc += dt;
          if (acc > 0.25) {
            acc = 0;
            ch.draw(sim);
            view.show(sim);
            const ks = JSON.stringify(sim.k);
            if (lastK && ks !== lastK && window.SparkFX) SparkFX.sound('clunk');
            lastK = ks;
            listeners.forEach(f => f(sim));
            scoped.forEach(f => f(sim));
          }
        };
        let lastK = '';
        raf = requestAnimationFrame(loop);
        const onTick = f => listeners.push(f);
        let scoped = []; // listeners that belong to the open tab or scenario
        const onScoped = f => scoped.push(f);

        /* ---------- status faceplate ---------- */
        const face = el('div', { class: 'hmi st-face', role: 'region', 'aria-label': 'Panel status' });
        const render = s => {
          const unb = (() => {
            const a = s.motor.amps,
              avg = (a[0] + a[1] + a[2]) / 3;
            return avg > 1 ? (Math.max(...a.map(x => Math.abs(x - avg))) / avg) * 100 : 0;
          })();
          const chip = (t, on, cls = '') => `<span class="st-chip ${on ? 'on' : ''} ${cls}">${t}</span>`;
          const bar = (v, max, warn) =>
            `<i class="st-bar ${v / max > warn ? 'warn' : ''}"><b style="width:${Math.min(100, (v / max) * 100).toFixed(0)}%"></b></i>`;
          const spd = s.motor.speed;
          face.innerHTML = `
          <div class="hmi-head"><b>${cfg.faceTitle}</b><span class="hmi-clock">${s.hoa === 'A' ? 'AUTO' : s.hoa === 'H' ? 'HAND' : 'OFF'}</span></div>
          <p class="st-seq">${s.seq}</p>
          <div class="st-chips">${cfg.chips(s, chip)}</div>
          <div class="st-rows">
            <div><span>Motor speed</span><b>${(spd * 100).toFixed(0)} %${spd < -0.02 ? ' (backwards)' : ''}</b><i class="st-bar spd"><b style="left:${spd < 0 ? 50 + spd * 50 : 50}%;width:${Math.abs(spd) * 50}%"></b></i></div>
            <div><span>Motor current</span><b>${s.motor.amps.map(a => a.toFixed(0)).join(' / ')} A</b>${bar(s.motor.ipu, 6, 0.4)}</div>
            <div><span>Line current</span><b>${s.line.amps[0].toFixed(0)} A</b>${bar(s.line.amps[0] / FLA, 6, 0.4)}</div>
            ${cfg.rows(s, bar)}
            <div><span>Backspin lockout</span><b>${s.tr1.failed ? 'STUCK' : s.tr1.remain > 0 ? Math.ceil(s.tr1.remain) + ' s' : 'clear'}</b></div>
            <div><span>Unbalance</span><b>${unb.toFixed(1)} %${unb > 5 ? ' (over 5 %)' : ''}</b></div>
          </div>`;
        };
        onTick(render);
        render(sim);

        /* ---------- operator controls ---------- */
        const hoa = segmented(
          'Hand-Off-Auto (on the door)',
          [
            ['H', 'HAND'],
            ['O', 'OFF'],
            ['A', 'AUTO']
          ],
          'A',
          v => (sim.hoa = v)
        );
        const call = segmented(
          'Telemetry call for water',
          [
            [true, 'Calling'],
            [false, 'No call']
          ],
          true,
          v => (sim.remote = v)
        );
        const q0 = segmented(
          cfg.q0Label,
          [
            [true, 'ON'],
            [false, 'OFF (locked out)']
          ],
          true,
          v => {
            sim.q0.on = v;
            sim.q0.locked = !v;
            sim.log(v ? 'Main breaker closed' : 'Main breaker opened and locked out');
          }
        );
        const tap = segmented(cfg.setting.label, cfg.setting.options, cfg.setting.init, v =>
          cfg.setting.apply(sim, v)
        );
        const spd = segmented(
          'Simulation speed',
          [
            [0.5, '½×'],
            [1, '1×'],
            [5, '5×'],
            [20, '20×']
          ],
          1,
          v => (speed = v)
        );
        const resetBtn = button(cfg.resetLabel, () => sim.resetTrips());
        const controls = el(
          'details',
          { class: 'st-controls', open: '' },
          el('summary', { text: 'Operator controls' }),
          hoa,
          call,
          q0,
          tap,
          spd,
          resetBtn
        );
        const syncControls = () => {
          hoa.set(sim.hoa);
          call.set(sim.remote);
          q0.set(sim.q0.on);
          tap.set(cfg.setting.get(sim));
        };

        /* ---------- tabs ---------- */
        const tabsBar = el('div', { class: 'seg st-tabs', role: 'tablist', 'aria-label': 'Lab mode' });
        const body = el('div', { class: 'st-body' });
        side.append(tabsBar, body, controls);
        stageWrap.append(el('div', { class: 'st-under' }, el('div', { class: 'st-chart-wrap' }, ch.c), face));
        let cleanupTab = () => {};
        const tabs = [
          ['tour', 'Tour'],
          ['seq', 'Start sequence'],
          ['fix', 'Troubleshoot']
        ];
        const tabBtns = tabs.map(([id, t]) =>
          button(t, () => openTab(id), { role: 'tab', 'aria-selected': 'false', id: pre + 'tab-' + id })
        );
        tabsBar.append(...tabBtns);
        const openTab = id => {
          cleanupTab();
          cleanupTab = () => {};
          scoped = [];
          tabBtns.forEach((b, i) => b.setAttribute('aria-selected', String(tabs[i][0] === id)));
          body.innerHTML = '';
          body.setAttribute('aria-labelledby', pre + 'tab-' + id);
          body.setAttribute('role', 'tabpanel');
          view.probe(null);
          if (id === 'tour') tour();
          else if (id === 'seq') sequence();
          else trouble();
        };

        /* ---------- tour ---------- */
        const info = el('div', { class: 'st-info', 'aria-live': 'polite' });
        const showPart = id => {
          const p = view.parts[id];
          if (!p) return;
          view.select(id);
          info.innerHTML = '';
          info.append(
            el('h4', { text: p.name }),
            el('p', { text: p.what }),
            el('p', {}, el('b', { text: 'Testing it: ' }), p.test)
          );
        };
        view.S.onPick(o => {
          const id = o.userData.part;
          if (!id) return;
          if (body.dataset.tab !== 'tour') openTab('tour');
          showPart(id);
          view.lookAt(id);
        });
        const tour = () => {
          body.dataset.tab = 'tour';
          body.append(
            el('p', {
              class: 'small',
              text: 'Click any part in the 3D panel, or choose it here. Drag to look around.'
            }),
            el(
              'div',
              { class: 'st-partlist' },
              cfg.parts.map(p =>
                button(p.name.split(' · ')[0], () => {
                  showPart(p.id);
                  view.lookAt(p.id);
                })
              )
            ),
            info
          );
          showPart(cfg.parts[0].id);
          cleanupTab = () => view.select(null);
        };

        /* ---------- narrated start sequence ---------- */
        const STEPS = cfg.steps;
        const sequence = () => {
          body.dataset.tab = 'seq';
          const cap = el('div', { class: 'st-info', 'aria-live': 'polite' });
          const list = el(
            'ol',
            { class: 'st-steps' },
            STEPS.map(s => el('li', { text: s.h.replace(/^\d · /, '') }))
          );
          let cur = -1,
            follow = true;
          const restart = () => {
            sim = cfg.newSim();
            sim.hoa = 'H';
            speed = 0.5;
            spd.set(0.5);
            syncControls();
            ch.clear();
            cur = -1;
            paused = false;
            pauseBtn.textContent = 'Pause';
          };
          const pauseBtn = button('Pause', () => {
            paused = !paused;
            pauseBtn.textContent = paused ? 'Play' : 'Pause';
          });
          body.append(
            el('p', {
              class: 'small',
              text: 'The camera follows each step. The panel uses your simulation controls below, so you can also change the tap and replay.'
            }),
            el(
              'div',
              { class: 'row' },
              button('Play the start from the beginning', restart, { class: 'primary' }),
              pauseBtn,
              button('Stop the well (see backspin)', () => {
                sim.hoa = 'O';
                hoa.set('O');
              })
            ),
            el(
              'label',
              { class: 'small st-follow' },
              (() => {
                const c = el('input', { type: 'checkbox', checked: '' });
                c.onchange = () => (follow = c.checked);
                return c;
              })(),
              ' Camera follows the steps'
            ),
            cap,
            list
          );
          onScoped(s => {
            const i = STEPS.findIndex(st => st.when(s));
            if (i < 0 || i === cur) return;
            cur = i;
            cap.innerHTML = '';
            cap.append(el('h4', { text: STEPS[i].h }), el('p', { text: STEPS[i].t }));
            list.querySelectorAll('li').forEach((li, k) => li.classList.toggle('on', k === i));
            if (follow) view.focus(STEPS[i].view);
          });
          restart();
        };

        /* ---------- troubleshooting ---------- */
        const trouble = () => {
          body.dataset.tab = 'fix';
          const saved = load().solved || {};
          const pick = el('div', { class: 'fault-pick' });
          const work = el('div', { class: 'st-work' });
          body.append(
            el('p', {
              class: 'small',
              text: 'Choose a call-out. Reproduce the symptom, measure with the meter (lock out the main breaker before any resistance or insulation test), choose a diagnosis, repair it and prove it runs.'
            }),
            pick,
            work
          );
          cfg.FAULTS.forEach((f, i) => {
            const b = button((saved[f.id] ? '✓ ' : '') + (i + 1) + '. ' + f.title, () => start(f));
            if (saved[f.id]) b.classList.add('done');
            pick.append(b);
          });
          const start = f => {
            scoped = [];
            sim = cfg.newSim();
            f.apply(sim);
            speed = 5;
            spd.set(5);
            syncControls();
            ch.clear();
            paused = false;
            const readings = [];
            let wrong = 0,
              stage = 'diagnose';
            work.innerHTML = '';
            // meter
            const st = { mode: 'VAC', tp: null };
            const lcd = el(
              'div',
              { class: 'lcd', 'aria-live': 'polite' },
              el('span', { class: 'lcd-val', text: '---' }),
              el('span', { class: 'lcd-unit', text: 'V~' })
            );
            const noteP = el('p', { class: 'small' });
            const tpSel = el('select', {});
            const fillTP = () => {
              tpSel.innerHTML = '';
              tpSel.append(el('option', { value: '', text: 'Choose where to measure…' }));
              Object.entries(cfg.TP)
                .filter(([, t]) => t.modes.includes(st.mode))
                .forEach(([id, t]) => tpSel.append(el('option', { value: id, text: t.label })));
            };
            const modes = segmented(
              'Meter function',
              [
                ['VAC', 'V~'],
                ['OHM', 'Ω'],
                ['MEG', 'MΩ insulation'],
                ['AMP', 'A clamp']
              ],
              'VAC',
              m => {
                st.mode = m;
                st.tp = null;
                fillTP();
                view.probe(null);
                lcd.querySelector('.lcd-unit').textContent = { VAC: 'V~', OHM: 'Ω', MEG: 'MΩ', AMP: 'A' }[m];
                show();
              }
            );
            const show = () => {
              if (!st.tp) {
                lcd.querySelector('.lcd-val').textContent = '---';
                noteP.textContent = '';
                return;
              }
              const r = sim.read(st.tp, st.mode);
              lcd.querySelector('.lcd-val').textContent = r.text.replace(/ ?(V~|Ω|MΩ|A)$/, '');
              lcd.classList.toggle('danger', r.text === 'LIVE');
              noteP.textContent = r.note || '';
            };
            tpSel.onchange = () => {
              st.tp = tpSel.value || null;
              const t = cfg.TP[st.tp];
              view.probe(t ? [...t.at, st.mode === 'AMP'] : null);
              if (t) {
                const r = sim.read(st.tp, st.mode);
                readings.push(t.label + ': ' + r.text);
                log.prepend(el('li', { text: t.label + ' → ' + r.text }));
                if (log.children.length > 8) log.lastChild.remove();
              }
              show();
            };
            fillTP();
            onScoped(show);
            const log = el('ul', { class: 'st-log mono small' });
            const meter = el(
              'div',
              { class: 'meter' },
              el(
                'div',
                { class: 'meter-head' },
                el('b', { text: 'Multimeter' }),
                el('span', { class: 'small', text: 'CAT IV, tested on a known live source' })
              ),
              modes,
              field('Test point', tpSel),
              lcd,
              noteP,
              log
            );
            // diagnosis
            const form = el('form', { class: 'quiz qz st-diag' });
            const fs = el('fieldset', {}, el('legend', { text: 'What is wrong?' }));
            const opts = f.options.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5);
            opts.forEach(({ t, i }) =>
              fs.append(
                el(
                  'div',
                  { class: 'opt' },
                  el('input', { type: 'radio', name: pre + 'diag', id: pre + 'd' + i, value: String(i) }),
                  el('label', { for: pre + 'd' + i, text: t })
                )
              )
            );
            const fb = el('div', { class: 'phasecard', 'aria-live': 'polite' });
            const act = el('div', { class: 'row' });
            form.onsubmit = e => e.preventDefault();
            form.append(
              fs,
              el(
                'div',
                { class: 'row' },
                button(
                  'Check my diagnosis',
                  () => {
                    if (stage !== 'diagnose') return;
                    const c = form.querySelector('input:checked');
                    if (!c) return (fb.textContent = 'Choose an answer first.');
                    if (+c.value !== f.correct) {
                      wrong++;
                      if (window.SparkFX) SparkFX.answer(false, form);
                      fb.textContent =
                        'Not that. Measure more: work along the circuit from where the power comes in, and look for the point where it stops.';
                      return;
                    }
                    stage = 'repair';
                    if (window.SparkFX) SparkFX.answer(true, c.closest('.opt') || form, 15);
                    fb.innerHTML = '';
                    fb.append(el('b', { text: 'Correct. ' }), f.explain);
                    const fixBtn = button(
                      f.fix.label,
                      () => {
                        if (f.fix.loto && sim.q0.on) {
                          fb.append(
                            el('p', {
                              class: 'bad',
                              text: 'Lock out first: turn the main breaker OFF (locked out) and prove the panel dead before you work in it.'
                            })
                          );
                          return;
                        }
                        f.fix.do(sim);
                        sim.resetTrips();
                        sim.log('Repaired: ' + f.fix.label);
                        stage = 'prove';
                        fixBtn.disabled = true;
                        fb.append(
                          el('p', {
                            text:
                              (f.fix.loto
                                ? 'Repaired. Remove your lock, turn the main breaker ON, '
                                : 'Repaired. ') +
                              'then select AUTO and ' +
                              cfg.proveHint
                          })
                        );
                      },
                      { class: 'primary' }
                    );
                    act.append(fixBtn);
                  },
                  { class: 'primary' }
                )
              ),
              fb,
              act
            );
            const best = load().best || {};
            const t0 = performance.now();
            const clock = el('span', { class: 'st-clock mono', 'aria-hidden': 'true', text: '0:00' });
            onScoped(() => {
              if (stage !== 'done') clock.textContent = mmss((performance.now() - t0) / 1000);
            });
            work.append(
              el(
                'div',
                { class: 'st-info' },
                el('div', { class: 'st-callhead' }, el('h4', { text: 'Call-out: ' + f.title }), clock),
                el('p', { text: f.report }),
                el('p', {
                  class: 'small st-best',
                  text: best[f.id]
                    ? 'Your best: ' + mmss(best[f.id]) + '. Beat it!'
                    : 'Beat the clock: solve it as fast as you safely can.'
                })
              ),
              meter,
              form
            );
            onScoped(s => {
              if (stage !== 'prove') return;
              if (cfg.proven(s)) {
                stage = 'done';
                const all = load().solved || {};
                all[f.id] = { readings: readings.length, wrong };
                const secs = (performance.now() - t0) / 1000;
                const bestAll = load().best || {};
                const record = !bestAll[f.id] || secs < bestAll[f.id];
                if (record) bestAll[f.id] = Math.round(secs);
                store({ solved: all, best: bestAll });
                clock.classList.add('done');
                if (window.SparkFX)
                  SparkFX.win(
                    Math.max(40, 100 + Math.round(Math.max(0, 300 - secs) / 4) - wrong * 15),
                    'Call-out solved in ' + mmss(secs) + (record ? ': NEW PERSONAL BEST!' : ''),
                    fb
                  );
                fb.append(
                  el(
                    'p',
                    { class: 'ok' },
                    el('b', { text: '★ Proven: ' + cfg.provenText + ' ' }),
                    `${readings.length} measurements, ${wrong} wrong guesses.`
                  )
                );
                const b = [...pick.children].find(x => x.textContent.includes(f.title));
                if (b && !b.classList.contains('done')) {
                  b.classList.add('done');
                  b.textContent = '✓ ' + b.textContent;
                }
              }
            });
          };
          start(cfg.FAULTS[0]);
        };

        openTab('tour');
        return () => {
          cancelAnimationFrame(raf);
          view.dispose();
        };
      }
    });

  window.PLCStationLab = makeLab;
  const AT_STEPS = [
    {
      when: s => !s.k.S1 && !s.k.S2 && !s.k.RN && s.control(),
      view: 'control',
      h: '1 · Ready to start',
      t: 'Control power is on (CPT 120 V). The phase monitor has checked the three phases and closed its contact, the overload and the autotransformer thermal switch are closed, and the backspin timer is clear. HAND is selected, so the start begins.'
    },
    {
      when: s => s.k.S1 && !s.k.S2,
      view: 'starter',
      h: '2 · 1S closes: the star point',
      t: '1S joins the three ends of the autotransformer windings together through the copper bar. Nothing turns yet: no line voltage reaches the windings.'
    },
    {
      when: s => s.k.S1 && s.k.S2,
      view: 'bottom',
      h: '3 · 2S closes: the motor starts on the tap',
      t: 'A 1S auxiliary contact closes 2S. The line feeds the full windings, and the motor takes its voltage from the tap. On the 65 % tap the motor gets 65 % voltage and 65 % of its full-voltage starting current, but the line supplies only about 42 % (0.65 × 0.65). Starting torque is also about 42 %. Watch the orange (line) and blue (motor) traces on the chart.'
    },
    {
      when: s => !s.k.S1 && s.k.S2 && !s.k.RN,
      view: 'starter',
      h: '4 · Transition: 1S opens',
      t: 'The transition timer has timed out near full speed. 1S opens the star point. 2S stays closed, so part of each winding now acts as a series reactor: the motor is never disconnected (closed transition), so there is no big current spike.'
    },
    {
      when: s => s.k.RN && !s.chem.fl,
      view: 'starter',
      h: '5 · RUN closes: full voltage',
      t: 'With 1S proven open (its auxiliary contact), RUN closes and puts the motor straight on the line. A RUN auxiliary contact drops 2S, and the autotransformer carries no current again. Running current settles near full-load amps.'
    },
    {
      when: s => s.k.RN && s.chem.fl,
      view: 'chem',
      h: '6 · Chemical feed starts',
      t: 'After the chlorinator delay (TR-3), and only because RUN is in, the fluoride and chlorine pump starters pull in. Chemical only goes into flowing water.'
    },
    {
      when: s => !s.k.RN && !s.k.S2 && s.tr1.remain > 0,
      view: 'overview',
      h: '7 · Stop: backspin',
      t: 'When the well stops, the water in the column runs back down through the pump and spins it backwards. The backspin timer blocks a restart until the column has drained. Watch the speed go negative on the chart.'
    }
  ];

  makeLab('station', {
    title: 'Well station panel: autotransformer starter (3D)',
    FLA: StationSim.FLA,
    save: 'spark-plc-station-v1',
    scene: host => Scenes.station(host),
    parts: Scenes.stationParts,
    newSim: () => new StationSim.Station(),
    FAULTS: StationSim.FAULTS,
    TP: StationSim.TP,
    steps: AT_STEPS,
    views: [
      ['overview', 'Whole panel'],
      ['power', 'Breakers'],
      ['starter', 'Starter'],
      ['bottom', 'Autotransformer'],
      ['control', 'Control'],
      ['chem', 'Chemical feed']
    ],
    note: 'Modelled on a photo of a real well station panel. Device roles are inferred from the visible labels: always work from the panel’s own drawings.',
    faceTitle: 'WELL STATION · AUTOTRANSFORMER STARTER',
    chips: (s, chip) =>
      chip('1S', s.k.S1) +
      chip('2S', s.k.S2) +
      chip('RUN', s.k.RN) +
      chip('Control 120 V', s.control(), 'ok') +
      chip('Phase OK', s.pm.contact, 'ok') +
      chip('Chem feed', s.chem.fl || s.chem.cl, s.k.RN || !(s.chem.fl || s.chem.cl) ? 'ok' : 'bad'),
    rows: (s, bar) =>
      `<div><span>Autotx heat</span><b>${s.at.thermo ? 'TRIPPED' : s.at.temp.toFixed(0) + ' %'}</b>${bar(s.at.temp, 150, 0.7)}</div>
       <div><span>Overload</span><b>${s.ol.tripped ? 'TRIPPED' : ((s.ol.heat / 190) * 100).toFixed(0) + ' %'}</b>${bar(s.ol.heat, 190, 0.7)}</div>`,
    q0Label: 'Main breaker Q0',
    setting: {
      label: 'Autotransformer tap',
      options: [
        [0.5, '50 %'],
        [0.65, '65 %'],
        [0.8, '80 %']
      ],
      init: 0.65,
      apply: (sim, v) => (sim.tap = v),
      get: sim => sim.tap
    },
    resetLabel: 'Reset trips (overload, Q1, motor protector)',
    proven: s => s.k.RN && s.motor.speed > 0.9 && s.chem.fl && s.chem.cl && s.q0.on,
    provenText: 'the well runs at full voltage and the chemical feed is on.',
    proveHint: 'prove the well runs and feeds chemicals.'
  });

  makeLab('softstart', {
    title: 'Well panel with a soft starter and bypass (3D)',
    FLA: SoftStartSim.FLA,
    save: 'spark-plc-softstart-v1',
    scene: host => Scenes.softstart(host),
    parts: Scenes.softstartParts,
    newSim: () => new SoftStartSim.SoftStation(),
    FAULTS: SoftStartSim.FAULTS,
    TP: SoftStartSim.TP,
    steps: [
      {
        when: s => !s.k.KM && s.control() && s.ss.state === 'ready' && s.tr1.remain <= 0,
        view: 'control',
        h: '1 · Ready to start',
        t: 'Control power (120 V from the panelboard) is on, the phase monitor is happy, the soft starter shows no fault and the backspin timer is clear. HAND is selected, so the start begins.'
      },
      {
        when: s => s.k.KM && s.ss.state === 'starting' && s.ss.v < 0.5,
        view: 'starter',
        h: '2 · MAIN closes, the ramp begins',
        t: 'The MAIN contactor connects the soft starter to the line. The starter fires its thyristors (SCRs) a little later in each half-cycle than full on, so the motor sees a reduced voltage: about 30 % to begin with, rising along a ramp.'
      },
      {
        when: s => s.ss.state === 'starting' && s.ss.v >= 0.5,
        view: 'starter',
        h: '3 · Current limit',
        t: 'While the motor accelerates, the starter holds the current at or below its limit (here 3.5 × the motor FLA setting) instead of the six or more times it would draw across the line. Line current and motor current are the same: a soft starter lowers voltage, it does not transform current like an autotransformer.'
      },
      {
        when: s => s.ss.state === 'bypassed' && s.k.KB,
        view: 'starter',
        h: '4 · At speed: the bypass closes',
        t: 'Near full speed and full voltage the starter closes the BYPASS contactor. The motor now runs straight off the line through it, and the thyristors carry no current, so they stay cool and waste no energy.'
      },
      {
        when: s => s.ss.state === 'stopping',
        view: 'starter',
        h: '5 · Soft stop',
        t: 'On a stop the bypass opens first and the thyristors take the motor back. The starter ramps the voltage down so the pump slows gently: less water hammer and less slamming of the check valve. Then MAIN opens.'
      },
      {
        when: s => !s.k.KM && s.tr1.remain > 0,
        view: 'overview',
        h: '6 · Backspin lockout',
        t: 'The water in the column runs back down and spins the pump backwards. The backspin timer TR1 blocks a restart until it has drained. Watch the speed go negative on the chart.'
      }
    ],
    views: [
      ['overview', 'Whole panel'],
      ['power', 'Breakers'],
      ['starter', 'Starter'],
      ['control', 'Control'],
      ['door', 'Door boards']
    ],
    note: 'Modelled on a photo of a real well panel at a second site. Device roles are inferred from the visible labels: always work from the panel’s own drawings.',
    faceTitle: 'WELL · SOFT STARTER WITH BYPASS',
    chips: (s, chip) =>
      chip('MAIN', s.k.KM) +
      chip('BYPASS', s.k.KB) +
      chip('Control 120 V', s.control(), 'ok') +
      chip('Phase OK', s.pm.contact, 'ok') +
      chip('Starter fault', s.ss.state === 'fault', 'bad'),
    rows: (s, bar) =>
      `<div><span>Starter output</span><b>${Math.round(s.motor.vpu * 100)} % voltage</b>${bar(s.motor.vpu, 1, 2)}</div>
       <div><span>Thyristor heat</span><b>${Math.round((s.ss.heat / 150) * 100)} %</b>${bar(s.ss.heat, 150, 0.7)}</div>
       <div><span>Motor thermal</span><b>${Math.round((s.ss.therm / 190) * 100)} %</b>${bar(s.ss.therm, 190, 0.7)}</div>`,
    q0Label: 'MAIN breaker (400 A)',
    setting: {
      label: 'Soft starter current limit',
      options: [
        [2.5, '2.5 × In'],
        [3.5, '3.5 × In'],
        [4.5, '4.5 × In']
      ],
      init: 3.5,
      apply: (sim, v) => (sim.ss.ilim = v),
      get: sim => sim.ss.ilim
    },
    resetLabel: 'Reset (soft starter fault, MAIN breaker, control breaker)',
    proven: s => s.running() && s.q0.on,
    provenText: 'the well ramps up and runs on the bypass contactor.',
    proveHint: 'prove the well soft-starts and runs on the bypass.'
  });
})();
