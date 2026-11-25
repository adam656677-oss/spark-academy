/* PLC Academy labs, part 3: input/output wiring, data and scaling, the languages "Rosetta" lab,
   the dual-channel E-stop lab, and the troubleshooting game. */
(() => {
  const { register, el, button, segmented, field, range, note, inferIO } = PLCLabs;
  const C = PLCCalc;
  const svgNS = 'http://www.w3.org/2000/svg';

  /* ------------------------------------------------------------------ */
  /*  WIRING                                                              */
  /* ------------------------------------------------------------------ */
  const wiringSVG = (module, sensor, active, r) => {
    const sink = module === 'sinking';
    const path = sink ? 'M100 30V110H250H470V190H330V270' : 'M330 30V110H470V190H250H100V270';
    const flow = r.current;
    const sy = sink ? 110 : 190;
    const sensorName = { pnp: 'PNP sensor', npn: 'NPN sensor', dry: 'Dry contact (switch)' }[sensor];
    const sensorSub = { pnp: 'output sources +24 V', npn: 'output sinks to 0 V', dry: 'just a switch' }[
      sensor
    ];
    const lamp = r.reads ? '#4df0c6' : '#566b88';
    return `<svg class="wiring-svg" viewBox="0 0 640 300" role="img" aria-label="Wiring diagram: ${sensorName} connected to a ${module} input module. ${r.compatible ? (flow ? 'Current flows, the PLC reads 1.' : 'Compatible, sensor off, no current, the PLC reads 0.') : 'Incompatible: no current path, the PLC always reads 0.'}">
      <path d="M30 30H610M30 270H610" stroke="#cfe0f2" stroke-width="5" stroke-linecap="round"/>
      <text x="36" y="22" class="lv-tag">+24 V</text><text x="36" y="292" class="lv-tag">0 V</text>
      <path class="lv-wire ${flow ? 'on' : ''}" d="${path}" ${r.compatible ? '' : 'style="stroke:#7a3a46"'}/>
      <rect x="130" y="${sy - 26}" width="120" height="52" rx="8" fill="#12233a" stroke="${r.compatible ? '#6f8db4' : '#ff7a8a'}" stroke-width="2.5"/>
      <text x="190" y="${sy - 5}" text-anchor="middle" class="lv-boxt">${sensorName}</text>
      <text x="190" y="${sy + 14}" text-anchor="middle" class="lv-val">${sensorSub}</text>
      <text x="190" y="${sy + (sink ? -34 : 46)}" text-anchor="middle" class="lv-val">${active ? 'ACTIVATED' : 'not activated'}</text>
      <rect x="380" y="80" width="190" height="140" rx="10" fill="#0f1c2e" stroke="#6f8db4" stroke-width="2.5"/>
      <text x="475" y="72" text-anchor="middle" class="lv-tag">PLC ${module} input</text>
      <circle cx="380" cy="110" r="6" fill="#ffd166"/><circle cx="380" cy="190" r="6" fill="#ffd166"/>
      <text x="394" y="${sink ? 114 : 114}" class="lv-in">${sink ? 'IN' : 'COM'}</text><text x="394" y="194" class="lv-in">${sink ? 'COM' : 'IN'}</text>
      <circle cx="470" cy="150" r="14" fill="none" stroke="#9db4d0" stroke-width="3"/><path d="M462 142L478 158M478 142L462 158" stroke="${flow ? '#4df0c6' : '#9db4d0'}" stroke-width="0"/>
      <path d="M470 138V162M462 150H478" stroke="${flow ? '#4df0c6' : '#9db4d0'}" stroke-width="3"/>
      <text x="494" y="154" class="lv-val">opto</text>
      <circle cx="530" cy="150" r="11" fill="${lamp}" stroke="#cfe0f2" stroke-width="2"/>
      <text x="475" y="246" text-anchor="middle" class="lv-tag">PLC reads: ${r.reads}</text>
      ${r.compatible ? '' : '<text x="190" y="' + (sink ? 70 : 240) + '" text-anchor="middle" fill="#ff9aa6" font-size="30" font-weight="700">✗ no current path</text>'}
    </svg>`;
  };
  register('wiring', {
    title: 'Wiring inputs and outputs',
    mount(panel) {
      const root = el('div', { class: 'lab-wiring' });
      panel.append(root);
      let module = 'sinking',
        sensor = 'pnp',
        active = true;
      const view = el('div', { class: 'lv-host wiring' });
      const verdict = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const draw = () => {
        const r = C.wiring(module, sensor, active);
        view.innerHTML = wiringSVG(module, sensor, active, r);
        verdict.innerHTML = '';
        verdict.append(
          el('b', {
            text: r.compatible
              ? r.reads
                ? 'Works: the PLC reads 1.'
                : 'Compatible. The sensor is off, so the PLC reads 0.'
              : 'Does not work: the PLC will never read 1.'
          }),
          el('p', { text: r.why })
        );
      };
      const mod = segmented(
        'Input module type',
        [
          ['sinking', 'Sinking input'],
          ['sourcing', 'Sourcing input']
        ],
        module,
        v => ((module = v), draw())
      );
      const sen = segmented(
        'Sensor type',
        [
          ['pnp', 'PNP sensor'],
          ['npn', 'NPN sensor'],
          ['dry', 'Dry contact']
        ],
        sensor,
        v => ((sensor = v), draw())
      );
      const act = segmented(
        'Sensor state',
        [
          [true, 'Activated'],
          [false, 'Not activated']
        ],
        active,
        v => ((active = v), draw())
      );
      root.append(
        el('p', {
          class: 'small',
          text: 'Digital inputs are an opto-coupler: a tiny LED inside the module. Current has to flow through it for the PLC to read 1. Which way the current flows is what "sinking" and "sourcing" describe.'
        }),
        el('div', { class: 'row' }, mod, sen, act),
        view,
        verdict
      );
      // outputs
      const out = el('div', { class: 'lab-card' });
      const ot = el(
        'select',
        {},
        ...[
          ['relay', 'Relay output'],
          ['transistor', 'Transistor output (DC)'],
          ['triac', 'Triac output (AC)']
        ].map(([v, t]) => el('option', { value: v, text: t }))
      );
      const ol = el(
        'select',
        {},
        ...Object.entries(C.LOADS).map(([v, l]) => el('option', { value: v, text: l.name }))
      );
      const fb = el('input', { type: 'checkbox' });
      const res = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const upd = () => {
        const r = C.outputFit(ot.value, ol.value, fb.checked);
        res.innerHTML = '';
        res.append(
          el('b', { class: r.ok ? 'ok' : 'bad', text: r.ok ? 'Good match' : 'Wrong match' }),
          el('p', { text: r.msg })
        );
      };
      [ot, ol, fb].forEach(x => (x.onchange = upd));
      out.append(
        el('h4', { text: 'Output modules: pick the right switch for the load' }),
        el('div', { class: 'row' }, field('Output type', ot), field('Load', ol)),
        el('label', { class: 'check' }, fb, ' A flyback diode is fitted across the coil'),
        res
      );
      root.append(out);
      draw();
      upd();
      return () => {};
    }
  });

  /* ------------------------------------------------------------------ */
  /*  DATA                                                                */
  /* ------------------------------------------------------------------ */
  register('data', {
    title: 'Numbers inside a PLC',
    mount(panel) {
      const root = el('div', { class: 'lab-data' });
      panel.append(root);
      // 1. integer overflow
      const a = el('input', { type: 'number', value: 32767, min: -100000, max: 100000, step: 1 });
      const b = el('input', { type: 'number', value: 1, min: -100000, max: 100000, step: 1 });
      const op = el(
        'select',
        {},
        ...[
          ['+', 'A + B'],
          ['-', 'A − B'],
          ['*', 'A × B']
        ].map(([v, t]) => el('option', { value: v, text: t }))
      );
      const o1 = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const u1 = () => {
        const x = +a.value || 0,
          y = +b.value || 0;
        const wide = op.value === '+' ? x + y : op.value === '-' ? x - y : x * y;
        const w = PLCEngine.wrap16(wide);
        o1.innerHTML = '';
        o1.append(
          el('p', { class: 'mono', text: `Real answer: ${wide}   INT (16-bit) answer: ${w}` }),
          el('p', { class: 'mono', text: 'Stored bits: ' + C.toBits16(w) }),
          el('p', {
            class: w !== wide ? 'warn' : '',
            text:
              w !== wide
                ? 'OVERFLOW: the result does not fit in 16 bits (−32768 to 32767), so it wrapped around. A counter that hits 32767 and adds 1 becomes −32768.'
                : 'The result fits in a 16-bit INT.'
          })
        );
      };
      [a, b, op].forEach(x => (x.oninput = u1));
      root.append(
        el(
          'div',
          { class: 'lab-card' },
          el('h4', { text: '1. A 16-bit integer wraps around' }),
          el('p', {
            class: 'small',
            text: 'A basic INT uses 16 bits: 65,536 patterns, from −32768 to +32767. Try 32767 + 1.'
          }),
          el('div', { class: 'row' }, field('A', a), field('Operation', op), field('B', b)),
          o1
        )
      );
      u1();
      // 2. scaling
      const raw = range(
        'Raw count from the analog module',
        0,
        32000,
        19200,
        1,
        () => u2(),
        v => v
      );
      const r = { in: raw };
      const o2 = el('div', { class: 'phasecard', 'aria-live': 'off' });
      const u2 = () => {
        const v = +raw.querySelector('input').value;
        const real = C.scaleReal(v, 6400, 32000, 0, 100);
        const int = C.scaleInt16(v, 6400, 32000, 0, 100);
        const mA = v / 1600;
        o2.innerHTML = '';
        o2.append(
          el('p', { class: 'mono', text: `${v} counts = ${mA.toFixed(2)} mA` }),
          el('p', { class: 'mono', text: 'Right way (REAL math):  ' + real.toFixed(1) + ' %' }),
          el('p', {
            class: 'mono',
            text:
              'Careless 16-bit INT math: ' +
              int.value +
              ' %' +
              (int.overflow ? '   ← wrong! (' + int.step.wide + ' does not fit in 16 bits)' : '')
          }),
          el('p', {
            class: 'small',
            text: 'The formula is  % = (raw − 6400) × 100 ÷ (32000 − 6400). Doing the multiplication first in 16-bit integers overflows. Use REAL (floating-point) or 32-bit DINT, or divide first.'
          })
        );
      };
      void r;
      root.append(
        el(
          'div',
          { class: 'lab-card' },
          el('h4', { text: '2. Scaling a 4–20 mA signal' }),
          el('p', {
            class: 'small',
            text: 'In this example 4 mA = 6400 counts (0 %) and 20 mA = 32000 counts (100 %). Slide the raw count.'
          }),
          raw,
          o2
        )
      );
      u2();
      // 3. number systems
      const n = el('input', { type: 'number', value: 90, min: 0, max: 65535 });
      const o3 = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const u3 = () => {
        const v = Math.max(0, Math.min(65535, Math.trunc(+n.value || 0)));
        const bcd =
          v <= 9999
            ? String(v)
                .split('')
                .map(d => (+d).toString(2).padStart(4, '0'))
                .join(' ')
            : 'n/a (BCD only holds 0–9999 in 16 bits)';
        o3.innerHTML = '';
        o3.append(
          el('p', { class: 'mono', text: 'Binary: ' + C.toBits16(v) }),
          el('p', { class: 'mono', text: 'Hex: 16#' + v.toString(16).toUpperCase().padStart(4, '0') }),
          el('p', { class: 'mono', text: 'As a signed INT: ' + PLCEngine.wrap16(v) }),
          el('p', { class: 'mono', text: 'BCD: ' + bcd }),
          el('p', {
            class: 'small',
            text: 'Hex is a compact way to read binary (4 bits per digit). BCD stores each decimal digit in 4 bits and is common for thumbwheel switches and displays.'
          })
        );
      };
      n.oninput = u3;
      root.append(
        el(
          'div',
          { class: 'lab-card' },
          el('h4', { text: '3. Binary, hex and BCD' }),
          field('A whole number from 0 to 65535', n),
          o3
        )
      );
      u3();
      return () => {};
    }
  });

  /* ------------------------------------------------------------------ */
  /*  LANGUAGES ("Rosetta")                                               */
  /* ------------------------------------------------------------------ */
  const EXAMPLES = [
    {
      id: 'seal',
      title: 'Motor start/stop (seal-in)',
      src: '// Start/stop with seal-in\n[XIC(START) | XIC(MOTOR)] XIC(STOP) OTE(MOTOR)'
    },
    {
      id: 'logic',
      title: 'Mixed AND / OR',
      src: '// Run when (A and B) or C, but never while D is on\n[XIC(A) XIC(B) | XIC(C)] XIO(D) OTE(Y)'
    },
    {
      id: 'timer',
      title: 'On-delay with a lamp',
      src: '// Lamp 2 s after ENABLE\nXIC(ENABLE) TON(T1,2s)\nXIC(T1.DN) OTE(LAMP)'
    },
    {
      id: 'count',
      title: 'Count and alarm',
      src: '// Count 3 pulses, then raise an alarm\nXIC(PE) CTU(C1,3)\nXIC(C1.DN) OTE(ALARM)\nXIC(RESET) RES(C1)'
    }
  ];
  const fbd = rung => {
    const items = rung.root.items;
    const k = items.findIndex(
      i =>
        PLCEngine.OUTPUT_OPS.has(i.op) ||
        (i.k !== 'ins' && JSON.stringify(i).match(/"op":"(OTE|OTL|OTU|TON|TOF|RTO|CTU|RES)"/))
    );
    const conds = items.slice(0, k < 0 ? items.length : k);
    const outs = items.slice(k < 0 ? items.length : k);
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    const gate = (kids, label) => {
      const gap = 10;
      let y = 0,
        svg = '';
      const outs2 = [];
      const maxW = Math.max(...kids.map(c => c.w));
      kids.forEach(c => {
        svg += `<g transform="translate(0 ${y})">${c.svg}<path d="M${c.w} ${c.y}H${maxW + 28}" class="fbd-w"/></g>`;
        outs2.push(y + c.y);
        y += c.h + gap;
      });
      const h = y - gap,
        x = maxW + 28;
      svg += `<rect x="${x}" y="0" width="64" height="${Math.max(h, 56)}" rx="6" class="fbd-g"/><text x="${x + 32}" y="${Math.max(h, 56) / 2 + 6}" text-anchor="middle" class="fbd-t">${label}</text>`;
      return { svg, w: x + 64 + 14, h: Math.max(h, 56), y: Math.max(h, 56) / 2 };
    };
    const build = n => {
      if (n.k === 'ins') {
        const a = n.args;
        const txt =
          n.op === 'XIC'
            ? a[0]
            : n.op === 'XIO'
              ? a[0]
              : n.op === 'ONS'
                ? 'ONS ' + a[0]
                : n.op + '(' + a.join(', ') + ')';
        const w = 12 + txt.length * 8.5 + (n.op === 'XIO' ? 30 : 0);
        let svg = `<text x="4" y="26" class="fbd-t">${esc(txt)}</text>`;
        if (n.op === 'XIO')
          svg += `<path d="M${w - 30} 14V38L${w - 8} 26Z" class="fbd-g"/><circle cx="${w - 5}" cy="26" r="4" class="fbd-g"/>`;
        return { svg, w: w + 6, h: 40, y: 20 + 6 };
      }
      if (n.k === 'series') return n.items.length === 1 ? build(n.items[0]) : gate(n.items.map(build), 'AND');
      return gate(
        n.branches.map(b => build(b)),
        '≥1 OR'
      );
    };
    const tree = conds.length
      ? conds.length === 1
        ? build(conds[0])
        : gate(conds.map(build), 'AND')
      : { svg: '', w: 0, h: 40, y: 26 };
    const outTxt = outs
      .map(o => (o.k === 'ins' ? (o.op === 'OTE' ? '' : o.op + ' ') + o.args.join(', ') : '…'))
      .join('  ·  ');
    const W = tree.w + 20 + 40 + outTxt.length * 8.5;
    return `<svg class="fbd-svg" viewBox="0 0 ${W} ${tree.h + 16}" width="${W}" height="${tree.h + 16}" role="img" aria-label="Function block diagram of the first rung: ${esc(PLCEngine.toBoolean(rung.root))} gives ${esc(outTxt)}"><g transform="translate(4 8)">${tree.svg}<path d="M${tree.w} ${tree.y}H${tree.w + 28}" class="fbd-w"/><rect x="${tree.w + 28}" y="${tree.y - 18}" width="${outTxt.length * 8.5 + 20}" height="36" rx="6" class="fbd-o"/><text x="${tree.w + 38}" y="${tree.y + 6}" class="fbd-t">${esc(outTxt)}</text></g></svg>`;
  };
  register('languages', {
    title: 'One logic, four languages',
    mount(panel) {
      const root = el('div', { class: 'lab-lang' });
      panel.append(root);
      const sel = el('select', {}, ...EXAMPLES.map(e => el('option', { value: e.id, text: e.title })));
      const inputs = el('div', { class: 'inputs', role: 'group', 'aria-label': 'Inputs' });
      const lvHost = el('div', {
        class: 'lv-host',
        role: 'region',
        'aria-label': 'Ladder diagram',
        tabindex: '0'
      });
      const stPre = el('pre', { class: 'code-view' });
      const boolPre = el('pre', { class: 'code-view' });
      const fbdHost = el('div', {
        class: 'lv-host fbd',
        role: 'region',
        'aria-label': 'Function block diagram',
        tabindex: '0'
      });
      const chips = el('div', { class: 'outputs', role: 'status' });
      let prog, rt, view, io, on;
      const scan = () => {
        const phys = {};
        io.inputs.forEach(t => (phys[t] = !!on[t]));
        // run a few scans so seal-ins and timers settle
        for (let i = 0; i < 3; i++) rt.scan(phys, 1000);
        view.update(rt);
        chips.innerHTML = '';
        io.outputs.forEach(t =>
          chips.append(
            el('span', {
              class: 'chip' + (rt.mem[t] ? ' on' : ''),
              text: t + ' ' + (rt.mem[t] ? 'ON' : 'off')
            })
          )
        );
      };
      const load = id => {
        const ex = EXAMPLES.find(e => e.id === id);
        prog = PLCEngine.parse(ex.src);
        const inf = inferIO(prog);
        io = inf;
        rt = new PLCEngine.Runtime(prog, io);
        view = new LadderView.View(lvHost, prog, {});
        on = {};
        inputs.innerHTML = '';
        io.inputs.forEach(t => {
          const b = button(
            t + ': off',
            () => {
              on[t] = !on[t];
              b.setAttribute('aria-pressed', String(on[t]));
              b.textContent = t + ': ' + (on[t] ? 'on' : 'off');
              scan();
            },
            { 'aria-pressed': 'false', class: 'dev' }
          );
          inputs.append(b);
        });
        stPre.textContent = PLCEngine.toST(prog);
        boolPre.textContent = prog.rungs.map(r => PLCEngine.toBoolean(r.root)).join('\n');
        fbdHost.innerHTML = fbd(prog.rungs[0]);
        scan();
      };
      sel.onchange = () => load(sel.value);
      root.append(
        el('p', {
          class: 'small',
          text: 'IEC 61131-3 defines five languages. They are different ways to write the same logic. Flip the inputs and watch the ladder. Compare it with the other forms.'
        }),
        field('Example', sel),
        el('h4', { text: 'Inputs' }),
        inputs,
        chips,
        el(
          'div',
          { class: 'lang-grid' },
          el('div', {}, el('h4', { text: 'Ladder diagram (LD)' }), lvHost),
          el('div', {}, el('h4', { text: 'Function block diagram (FBD), first rung' }), fbdHost),
          el('div', {}, el('h4', { text: 'Structured Text (ST)' }), stPre),
          el('div', {}, el('h4', { text: 'Boolean equation (what IL and the gates express)' }), boolPre)
        ),
        el('p', {
          class: 'small',
          text: 'Instruction List (IL) is a line-by-line assembler-like form that the standard has deprecated. Sequential Function Chart (SFC) organizes steps and transitions; see the sequencing lab.'
        })
      );
      load('seal');
      return () => {};
    }
  });

  /* ------------------------------------------------------------------ */
  /*  SAFETY (dual-channel E-stop)                                        */
  /* ------------------------------------------------------------------ */
  register('safety', {
    title: 'Emergency stop: why two channels',
    mount(panel) {
      const root = el('div', { class: 'lab-safety' });
      panel.append(root);
      let st = { outputsOn: false, latched: false, tDisc: 0 };
      const inp = { estop: false, reset: false, stuck: 'none', dual: true };
      const svgHost = el('div', { class: 'lv-host wiring' });
      const msg = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const draw = () => {
        const col = v => (v ? '#4df0c6' : '#566b88');
        const bad = st.danger ? '#ff7a8a' : st.outputsOn ? '#4df0c6' : '#8aa0bd';
        svgHost.innerHTML = `<svg class="wiring-svg" viewBox="0 0 640 320" role="img" aria-label="E-stop with ${inp.dual ? 'two channels' : 'one channel'} feeding a safety relay that powers the machine. E-stop is ${inp.estop ? 'pressed' : 'released'}. Machine is ${st.outputsOn ? 'running' : 'stopped'}.">
          <rect x="30" y="90" width="150" height="150" rx="10" fill="#12233a" stroke="#6f8db4" stroke-width="2.5"/>
          <text x="105" y="80" text-anchor="middle" class="lv-tag">E-stop button</text>
          <circle cx="105" cy="165" r="34" fill="${inp.estop ? '#7a1020' : '#ff5c6c'}" stroke="#fff" stroke-width="3"/>
          <text x="105" y="171" text-anchor="middle" class="lv-in">${inp.estop ? 'PRESSED' : 'STOP'}</text>
          <path class="lv-wire ${st.ch1 ? 'on' : ''}" d="M180 130H330"/><text x="190" y="122" class="lv-val">channel 1 ${st.ch1 ? 'closed' : 'open'}${inp.stuck === 'ch1' ? ' (STUCK)' : ''}</text>
          ${inp.dual ? `<path class="lv-wire ${st.ch2 ? 'on' : ''}" d="M180 200H330"/><text x="190" y="226" class="lv-val">channel 2 ${st.ch2 ? 'closed' : 'open'}</text>` : '<text x="190" y="226" class="lv-val" fill="#ff9aa6">(no second channel)</text>'}
          <rect x="330" y="90" width="130" height="150" rx="10" fill="#0f1c2e" stroke="${st.latched ? '#ff7a8a' : '#6f8db4'}" stroke-width="2.5"/>
          <text x="395" y="80" text-anchor="middle" class="lv-tag">Safety relay</text>
          <text x="395" y="140" text-anchor="middle" class="lv-box1">${st.latched ? 'LOCKED OUT' : st.ok ? 'channels agree' : 'tripped'}</text>
          <text x="395" y="180" text-anchor="middle" class="lv-box2">monitors both</text>
          <path class="lv-wire ${st.outputsOn ? 'on' : ''}" d="M460 165H520"/>
          <rect x="520" y="110" width="100" height="110" rx="10" fill="#12233a" stroke="${bad}" stroke-width="3"/>
          <text x="570" y="100" text-anchor="middle" class="lv-tag">Machine</text>
          <g class="${st.outputsOn ? 'spin' : ''}" style="transform-origin:570px 165px"><circle cx="570" cy="165" r="26" fill="none" stroke="${bad}" stroke-width="4"/><path d="M570 139V191M544 165H596" stroke="${bad}" stroke-width="4"/></g>
          <text x="570" y="216" text-anchor="middle" class="lv-val">${st.outputsOn ? 'RUNNING' : 'stopped'}</text>
          <text x="${col ? 30 : 30}" y="290" class="lv-val" fill="#9db4d0">A normally closed button breaks the circuit when pressed, so a broken wire also stops the machine.</text>
        </svg>`;
        msg.innerHTML = '';
        msg.append(
          el('b', {
            class: st.danger ? 'bad' : '',
            text: st.danger ? 'DANGER' : st.latched ? 'FAULT' : st.outputsOn ? 'RUNNING' : 'STOPPED'
          }),
          el('p', { text: st.msg })
        );
      };
      const tick = () => {
        st = C.safetyStep(st, inp, 0.05);
        draw();
      };
      const bE = button(
        'E-stop: released',
        () => {
          inp.estop = !inp.estop;
          bE.setAttribute('aria-pressed', String(inp.estop));
          bE.textContent = 'E-stop: ' + (inp.estop ? 'PRESSED' : 'released');
        },
        { 'aria-pressed': 'false' }
      );
      const bR = button('Hold RESET', () => {}, {});
      const down = e => {
        if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return;
        inp.reset = true;
      };
      const up = () => (inp.reset = false);
      bR.addEventListener('pointerdown', down);
      bR.addEventListener('keydown', down);
      ['pointerup', 'pointerleave', 'keyup', 'blur'].forEach(ev => bR.addEventListener(ev, up));
      const wire = segmented(
        'Wiring',
        [
          [true, 'Two channels (monitored)'],
          [false, 'One channel']
        ],
        true,
        v => {
          inp.dual = v;
          st = { outputsOn: false, latched: false, tDisc: 0 };
        }
      );
      const flt = segmented(
        'Inject a fault',
        [
          ['none', 'No fault'],
          ['ch1', 'Channel 1 contact welded closed']
        ],
        'none',
        v => {
          inp.stuck = v;
          st = { outputsOn: false, latched: false, tDisc: 0 };
        }
      );
      root.append(
        el('p', {
          class: 'small',
          text: 'A single failed contact must never be able to defeat an E-stop. Safety circuits use two independent channels and a relay that checks both agree.'
        }),
        el('div', { class: 'row' }, bE, bR, wire, flt),
        svgHost,
        msg,
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', {
              text: 'Two channels, no fault: hold RESET to start the machine, then press the E-stop. It stops.'
            }),
            el('li', {
              text: 'Inject "Channel 1 welded". Release the E-stop, hold RESET, start the machine, press the E-stop: channel 2 opens, the relay drops, and it detects that the channels disagree and locks out.'
            }),
            el('li', {
              text: 'Switch to "One channel" with the same fault: the machine keeps running with the E-stop pressed. This is why one-channel E-stops are not acceptable for real hazards.'
            })
          )
        ),
        note(
          'safe',
          '<b>Learning example only.</b> Real E-stop circuits must be designed to the applicable safety standards by qualified people and use certified safety relays or safety PLCs. An ordinary PLC output is never the only thing between a person and a hazard.'
        )
      );
      draw();
      const t = setInterval(tick, 50);
      return () => clearInterval(t);
    }
  });

  /* ------------------------------------------------------------------ */
  /*  TROUBLESHOOTING                                                     */
  /* ------------------------------------------------------------------ */
  register('troubleshoot', {
    title: 'Troubleshooting game',
    mount(panel) {
      const root = el('div', { class: 'lab-trouble' });
      panel.append(root);
      let idx = 0,
        score = 0,
        answered = false;
      const order = C.SCENARIOS.slice();
      const render = () => {
        root.innerHTML = '';
        if (idx >= order.length) {
          root.append(
            el(
              'div',
              { class: 'phasecard' },
              el('b', { text: `Finished: ${score} of ${order.length} found on the first try.` }),
              el('p', {
                text: 'The method is always the same: read the symptom, look at the live data, find where the logic and the real world disagree, and fix the cause, not the symptom.'
              })
            ),
            button('Play again', () => ((idx = 0), (score = 0), render()))
          );
          return;
        }
        const sc = order[idx];
        answered = false;
        const { prog, rt } = C.runScenario(sc);
        const lvHost = el('div', {
          class: 'lv-host',
          role: 'region',
          'aria-label': 'Online ladder view',
          tabindex: '0'
        });
        const view = new LadderView.View(lvHost, prog, {});
        view.update(rt);
        const name = 'ts' + idx;
        const fb = el('div', { class: 'phasecard', 'aria-live': 'polite' });
        const form = el('form', { class: 'quiz' });
        const opts = sc.options.map((t, i) => {
          const id = name + '-' + i;
          const inp = el('input', { type: 'radio', name, id, value: i });
          return el('div', { class: 'opt' }, inp, el('label', { for: id, text: t }));
        });
        const check = button(
          'Check my answer',
          () => {
            const picked = form.querySelector('input:checked');
            if (!picked) return (fb.textContent = 'Choose an answer first.');
            const ok = +picked.value === sc.correct;
            if (!answered && ok) score++;
            answered = true;
            fb.innerHTML = '';
            fb.append(
              el('b', { class: ok ? 'ok' : 'bad', text: ok ? 'Correct.' : 'Not quite.' }),
              el('p', { text: (ok ? '' : 'Look again at the live values. ') + sc.explain })
            );
            if (ok) next.hidden = false;
          },
          { class: 'primary' }
        );
        const next = button(idx + 1 >= order.length ? 'Finish' : 'Next problem', () => (idx++, render()), {
          hidden: true
        });
        form.append(
          el('fieldset', {}, el('legend', { text: 'What is the most likely cause?' }), opts),
          el('div', { class: 'row' }, check, next)
        );
        form.onsubmit = e => e.preventDefault();
        root.append(
          el('p', { class: 'small', text: `Problem ${idx + 1} of ${order.length}` }),
          el('h4', { text: sc.title }),
          el('p', { text: 'Symptom: ' + sc.symptom }),
          el('p', { class: 'mono evidence', text: sc.evidence }),
          lvHost,
          form,
          fb
        );
      };
      render();
      return () => {};
    }
  });
})();
