/* PLC Academy, Stage 5 labs (part B): arc flash and NFPA 70E, VFDs, MCC lineup (3D), generators and transfer
   switches, power quality, hazardous locations. Uses the widgets in IndKit (plc-labs-industrial-a.js). */
(() => {
  const { register, el, button, segmented, range, note } = PLCLabs;
  const { drill, order, kv, pick, shuffle, fmtN } = IndKit;
  const fx = () => IndKit.fx();

  /* ======================================================== 7. arc flash: table method + dress the worker */
  // NFPA 70E-2024 Table 130.7(C)(15)(a) (selected rows): max fault kA, max clearing s, PPE category, arc-flash boundary m
  const AF = [
    ['Panelboards and other equipment, 240 V and below', 25, 0.03, 1, 0.485],
    ['Panelboards and other equipment, above 240 V to 600 V', 25, 0.03, 2, 0.9],
    ['600 V class motor control centers (fast clearing)', 65, 0.03, 2, 1.5],
    ['600 V class motor control centers', 42, 0.33, 4, 4.3],
    ['600 V class switchgear and switchboards', 35, 0.5, 4, 6.0],
    ['Other 600 V class equipment', 65, 0.03, 2, 1.5]
  ];
  const PPE = [
    ['shirt', 'Arc-rated shirt and trousers (or coverall)', [1, 2]],
    ['suit25', 'Arc flash suit, 25 cal/cm²', [3]],
    ['suit40', 'Arc flash suit, 40 cal/cm²', [4]],
    ['shield', 'Arc-rated face shield', [1, 2]],
    ['balaclava', 'Arc-rated balaclava', [2]],
    ['hood', 'Arc flash suit hood', [3, 4]],
    ['hat', 'Hard hat', [1, 2, 3, 4]],
    ['glasses', 'Safety glasses', [1, 2, 3, 4]],
    ['ears', 'Hearing protection (ear canal inserts)', [1, 2, 3, 4]],
    ['gloves', 'Rubber insulating gloves with leather protectors', [1, 2, 3, 4]],
    ['boots', 'Leather footwear', [1, 2, 3, 4]],
    ['poly', 'Polyester work shirt', []],
    ['ring', 'Metal ring and watch', []]
  ];
  register('ind-arc', {
    title: 'Arc flash: boundaries, PPE category, dress the worker',
    mount(panel) {
      const st = { eq: 3, ka: 30, t: 0.3 };
      const out = el('div', { class: 'ind-out', 'aria-live': 'polite' });
      const fig = el('div', { class: 'ind-fig' });
      let cat = 0;
      const calc = () => {
        const [name, maxKa, maxT, c, afb] = AF[st.eq];
        const inTable = st.ka <= maxKa && st.t <= maxT + 1e-9;
        cat = inTable ? c : 0;
        out.innerHTML = '';
        out.append(
          kv([
            ['Equipment', name],
            ['Table limits', 'up to ' + maxKa + ' kA and ' + maxT + ' s clearing'],
            inTable
              ? ['PPE category', String(c), 'hot']
              : ['Table method', 'NOT allowed: outside its limits', 'bad'],
            inTable
              ? ['Arc-flash boundary', afb + ' m (' + (afb * 3.28).toFixed(1) + ' ft)']
              : ['Required', 'Incident energy analysis (IEEE 1584)'],
            ['Limited approach (480 V, fixed parts)', '1.0 m (3 ft 6 in)'],
            ['Restricted approach (480 V)', '0.3 m (1 ft)']
          ])
        );
        const sc = 34; // px per metre
        const ring = (m, col, lab) =>
          `<circle cx="300" cy="190" r="${Math.min(170, m * sc + 40)}" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="8 6"/><text x="${300 + Math.min(170, m * sc + 40) * 0.7}" y="${190 - Math.min(170, m * sc + 40) * 0.72}" fill="${col}" font-family="Barlow Condensed" font-size="15">${lab}</text>`;
        fig.innerHTML = `<svg viewBox="0 0 600 380" class="ind-svg" role="img" aria-label="Approach boundaries drawn around the equipment">
          ${inTable ? ring(afb, '#ff3b30', 'Arc-flash boundary ' + afb + ' m') : ''}
          ${ring(1.0, '#ffcc00', 'Limited 1.0 m')}${ring(0.3, '#ff6b1a', 'Restricted 0.3 m')}
          <rect x="270" y="160" width="60" height="60" rx="6" fill="#2a2622" stroke="#000"/><rect x="280" y="170" width="40" height="40" fill="#15130f"/>
          <text x="300" y="242" text-anchor="middle" fill="#cfc8bb" font-family="Barlow Condensed" font-size="14">live parts</text>
          ${inTable ? '' : '<text x="300" y="30" text-anchor="middle" fill="#ff5a4a" font-family="Barlow Condensed" font-size="20" font-weight="800">OUTSIDE THE TABLE: INCIDENT ENERGY ANALYSIS REQUIRED</text>'}</svg>`;
      };
      // dress-the-worker game
      const game = el('section', { class: 'drill', 'aria-label': 'Dress the worker' });
      const gq = el('p', { class: 'drill-q', 'aria-live': 'polite' });
      const clock = el('span', { class: 'st-clock mono', text: '0:00' });
      const items = el('div', { class: 'ppe-grid' });
      const gfb = el('p', { class: 'qfb', 'aria-live': 'polite' });
      let want = 0,
        t0 = 0,
        raf = 0;
      const chosen = new Set();
      const renderItems = () => {
        items.innerHTML = '';
        shuffle(PPE).forEach(([id, t]) =>
          items.append(
            button(
              t,
              e => {
                chosen.has(id) ? chosen.delete(id) : chosen.add(id);
                e.currentTarget.setAttribute('aria-pressed', String(chosen.has(id)));
              },
              { 'aria-pressed': 'false' }
            )
          )
        );
      };
      const startGame = () => {
        want = pick([1, 2, 3, 4]);
        chosen.clear();
        renderItems();
        gq.textContent = 'Dress the worker for PPE category ' + want + '.';
        gfb.textContent = '';
        t0 = performance.now();
        cancelAnimationFrame(raf);
        const tick = () => {
          clock.textContent = IndKit.mmss((performance.now() - t0) / 1000);
          raf = requestAnimationFrame(tick);
        };
        tick();
      };
      const checkGame = () => {
        if (!want) return;
        const need = new Set(PPE.filter(p => p[2].includes(want)).map(p => p[0]));
        const missing = [...need].filter(x => !chosen.has(x));
        const extra = [...chosen].filter(x => !need.has(x));
        const bad = [...chosen].filter(x => ['poly', 'ring'].includes(x));
        if (!missing.length && !bad.length) {
          cancelAnimationFrame(raf);
          const secs = (performance.now() - t0) / 1000;
          gfb.textContent =
            'Fully dressed for category ' +
            want +
            ' in ' +
            IndKit.mmss(secs) +
            (extra.length ? ' (with some extra protection, which is allowed).' : '.');
          gfb.className = 'qfb ok';
          fx().win(60, 'PPE correct!', game);
          want = 0;
        } else {
          gfb.textContent =
            (bad.length
              ? 'Remove: ' +
                bad.map(x => PPE.find(p => p[0] === x)[1].toLowerCase()).join(', ') +
                ' (it can melt or conduct). '
              : '') +
            (missing.length
              ? 'Missing ' + missing.length + ' item' + (missing.length > 1 ? 's' : '') + '.'
              : '');
          gfb.className = 'qfb bad';
          fx().answer(false, items);
        }
      };
      game.append(
        el('div', { class: 'drill-head' }, el('h4', { text: 'Dress the worker' }), clock),
        gq,
        items,
        el(
          'div',
          { class: 'row' },
          button('▶ New worker', startGame, { class: 'primary' }),
          button('Check PPE', checkGame)
        ),
        gfb
      );
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, fig, out),
          el(
            'div',
            { class: 'side' },
            IndKit.select(
              'Equipment (NFPA 70E table)',
              AF.map((r, i) => [i, r[0]]),
              3,
              v => ((st.eq = +v), calc())
            ),
            range(
              'Available fault current',
              5,
              80,
              st.ka,
              1,
              v => ((st.ka = v), calc()),
              v => v + ' kA'
            ),
            range(
              'Fault clearing time',
              0.03,
              1,
              st.t,
              0.01,
              v => ((st.t = v), calc()),
              v => v + ' s'
            )
          )
        ),
        note(
          'warn',
          "Teaching tool only. Use your employer's electrical safety program, the equipment arc-flash label and the current NFPA 70E. The table method applies only inside its limits."
        ),
        game
      );
      calc();
      return () => cancelAnimationFrame(raf);
    }
  });

  /* ======================================================== 8. VFD */
  register('ind-vfd', {
    title: 'VFD: run it, then fix it',
    mount(panel) {
      const s = {
        run: false,
        ref: 45,
        f: 0,
        acc: 10,
        dec: 10,
        inertia: 1,
        brake: false,
        bus: 650,
        amps: 0,
        temp: 30,
        fault: '',
        cause: null,
        t: 0,
        phaseLost: false,
        gnd: false,
        fan: true
      };
      const FLA = 65;
      const cv = el('canvas', {
        width: 700,
        height: 300,
        class: 'ind-canvas',
        role: 'img',
        'aria-label': 'Drive diagram: rectifier, DC bus, inverter, PWM output and motor speed'
      });
      const face = el('div', { class: 'ind-out', 'aria-live': 'polite' });
      const step = dt => {
        s.t += dt;
        if (s.fault) {
          s.f = Math.max(0, s.f - dt * 20);
          s.amps = 0;
          return;
        }
        const target = s.run ? s.ref : 0;
        const rate = target > s.f ? 60 / s.acc : 60 / s.dec;
        const df = Math.sign(target - s.f) * Math.min(Math.abs(target - s.f), rate * dt);
        s.f += df;
        const accel = df / dt / 60; // per-unit per second
        const load = s.f > 0.5 ? 0.25 + 0.65 * (s.f / 60) ** 3 : 0;
        const torque = load + accel * s.inertia * 1.8;
        s.amps = s.f > 0.2 || s.run ? Math.max(0.25, Math.abs(torque)) * FLA + (s.f > 0 ? 0.3 * FLA : 0) : 0;
        // DC bus: 650 V nominal; regeneration when decelerating a high-inertia load
        const regen = torque < 0 ? -torque * 260 : 0;
        const nominal = s.phaseLost ? 600 - (s.amps / FLA) * 140 : 650;
        s.bus += (nominal + (s.brake ? Math.min(regen, 90) : regen) - s.bus) * Math.min(1, dt * 4);
        s.temp += ((s.fan ? 30 + (s.amps / FLA) * 15 : 30 + (s.amps / FLA) * 55) - s.temp) * dt * 0.05;
        if (s.gnd && s.f > 2) trip('GROUND FAULT', 'gnd');
        else if (s.amps > 1.6 * FLA) trip('OVERCURRENT', 'oc');
        else if (s.bus > 810) trip('DC BUS OVERVOLTAGE', 'ov');
        else if (s.bus < 470 && s.run) trip('DC BUS UNDERVOLTAGE / INPUT PHASE LOSS', 'uv');
        else if (s.temp > 85) trip('DRIVE OVERTEMPERATURE', 'ot');
      };
      const trip = (msg, code) => {
        s.fault = msg;
        s.code = code;
        fx().sound('bad');
      };
      let raf = 0,
        last = performance.now(),
        ph = 0;
      const draw = () => {
        const g = cv.getContext('2d'),
          W = cv.width;
        g.fillStyle = '#0b0d0a';
        g.fillRect(0, 0, W, 300);
        const blocks = [
          ['RECTIFIER', 'AC → DC', 20],
          ['DC BUS', Math.round(s.bus) + ' V', 190],
          ['INVERTER', 'IGBT · PWM', 360]
        ];
        blocks.forEach(([t, sub, x], i) => {
          g.fillStyle = '#1f1c19';
          g.strokeStyle = i === 1 && (s.bus > 760 || s.bus < 500) ? '#ff5a4a' : '#5a534a';
          g.lineWidth = 2;
          g.fillRect(x, 30, 140, 70);
          g.strokeRect(x, 30, 140, 70);
          g.fillStyle = '#ffcc00';
          g.font = "700 15px 'Barlow Condensed', sans-serif";
          g.fillText(t, x + 12, 56);
          g.fillStyle = '#e9e2d5';
          g.font = "14px 'JetBrains Mono', monospace";
          g.fillText(sub, x + 12, 82);
        });
        // flow dots between blocks
        g.fillStyle = s.fault ? '#5a534a' : '#ff6b1a';
        for (let k = 0; k < 6; k++) {
          const u = ((ph * 0.6 + k / 6) % 1) * 30;
          [160, 330, 500].forEach(x => g.fillRect(x + u, 63, 5, 5));
        }
        // PWM and fundamental
        const f = s.f;
        const amp = Math.min(1, f / 60);
        g.strokeStyle = '#5a534a';
        g.beginPath();
        g.moveTo(20, 200);
        g.lineTo(560, 200);
        g.stroke();
        for (let x = 0; x < 540; x += 6) {
          const tt = x / 540;
          const ref = amp * Math.sin((2 * Math.PI * tt * Math.max(f, 0.01)) / 20 + ph * 2);
          const tri = Math.abs(((tt * 90) % 2) - 1) * 2 - 1;
          const hi = ref > tri;
          g.fillStyle = s.fault || f < 0.5 ? '#2a2622' : hi ? '#ff6b1a55' : '#ffcc0022';
          g.fillRect(20 + x, hi ? 150 : 200, 5, 50);
        }
        g.strokeStyle = '#43e37f';
        g.lineWidth = 3;
        g.beginPath();
        for (let x = 0; x <= 540; x += 3) {
          const tt = x / 540;
          const y = 200 - 45 * amp * Math.sin((2 * Math.PI * tt * Math.max(f, 0.01)) / 20 + ph * 2);
          x ? g.lineTo(20 + x, y) : g.moveTo(20 + x, y);
        }
        g.stroke();
        g.fillStyle = '#cfc8bb';
        g.font = "13px 'Barlow Condensed', sans-serif";
        g.fillText('PWM pulses and the motor current they make (green)', 24, 270);
        // motor
        g.save();
        g.translate(630, 190);
        g.rotate(ph * 6 * (f / 60));
        g.strokeStyle = '#e9e2d5';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 40, 0, Math.PI * 2);
        g.stroke();
        for (let k = 0; k < 4; k++) {
          g.rotate(Math.PI / 2);
          g.fillStyle = '#ff6b1a';
          g.fillRect(-4, -36, 8, 30);
        }
        g.restore();
        g.fillStyle = '#e9e2d5';
        g.fillText(Math.round(s.f * 30) + ' rpm', 600, 250);
      };
      const render = () => {
        const v = Math.round((460 / 60) * s.f);
        face.innerHTML = '';
        face.append(
          kv([
            [
              'Status',
              s.fault
                ? 'FAULT: ' + s.fault
                : s.run
                  ? Math.abs(s.f - s.ref) < 0.5
                    ? 'AT SPEED'
                    : s.f < s.ref
                      ? 'ACCELERATING'
                      : 'DECELERATING'
                  : s.f > 0.3
                    ? 'DECELERATING'
                    : 'READY',
              s.fault ? 'bad' : 'hot'
            ],
            ['Output frequency', s.f.toFixed(1) + ' Hz'],
            ['Output voltage (V/Hz)', v + ' V'],
            ['Motor current', Math.round(s.amps) + ' A (FLA ' + FLA + ' A)'],
            ['DC bus', Math.round(s.bus) + ' V DC'],
            ['Heatsink', Math.round(s.temp) + ' °C']
          ])
        );
      };
      let acc2 = 0;
      const loop = now => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        for (let k = 0; k < 4; k++) step(dt / 4);
        ph += dt * (s.fault ? 0 : 1);
        draw();
        acc2 += dt;
        if (acc2 > 0.2) {
          acc2 = 0;
          render();
          scen && scen.check();
        }
      };
      raf = requestAnimationFrame(loop);
      // troubleshooting scenarios
      const SC = [
        {
          title: 'Trips when stopping',
          set: () => ((s.inertia = 4), (s.dec = 3)),
          opts: [
            'Deceleration too fast for the load: the motor regenerates into the DC bus',
            'Supply voltage too low',
            'Motor cable damaged',
            'Fan blocked'
          ],
          fixes: { dec: 30 },
          code: 'ov',
          hint: 'Run up, then press Stop.'
        },
        {
          title: 'Trips on start',
          set: () => ((s.inertia = 4), (s.acc = 2)),
          opts: [
            'Acceleration too fast for a high-inertia load',
            'DC bus capacitor failed',
            'Wrong motor rotation',
            'Too long a deceleration time'
          ],
          fixes: { acc: 20 },
          code: 'oc',
          hint: 'Press Run.'
        },
        {
          title: 'Ground fault on start',
          set: () => (s.gnd = true),
          opts: [
            'Motor or cable insulation has failed',
            'Acceleration too slow',
            'Carrier frequency too low',
            'Fan dirty'
          ],
          fixes: { gnd: false },
          code: 'gnd',
          hint: 'Press Run. Megger the motor and cable with the drive output disconnected.'
        },
        {
          title: 'Trips after running a while',
          set: () => (s.fan = false),
          opts: [
            'The cooling fan has failed',
            'The motor is too small',
            'The speed reference is wrong',
            'The DC bus voltage is too high'
          ],
          fixes: { fan: true },
          code: 'ot',
          hint: 'Run at full speed (raise the simulation by waiting).'
        },
        {
          title: 'Undervoltage under load',
          set: () => (s.phaseLost = true),
          opts: [
            'An input phase is missing (blown fuse)',
            'Deceleration too fast',
            'The motor is grounded',
            'The fan is dirty'
          ],
          fixes: { phaseLost: false },
          code: 'uv',
          hint: 'Run at full speed with the load.'
        }
      ];
      let scen = null;
      const sBox = el('section', { class: 'drill', 'aria-label': 'Drive call-outs' });
      const sq = el('p', { class: 'drill-q', 'aria-live': 'polite' });
      const sArea = el('div', {});
      const sclock = el('span', { class: 'st-clock mono', text: '0:00' });
      const startScen = sc => {
        Object.assign(s, {
          run: false,
          f: 0,
          acc: 10,
          dec: 10,
          inertia: 1,
          brake: false,
          bus: 650,
          temp: 30,
          fault: '',
          phaseLost: false,
          gnd: false,
          fan: true
        });
        sc.set();
        sync();
        const t0 = performance.now();
        let stage = 'diag';
        sq.textContent = 'Call-out: ' + sc.title + '. ' + sc.hint;
        sArea.innerHTML = '';
        const opts = shuffle(sc.opts.map((t, i) => [t, i]));
        const wrap = el('div', { class: 'drill-choices' });
        opts.forEach(([t, i]) =>
          wrap.append(
            button(t, e => {
              if (stage !== 'diag') return;
              if (!s.fault)
                return (sq.textContent = 'Reproduce it first: get the drive to trip, then read the fault.');
              const ok = i === 0;
              fx().answer(ok, e.currentTarget, 15);
              if (!ok) return;
              stage = 'fix';
              sArea.append(
                button(
                  'Apply the fix and reset the drive',
                  () => {
                    Object.entries(sc.fixes).forEach(([k, v]) => (s[k] = v));
                    s.fault = '';
                    s.bus = 650;
                    s.temp = 35;
                    sync();
                    stage = 'prove';
                    sq.textContent = 'Fixed. Prove it: run it up to speed and stop it again without a trip.';
                  },
                  { class: 'primary' }
                )
              );
            })
          )
        );
        sArea.append(wrap);
        scen = {
          check: () => {
            sclock.textContent = IndKit.mmss((performance.now() - t0) / 1000);
            if (stage === 'prove' && !s.fault && !s.run && s.f < 0.5 && s.proved) {
              stage = 'done';
              const secs = (performance.now() - t0) / 1000;
              fx().win(80, 'Drive fixed in ' + IndKit.mmss(secs), sBox);
              sq.textContent = 'Proven: runs and stops cleanly. Solved in ' + IndKit.mmss(secs) + '.';
              scen = null;
            }
            if (stage === 'prove' && s.run && Math.abs(s.f - s.ref) < 0.5) s.proved = true;
          }
        };
        s.proved = false;
      };
      sBox.append(
        el('div', { class: 'drill-head' }, el('h4', { text: 'Drive call-outs' }), sclock),
        el(
          'div',
          { class: 'row' },
          ...SC.map((sc, i) => button(i + 1 + '. ' + sc.title, () => startScen(sc)))
        ),
        sq,
        sArea
      );
      const runSeg = segmented(
        'Command',
        [
          [false, 'Stop'],
          [true, 'Run']
        ],
        false,
        v => (s.run = v)
      );
      const ctl = {
        ref: range(
          'Speed reference',
          5,
          60,
          s.ref,
          1,
          v => (s.ref = v),
          v => v + ' Hz'
        ),
        acc: range(
          'Acceleration time (0 → 60 Hz)',
          1,
          40,
          s.acc,
          1,
          v => (s.acc = v),
          v => v + ' s'
        ),
        dec: range(
          'Deceleration time (60 → 0 Hz)',
          1,
          40,
          s.dec,
          1,
          v => (s.dec = v),
          v => v + ' s'
        ),
        inertia: segmented(
          'Load',
          [
            [1, 'Pump (light)'],
            [4, 'Big fan (high inertia)']
          ],
          1,
          v => (s.inertia = v)
        ),
        brake: segmented(
          'Braking resistor',
          [
            [false, 'None'],
            [true, 'Fitted']
          ],
          false,
          v => (s.brake = v)
        )
      };
      const sync = () => {
        runSeg.set(s.run);
        ctl.acc.set(s.acc);
        ctl.dec.set(s.dec);
        ctl.inertia.set(s.inertia);
        ctl.brake.set(s.brake);
      };
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, el('div', { class: 'st-chart-wrap' }, cv), face),
          el(
            'div',
            { class: 'side' },
            runSeg,
            ctl.ref,
            ctl.acc,
            ctl.dec,
            ctl.inertia,
            ctl.brake,
            button('Reset fault', () => {
              s.fault = '';
              s.bus = 650;
              fx().sound('clunk');
            })
          )
        ),
        sBox,
        drill({
          key: 'vfd',
          title: 'Challenge: drive numbers',
          rounds: 6,
          gen: () =>
            pick([
              (() => {
                const v = pick([208, 240, 400, 480, 600]);
                return {
                  q: `DC bus voltage of a drive on ${v} V AC (× 1.35)?`,
                  a: v * 1.35,
                  unit: 'V',
                  tol: 0.03,
                  explain: '1.35 × the line voltage.'
                };
              })(),
              (() => {
                const f = pick([15, 20, 30, 40, 45, 50]);
                return {
                  q: `460 V / 60 Hz motor: V/Hz output voltage at ${f} Hz?`,
                  a: (460 * f) / 60,
                  unit: 'V',
                  tol: 0.03,
                  explain: `460 × ${f} / 60.`
                };
              })(),
              (() => {
                const p = pick([2, 4, 6]),
                  f = pick([30, 45, 60]);
                return {
                  q: `Synchronous speed of a ${p}-pole motor at ${f} Hz?`,
                  a: (120 * f) / p,
                  unit: 'rpm',
                  tol: 0.001,
                  explain: '120 × f ÷ poles.'
                };
              })()
            ])
        })
      );
      render();
      return () => cancelAnimationFrame(raf);
    }
  });

  /* ======================================================== 9. MCC lineup in 3D */
  const BUCKETS = [
    ['WELL PUMP 1', 'Size 5 starter · 200 hp · 480 V', 'Breaker 600 A · overload 240 A FLA', 3],
    ['WELL PUMP 2', 'Size 5 starter · 200 hp', 'Breaker 600 A', 3],
    ['BOOSTER PUMP', 'VFD 50 hp', 'Breaker 175 A', 2],
    ['CHLORINE FEED', 'Size 1 starter · 3 hp', 'Breaker 15 A', 1],
    ['FLUORIDE FEED', 'Size 1 starter · 2 hp', 'Breaker 15 A', 1],
    ['EXHAUST FAN', 'Size 1 starter · 5 hp', 'Breaker 25 A', 1],
    ['LIGHTING XFMR', '30 kVA 480–208Y/120', 'Breaker 50 A', 1],
    ['AIR COMPRESSOR', 'Size 2 starter · 15 hp', 'Breaker 50 A', 1],
    ['SPARE', 'Space', '—', 1],
    ['MAIN', '1200 A main breaker', '65 kA SCCR', 2],
    ['SURGE PROTECTION', 'SPD 480Y/277 V', 'Breaker 30 A', 1],
    ['PANEL LP-1', 'Feeder', 'Breaker 100 A', 1]
  ];
  register('ind-mcc', {
    title: 'MCC lineup (3D) and bucket lockout',
    async mount(panel) {
      const grid = el('div', { class: 'lab-grid ws-grid' });
      const wrap = el('div', { class: 'stage-wrap' });
      const host = el('div', { class: 'stage tall' });
      wrap.append(host);
      const side = el('div', { class: 'side' });
      grid.append(wrap, side);
      panel.append(grid);
      const info = el(
        'div',
        { class: 'st-info', 'aria-live': 'polite' },
        el('p', { text: 'Click a bucket in the lineup.' })
      );
      side.append(info);
      const S = await Gfx3D.stage(host, {
        label: '3D motor control center lineup with buckets you can click',
        floor: false,
        cam: { az: 0.35, el: 0.12, r: 26, target: [0, 0, 0] },
        exposure: 0.7,
        envIntensity: 0.3,
        bgTop: '#2a2621',
        bgMid: '#1b1916',
        bgBottom: '#0f0e0c'
      });
      let findT = null;
      const meshes = [];
      if (S) {
        const k = S.k,
          T = S.THREE;
        const grey = k.mat(0x8f9497, { m: 0.4, r: 0.45 });
        const doorM = k.mat(0x9da2a5, { m: 0.35, r: 0.4 });
        const SECT = 4,
          W = 5,
          H = 18;
        let bi = 0;
        k.box(40, 0.4, 16, k.mat(0x3a3733, { r: 0.85 }), [0, -H / 2 - 0.2, 2]); // concrete floor
        for (let sct = 0; sct < SECT; sct++) {
          const x = (sct - (SECT - 1) / 2) * (W + 0.1);
          k.box(W, H, 4, grey, [x, 0, -2]);
          k.box(W, 1.6, 0.2, doorM, [x, H / 2 - 0.9, 0.1]); // top wireway
          k.box(W, 1.2, 0.2, doorM, [x, -H / 2 + 0.6, 0.1]); // bottom wireway
          let y = H / 2 - 1.8;
          while (y > -H / 2 + 1.4 && bi < BUCKETS.length) {
            const b = BUCKETS[bi];
            const h = b[3] * 2.4;
            const g = new T.Group();
            g.position.set(x, y - h / 2, 0.15);
            S.scene.add(g);
            k.box(W - 0.25, h - 0.12, 0.18, doorM, [0, 0, 0], g);
            const handle = k.box(0.35, 1.2, 0.4, k.mat(0x17130e, { r: 0.4 }), [W / 2 - 0.7, 0, 0.25], g);
            handle.rotation.z = -0.5;
            const run = k.led(0xff3b30, [-W / 2 + 0.7, h / 2 - 0.5, 0.2], g, 0.14);
            const off = k.led(0x43e37f, [-W / 2 + 1.2, h / 2 - 0.5, 0.2], g, 0.14);
            const on = b[0] !== 'SPARE' && Math.random() > 0.4;
            run.set(on);
            off.set(!on && b[0] !== 'SPARE');
            const plate = k.nameplate([b[0], b[1]], 2.6, 0.6, { cream: true });
            plate.position.set(-0.2, h / 2 - 1.1 - (b[3] > 1 ? 0.4 : 0), 0.1);
            g.add(plate);
            S.pickable(g, { bucket: bi });
            meshes.push(g);
            y -= h;
            bi++;
          }
        }
        S.onPick(o => {
          const b = BUCKETS[o.userData.bucket];
          info.innerHTML = '';
          info.append(
            el('h4', { text: b[0] }),
            el('p', { text: b[1] }),
            el('p', { class: 'small', text: b[2] })
          );
          fx().sound('clunk');
          if (findT !== null) {
            const ok = o.userData.bucket === findT;
            fx().answer(ok, host, 10);
            findQ.textContent = ok ? 'Found it! ' : 'Not that one. ';
            if (ok) nextFind();
          }
        });
      } else info.append(note('warn', 'The 3D lineup needs WebGL; the lockout game below still works.'));
      const findQ = el('p', { class: 'drill-q', 'aria-live': 'polite' });
      let found = 0;
      const nextFind = () => {
        found++;
        if (found > 5) {
          findT = null;
          findQ.textContent += 'All five found!';
          fx().win(50, 'Bucket hunt complete', host);
          return;
        }
        findT = Math.floor(Math.random() * BUCKETS.length);
        findQ.textContent += 'Find: ' + BUCKETS[findT][0] + ' (' + found + '/5)';
      };
      side.append(
        el('h4', { text: 'Bucket hunt' }),
        findQ,
        button(
          '▶ Start the hunt',
          () => {
            found = 0;
            findQ.textContent = '';
            nextFind();
          },
          { class: 'primary' }
        )
      );
      panel.append(
        order({
          key: 'mcc-loto',
          title: 'Put the bucket lockout steps in order',
          steps: [
            'Tell the operator and stop the motor with its normal control',
            'Open the bucket disconnect (handle to OFF)',
            'Open the door (the interlock now allows it)',
            'Apply your lock and tag to the disconnect handle',
            'Put on the PPE on the arc-flash label',
            'Test your meter on a known live source',
            'Test for absence of voltage on the load side, phase to phase and to ground',
            'Re-test the meter on the known live source',
            'Check for control voltage fed from elsewhere before touching'
          ]
        })
      );
      return () => S && S.dispose();
    }
  });

  /* ======================================================== 10. generator and ATS */
  register('ind-ats', {
    title: 'Standby generator and automatic transfer switch',
    mount(panel) {
      const s = { util: true, eng: 'off', pos: 'N', timer: '', left: 0, log: [], trans: 'open', speed: 4 };
      const T = { TDES: 3, START: 6, TDNE: 2, TDEN: 30, TDEC: 20, NEUT: 3 };
      const fig = el('div', { class: 'ind-fig' });
      const logEl = el('ol', { class: 'st-log mono small' });
      const say = m => {
        s.log.unshift(m);
        logEl.innerHTML = '';
        s.log.slice(0, 10).forEach(t => logEl.append(el('li', { text: t })));
      };
      let phase = 'normal',
        clockT = 0;
      const setPhase = (p, secs) => {
        phase = p;
        s.left = secs || 0;
      };
      const step = dt => {
        if (s.left > 0) s.left = Math.max(0, s.left - dt);
        const done = s.left <= 0;
        switch (phase) {
          case 'normal':
            if (!s.util) {
              say('Utility lost. Engine start delay (TDES) ' + T.TDES + ' s');
              setPhase('tdes', T.TDES);
            }
            break;
          case 'tdes':
            if (s.util) {
              say('Utility came back during TDES: no start');
              setPhase('normal');
            } else if (done) {
              s.eng = 'crank';
              fx().sound('hum');
              say('Engine cranking');
              setPhase('start', T.START);
            }
            break;
          case 'start':
            if (done) {
              s.eng = 'run';
              say('Generator at 480 V, 60 Hz. Transfer delay (TDNE) ' + T.TDNE + ' s');
              setPhase('tdne', T.TDNE);
            }
            break;
          case 'tdne':
            if (done) {
              s.pos = 'E';
              fx().sound('clunk');
              say('TRANSFERRED to emergency: load on the generator');
              setPhase('onEm');
            }
            break;
          case 'onEm':
            if (s.util) {
              say('Utility restored. Retransfer delay (TDEN) ' + T.TDEN + ' s proves it is stable');
              setPhase('tden', T.TDEN);
            }
            break;
          case 'tden':
            if (!s.util) {
              say('Utility failed again during TDEN: stay on the generator');
              setPhase('onEm');
            } else if (done) {
              if (s.trans === 'delayed') {
                s.pos = 'O';
                fx().sound('clunk');
                say(
                  'Delayed transition: load off for ' +
                    T.NEUT +
                    ' s so motors can slow and their fields decay'
                );
                setPhase('neutral', T.NEUT);
              } else {
                s.pos = 'N';
                fx().sound('clunk');
                say('RETRANSFERRED to normal. Engine cool-down (TDEC) ' + T.TDEC + ' s');
                setPhase('tdec', T.TDEC);
              }
            }
            break;
          case 'neutral':
            if (done) {
              s.pos = 'N';
              fx().sound('clunk');
              say('RETRANSFERRED to normal. Engine cool-down (TDEC) ' + T.TDEC + ' s');
              setPhase('tdec', T.TDEC);
            }
            break;
          case 'tdec':
            if (!s.util) {
              s.pos = 'E';
              say('Utility lost during cool-down: back to the generator');
              setPhase('onEm');
            } else if (done) {
              s.eng = 'off';
              say('Engine stopped. Back to normal standby');
              setPhase('normal');
            }
            break;
        }
      };
      const draw = () => {
        const live = s.pos === 'N' ? s.util : s.pos === 'E' ? s.eng === 'run' : false;
        const c = (on, a = '#ff6b1a') => (on ? a : '#3d3832');
        const arm =
          s.pos === 'N' ? 'M330 170 L300 120' : s.pos === 'E' ? 'M330 170 L360 120' : 'M330 170 L330 112';
        fig.innerHTML = `<svg viewBox="0 0 660 330" class="ind-svg" role="img" aria-label="Transfer switch one-line: utility ${s.util ? 'on' : 'off'}, generator ${s.eng}, switch at ${s.pos === 'N' ? 'normal' : s.pos === 'E' ? 'emergency' : 'neutral (off)'}">
          <circle cx="300" cy="40" r="24" fill="none" stroke="${c(s.util)}" stroke-width="4"/><text x="300" y="46" text-anchor="middle" fill="${c(s.util, '#e9e2d5')}" font-family="Barlow Condensed" font-size="16" font-weight="800">UTILITY</text>
          <path d="M300 64V110" stroke="${c(s.util)}" stroke-width="5"/>
          <circle cx="470" cy="40" r="24" fill="none" stroke="${c(s.eng === 'run', '#43e37f')}" stroke-width="4"/><text x="470" y="47" text-anchor="middle" fill="#e9e2d5" font-family="JetBrains Mono" font-size="20" font-weight="700">G</text>
          <text x="470" y="88" text-anchor="middle" fill="${s.eng === 'off' ? '#8a8276' : s.eng === 'crank' ? '#ffcc00' : '#43e37f'}" font-family="Barlow Condensed" font-size="15">${s.eng === 'off' ? 'ENGINE OFF' : s.eng === 'crank' ? 'CRANKING…' : 'RUNNING 480 V 60 Hz'}</text>
          <path d="M470 64V100H360V110" stroke="${c(s.eng === 'run', '#43e37f')}" stroke-width="5" fill="none"/>
          <rect x="270" y="100" width="120" height="90" rx="8" fill="#15130f" stroke="#5a534a" stroke-width="2"/>
          <circle cx="300" cy="118" r="5" fill="#e9e2d5"/><circle cx="360" cy="118" r="5" fill="#e9e2d5"/><circle cx="330" cy="170" r="6" fill="#e9e2d5"/>
          <path d="${arm}" stroke="#ffcc00" stroke-width="6" stroke-linecap="round"/>
          <text x="330" y="208" text-anchor="middle" fill="#cfc8bb" font-family="Barlow Condensed" font-size="15">ATS · ${s.pos === 'N' ? 'NORMAL' : s.pos === 'E' ? 'EMERGENCY' : 'NEUTRAL'}</text>
          <path d="M330 176V250" stroke="${c(live)}" stroke-width="5"/>
          <rect x="280" y="250" width="100" height="50" rx="6" fill="${live ? '#3a2a10' : '#15130f'}" stroke="${c(live, '#ffcc00')}" stroke-width="3"/>
          <text x="330" y="282" text-anchor="middle" fill="${live ? '#ffcc00' : '#8a8276'}" font-family="Barlow Condensed" font-size="17" font-weight="800">${live ? 'LOAD ON' : 'LOAD DARK'}</text>
          <text x="40" y="300" fill="#ffcc00" font-family="JetBrains Mono" font-size="15">${phase.toUpperCase()}${s.left > 0 ? '  ' + s.left.toFixed(1) + ' s' : ''}</text></svg>`;
      };
      let raf = 0,
        last = performance.now(),
        acc = 0;
      const loop = now => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.1, (now - last) / 1000) * s.speed;
        last = now;
        step(dt);
        acc += dt;
        if (acc > 0.2) {
          acc = 0;
          draw();
        }
        clockT += dt;
      };
      raf = requestAnimationFrame(loop);
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, fig, logEl),
          el(
            'div',
            { class: 'side' },
            segmented(
              'Utility',
              [
                [true, 'Utility ON'],
                [false, 'Utility FAILS']
              ],
              true,
              v => (s.util = v)
            ),
            segmented(
              'Retransfer',
              [
                ['open', 'Open transition'],
                ['delayed', 'Delayed transition']
              ],
              'open',
              v => (s.trans = v)
            ),
            segmented(
              'Simulation speed',
              [
                [1, '1×'],
                [4, '4×'],
                [10, '10×']
              ],
              4,
              v => (s.speed = v)
            ),
            el('p', {
              class: 'small',
              text: 'Timers are shortened for the lab. Real retransfer delays are often 5–30 minutes and cool-downs about 5 minutes.'
            })
          )
        ),
        order({
          key: 'ats-seq',
          title: 'Put the transfer sequence in order',
          steps: [
            'Utility voltage drops below pickup',
            'Engine start delay (TDES) times out',
            'Generator starts and reaches voltage and frequency',
            'Transfer delay (TDNE) times out',
            'Switch transfers the load to the generator',
            'Utility returns and the retransfer delay (TDEN) proves it stable',
            'Switch retransfers the load to the utility',
            'Engine runs unloaded for its cool-down (TDEC), then stops'
          ]
        })
      );
      draw();
      return () => cancelAnimationFrame(raf);
    }
  });

  /* ======================================================== 11. power quality */
  register('ind-pq', {
    title: 'Harmonics, THD and power-factor correction',
    mount(panel) {
      const h = { 3: 0, 5: 20, 7: 14 };
      const pf = { kw: 300, pf1: 0.72, pf2: 0.95 };
      const cv = el('canvas', {
        width: 640,
        height: 260,
        class: 'ind-canvas',
        role: 'img',
        'aria-label': 'Waveform built from the fundamental and harmonics, with the neutral current'
      });
      const out = el('div', { class: 'ind-out', 'aria-live': 'polite' });
      const pfOut = el('div', { class: 'ind-out' });
      const tri = el('div', { class: 'ind-fig' });
      const draw = () => {
        const g = cv.getContext('2d'),
          W = cv.width,
          H = cv.height;
        g.fillStyle = '#0b0d0a';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#2a2622';
        g.beginPath();
        g.moveTo(0, 110);
        g.lineTo(W, 110);
        g.stroke();
        const wave = (t, phs) =>
          Math.sin(t + phs) +
          (h[3] / 100) * Math.sin(3 * (t + phs)) +
          (h[5] / 100) * Math.sin(5 * (t + phs)) +
          (h[7] / 100) * Math.sin(7 * (t + phs));
        const plot = (f, col, sc, y0, lw) => {
          g.strokeStyle = col;
          g.lineWidth = lw;
          g.beginPath();
          for (let x = 0; x <= W; x += 2) {
            const t = (x / W) * 4 * Math.PI;
            const y = y0 - f(t) * sc;
            x ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.stroke();
        };
        plot(t => Math.sin(t), '#5a534a', 70, 110, 2);
        plot(t => wave(t, 0), '#ff6b1a', 70, 110, 3);
        // neutral: phases shifted by 120°: fundamentals and 5th/7th cancel, triplens add
        plot(
          t => wave(t, 0) + wave(t, (-2 * Math.PI) / 3) + wave(t, (2 * Math.PI) / 3),
          '#43e37f',
          22,
          215,
          2
        );
        g.fillStyle = '#cfc8bb';
        g.font = "13px 'Barlow Condensed', sans-serif";
        g.fillText('phase current (orange) vs pure sine (grey)', 10, 20);
        g.fillText('neutral current (green): triplens add, others cancel', 10, 250);
        const thd = Math.sqrt(h[3] ** 2 + h[5] ** 2 + h[7] ** 2);
        out.innerHTML = '';
        out.append(
          kv([
            ['Current THD', thd.toFixed(1) + ' %', thd > 20 ? 'bad' : 'hot'],
            ['RMS ÷ fundamental', Math.sqrt(1 + (thd / 100) ** 2).toFixed(3)],
            ['Neutral current ÷ phase fundamental', ((3 * h[3]) / 100).toFixed(2) + ' (3 × the 3rd harmonic)']
          ])
        );
      };
      const pfCalc = () => {
        const p1 = Math.acos(pf.pf1),
          p2 = Math.acos(pf.pf2);
        const kvar = pf.kw * (Math.tan(p1) - Math.tan(p2));
        pfOut.innerHTML = '';
        pfOut.append(
          kv([
            ['kVA before', fmtN(pf.kw / pf.pf1)],
            ['kVA after', fmtN(pf.kw / pf.pf2)],
            ['Capacitor kvar needed', fmtN(kvar), 'hot'],
            [
              'Current reduction at 480 V',
              fmtN(((pf.kw / pf.pf1 - pf.kw / pf.pf2) * 1000) / (1.732 * 480)) + ' A'
            ]
          ])
        );
        const sc = 0.5,
          q1 = pf.kw * Math.tan(p1) * sc,
          q2 = pf.kw * Math.tan(p2) * sc,
          P = pf.kw * sc;
        tri.innerHTML = `<svg viewBox="0 0 420 330" class="ind-svg" role="img" aria-label="Power triangle before and after correction">
          <path d="M20 300H${20 + P}" stroke="#ff6b1a" stroke-width="5"/><text x="${20 + P / 2 - 20}" y="322" fill="#ff6b1a" font-family="JetBrains Mono" font-size="13">${pf.kw} kW</text>
          <path d="M${20 + P} 300V${300 - q1}" stroke="#5a534a" stroke-width="4"/><path d="M20 300L${20 + P} ${300 - q1}" stroke="#5a534a" stroke-width="3" stroke-dasharray="6 4"/>
          <path d="M${20 + P} 300V${300 - q2}" stroke="#43e37f" stroke-width="5"/><path d="M20 300L${20 + P} ${300 - q2}" stroke="#ffcc00" stroke-width="4"/>
          <text x="${26 + P}" y="${300 - q1 + 14}" fill="#8a8276" font-family="Barlow Condensed" font-size="14">before PF ${pf.pf1}</text>
          <text x="${26 + P}" y="${300 - q2 + 14}" fill="#43e37f" font-family="Barlow Condensed" font-size="14">after PF ${pf.pf2}</text></svg>`;
      };
      panel.append(
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, el('div', { class: 'st-chart-wrap' }, cv), out),
          el(
            'div',
            { class: 'side' },
            range(
              '3rd harmonic',
              0,
              60,
              h[3],
              1,
              v => ((h[3] = v), draw()),
              v => v + ' %'
            ),
            range(
              '5th harmonic',
              0,
              60,
              h[5],
              1,
              v => ((h[5] = v), draw()),
              v => v + ' %'
            ),
            range(
              '7th harmonic',
              0,
              60,
              h[7],
              1,
              v => ((h[7] = v), draw()),
              v => v + ' %'
            ),
            el('p', {
              class: 'small',
              text: 'Try: 3rd at 60 % (lots of single-phase electronics): the neutral carries 1.8 × the phase fundamental.'
            })
          )
        ),
        el(
          'div',
          { class: 'lab-grid ind-grid' },
          el('div', {}, tri, pfOut),
          el(
            'div',
            { class: 'side' },
            el('h4', { text: 'Power-factor correction' }),
            range(
              'Real power',
              50,
              1000,
              pf.kw,
              10,
              v => ((pf.kw = v), pfCalc()),
              v => v + ' kW'
            ),
            range('Power factor now', 0.5, 0.95, pf.pf1, 0.01, v => ((pf.pf1 = v), pfCalc())),
            range('Target power factor', 0.85, 1, pf.pf2, 0.01, v => ((pf.pf2 = v), pfCalc()))
          )
        ),
        drill({
          key: 'pf',
          title: 'Challenge: size the capacitors',
          rounds: 6,
          gen: () => {
            const kw = pick([100, 150, 200, 250, 400, 500]),
              a = pick([0.7, 0.75, 0.8]),
              b = pick([0.9, 0.95]);
            const kvar = kw * (Math.tan(Math.acos(a)) - Math.tan(Math.acos(b)));
            return {
              q: `${kw} kW at PF ${a}: kvar needed to reach PF ${b}?`,
              a: kvar,
              unit: 'kvar',
              tol: 0.05,
              explain: `kW × (tan(acos ${a}) − tan(acos ${b})) = ${fmtN(kvar)} kvar.`
            };
          }
        })
      );
      draw();
      pfCalc();
    }
  });

  /* ======================================================== 12. hazardous locations */
  const HZ = [
    [
      'A paint spray booth interior while spraying',
      ['Class I, Division 1', 'Class I, Division 2', 'Class II, Division 1', 'Unclassified'],
      0,
      'Flammable vapour is present in normal operation.'
    ],
    [
      'A grain elevator where dust clouds form in normal operation',
      ['Class II, Division 1', 'Class I, Division 1', 'Class III', 'Class II, Division 2'],
      0,
      'Combustible dust in normal operation.'
    ],
    [
      'Around a sealed pump handling gasoline, where leaks only happen if a seal fails',
      ['Class I, Division 2', 'Class I, Division 1', 'Class II, Division 2', 'Unclassified'],
      0,
      'The hazard is present only under abnormal conditions.'
    ],
    [
      'A sawmill where wood fibres and flyings collect',
      ['Class III', 'Class II', 'Class I', 'Unclassified'],
      0,
      'Ignitable fibres and flyings.'
    ],
    [
      'Which gas group is hydrogen?',
      ['Group B', 'Group D', 'Group C', 'Group A'],
      0,
      'A acetylene, B hydrogen, C ethylene, D propane and gasoline.'
    ],
    [
      'Which dust group is grain, flour or plastic?',
      ['Group G', 'Group E', 'Group F', 'Group D'],
      0,
      'E metal, F carbonaceous, G other (grain, flour, plastics).'
    ],
    [
      'Marking "T4" means the surface temperature stays below…',
      ['135 °C', '200 °C', '85 °C', '450 °C'],
      0,
      'T1 450, T2 300, T3 200, T4 135, T5 100, T6 85 °C.'
    ],
    [
      'In Class I, Division 1, a seal is needed within how far of an enclosure with arcing parts?',
      ['18 inches', '10 feet', '3 feet', 'No seal is needed'],
      0,
      '501.15(A)(1).'
    ],
    [
      'Which protection method keeps circuit energy too low to ignite the atmosphere?',
      ['Intrinsically safe', 'Explosionproof', 'Purged', 'Dust-ignitionproof'],
      0,
      'IS circuits with barriers in the safe area.'
    ],
    [
      'Which protection method contains an internal explosion?',
      ['Explosionproof', 'Intrinsically safe', 'Nonincendive', 'Hermetically sealed'],
      0,
      'Flame paths cool escaping gases.'
    ],
    [
      'Zone 0 corresponds most closely to…',
      [
        'Gas present continuously or for long periods',
        'Gas present only if something fails',
        'Combustible dust',
        'Unclassified'
      ],
      0,
      'Zone 0 is the most hazardous gas zone; Division 1 covers Zones 0 and 1.'
    ],
    [
      'Which is NOT acceptable in a Class I, Division 1 area?',
      [
        'A general-purpose light switch',
        'An explosionproof motor rated for the group',
        'An intrinsically safe sensor',
        'A purged enclosure'
      ],
      0,
      'Ordinary switches arc in the open.'
    ]
  ];
  register('ind-hazloc', {
    title: 'Hazardous locations: classify, decode, seal',
    mount(panel) {
      const mark = el('div', { class: 'haz-mark' });
      const decode = el('div', { class: 'ind-out' });
      const MARKS = [
        ['Class I', 'Flammable gases and vapours'],
        ['Division 1', 'Hazard present in normal operation'],
        ['Groups C D', 'Ethylene, and propane/gasoline class atmospheres'],
        ['T4', 'Maximum surface temperature 135 °C'],
        [
          'Ex d IIB T4 Gb',
          'Zone system: flameproof (d), gas group IIB, T4, equipment protection level Gb (Zone 1)'
        ]
      ];
      MARKS.forEach(([m, d]) =>
        mark.append(
          button(m, () => {
            decode.innerHTML = '';
            decode.append(kv([[m, d]]));
            fx().sound('click');
          })
        )
      );
      panel.append(
        el('h4', { text: 'Decode the nameplate: "Class I, Division 1, Groups C D, T4" and an IEC marking' }),
        mark,
        decode,
        drill({
          key: 'hazloc',
          title: 'Rapid fire: classify it',
          rounds: 10,
          gen: () => {
            const [qq, ch, a, ex] = pick(HZ);
            const order2 = shuffle(ch.map((c, i) => [c, i]));
            return {
              q: qq,
              choices: order2.map(x => x[0]),
              a: order2.findIndex(x => x[1] === a),
              explain: ex
            };
          }
        })
      );
    }
  });
})();
