/* PLC Academy labs, part 2: the 3D plant labs (conveyor, tank, starter, traffic, network).
   Each pairs a 3D scene with controls, a live ladder view of the program that is really running it,
   and a timing diagram. */
(() => {
  const { register, el, button, segmented, field, range, note, mountStage } = PLCLabs;

  const gridOf = panel => {
    const grid = el('div', { class: 'lab-grid' });
    const stageWrap = el('div', { class: 'stage-wrap' });
    const side = el('div', { class: 'side' });
    grid.append(stageWrap, side);
    panel.append(grid);
    return { stageWrap, side };
  };
  const noGL = side =>
    side.append(
      note(
        'warn',
        'The 3D view needs WebGL, so this lab cannot run in this browser. The Ladder workbench practises the same logic.'
      )
    );
  const labeled = (title, node) => el('div', {}, el('h4', { text: title }), node);

  /** Keeps a ladder view and trace in step with a scene's engine, rebuilding them when the program changes. */
  const liveLogic = (panel, ctl, tracksFor, opts = {}) => {
    const lvHost = el('div', {
      class: 'lv-host',
      role: 'region',
      'aria-label': 'Live ladder diagram',
      tabindex: '0'
    });
    if (opts.maxHeight) lvHost.style.maxHeight = opts.maxHeight;
    const trHost = el('div', { class: 'trace-host' });
    panel.append(
      labeled('The ladder program that is running this plant (power flow is live)', lvHost),
      labeled('Timing diagram', trHost)
    );
    let view, trace;
    const build = () => {
      if (trace) trace.dispose();
      trHost.innerHTML = '';
      view = new LadderView.View(lvHost, ctl.prog, { inputs: [] });
      trace = new LadderView.Trace(trHost, tracksFor(ctl), { keep: 160, dt: 80, noTime: true });
    };
    build();
    ctl.onScan((c, rebuilt) => {
      if (rebuilt) build();
      if (!c.rt.flows) return;
      view.update(c.rt);
      trace.push(opts.mem ? opts.mem(c) : c.rt.mem);
    });
    return { dispose: () => trace && trace.dispose() };
  };
  const toggleBtn = (label, on, off, fn) => {
    const b = button(label, () => fn(b), { 'aria-pressed': 'false' });
    return b;
  };

  /* ---------------------------- conveyor ---------------------------- */
  register('conveyor', {
    title: 'Conveyor and carton packer',
    async mount(panel) {
      const { stageWrap, side } = gridOf(panel);
      const { ctl } = await mountStage(stageWrap, Scenes.conveyor, 'tall');
      if (!ctl) return (noGL(side), () => {});
      const status = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const bStart = toggleBtn('START button: released', 0, 0, () => ctl.toggle('START'));
      const bStop = toggleBtn('STOP button: released', 0, 0, () => ctl.toggle('STOP'));
      const pre = segmented(
        'Boxes per carton',
        [
          [2, '2'],
          [3, '3'],
          [4, '4'],
          [6, '6']
        ],
        3,
        v => ctl.setPreset(v)
      );
      const spawn = el('input', { type: 'checkbox', checked: true });
      spawn.onchange = () => ctl.setSpawn(spawn.checked);
      const fault = el(
        'select',
        {},
        el('option', { value: '', text: 'Working normally' }),
        el('option', { value: 'stuck', text: 'Sensor stuck ON (dirty lens)' }),
        el('option', { value: 'dead', text: 'Sensor dead (reads OFF)' })
      );
      fault.onchange = () => ctl.setFault(fault.value);
      const spd = segmented(
        'Speed',
        [
          [0.5, '0.5×'],
          [1, '1×'],
          [2, '2×'],
          [4, '4×']
        ],
        1,
        v => (ctl.S.speed = v)
      );
      const focus = el(
        'div',
        { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
        ...[
          ['overview', 'Overview'],
          ['eye', 'Photo-eye'],
          ['carton', 'Carton'],
          ['panel', 'Controls']
        ].map(([v, t]) => button(t, () => ctl.focus(v)))
      );
      side.append(
        status,
        el('div', { class: 'row' }, bStart, bStop),
        pre,
        el('label', { class: 'check' }, spawn, ' Feed boxes onto the belt'),
        field('Inject a fault', fault),
        spd,
        focus,
        button('Reset plant', () => {
          ctl.reset();
          fault.value = '';
        }),
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', { text: 'Click START (then click it again to release). Watch RUN seal in on rung 1.' }),
            el('li', {
              text: 'Count the boxes. Why does the counter go up only once per box, even though the beam is blocked for a while? (ONS: one scan.)'
            }),
            el('li', {
              text: 'When C1 reaches its preset the belt pauses and the full carton is swapped for 2 s, then C1 is reset by T1.DN.'
            }),
            el('li', {
              text: 'Inject "Sensor stuck ON". The count stops. What would a real technician check first?'
            }),
            el('li', {
              text: 'Inject "Sensor dead". Boxes drop into the carton but the count stays at 0 and the carton never swaps.'
            })
          )
        )
      );
      const mem = c => Object.assign({}, c.rt.mem, { CNT: c.rt.mem['C1.ACC'] || 0 });
      const live = liveLogic(
        panel,
        ctl,
        c => [
          { tag: 'START', label: 'START' },
          { tag: 'RUN', label: 'RUN', color: '#ffd166' },
          { tag: 'BELT', label: 'BELT', color: '#ffd166' },
          { tag: 'EYE', label: 'EYE beam' },
          { tag: 'CNT', label: 'C1 count', kind: 'num', max: c.preset, color: '#e0d6c5' },
          { tag: 'SWAP', label: 'SWAP', color: '#ffd166' }
        ],
        { mem }
      );
      ctl.onScan(c => {
        bStart.setAttribute('aria-pressed', String(c.dev.START));
        bStop.setAttribute('aria-pressed', String(c.dev.STOP));
        bStart.textContent = 'START button: ' + (c.dev.START ? 'pressed' : 'released');
        bStop.textContent = 'STOP button: ' + (c.dev.STOP ? 'pressed' : 'released');
        const o = c.rt.physOut,
          m = c.rt.mem;
        status.innerHTML = '';
        status.append(
          el('b', {
            text: o.SWAP
              ? 'Swapping the full carton'
              : o.BELT
                ? 'Belt running'
                : o.RUN
                  ? 'Belt paused'
                  : 'Line stopped'
          }),
          el('p', {
            text:
              'Boxes counted: ' +
              (m['C1.ACC'] || 0) +
              ' of ' +
              c.preset +
              '. ' +
              (c.fault === 'stuck'
                ? 'The sensor is stuck ON, so the PLC sees one endless box.'
                : c.fault === 'dead'
                  ? 'The sensor reads OFF, so the PLC sees no boxes at all.'
                  : '')
          })
        );
      });
      return () => {
        live.dispose();
        ctl.dispose();
      };
    }
  });

  /* ------------------------------ tank ------------------------------ */
  register('tank', {
    title: 'Analog control: the water tank',
    async mount(panel) {
      const { stageWrap, side } = gridOf(panel);
      const { ctl } = await mountStage(stageWrap, Scenes.tank, 'tall');
      if (!ctl) return (noGL(side), () => {});
      const chain = el('div', { class: 'phasecard', 'aria-live': 'off' });
      const modeSeg = segmented(
        'Control mode',
        [
          ['onoff', 'ON/OFF (PLC ladder)'],
          ['pid', 'PID loop'],
          ['manual', 'Manual']
        ],
        'onoff',
        m => {
          ctl.setMode(m);
          show();
        }
      );
      const lo = range(
        'Pump starts below',
        5,
        60,
        30,
        1,
        v => ctl.setBand(Math.min(v, ctl.hi - 5), ctl.hi),
        v => v + ' %'
      );
      const hiR = range(
        'Pump stops above',
        40,
        95,
        70,
        1,
        v => ctl.setBand(ctl.lo, Math.max(v, ctl.lo + 5)),
        v => v + ' %'
      );
      const sp = range(
        'Setpoint (PID)',
        10,
        90,
        60,
        1,
        v => (ctl.sp = v),
        v => v + ' %'
      );
      const kp = range(
        'Kp (proportional)',
        0,
        10,
        3,
        0.1,
        v => (ctl.kp = v),
        v => v.toFixed(1)
      );
      const ki = range(
        'Ki (integral)',
        0,
        1,
        0.25,
        0.05,
        v => (ctl.ki = v),
        v => v.toFixed(2)
      );
      const dem = range(
        'Outlet demand (draw-off)',
        0,
        100,
        50,
        1,
        v => (ctl.demand = v / 100),
        v => v + ' %'
      );
      const man = range(
        'Manual pump output',
        0,
        100,
        60,
        1,
        v => (ctl.manual = v / 100),
        v => v + ' %'
      );
      const fault = el(
        'select',
        {},
        el('option', { value: '', text: 'Working normally' }),
        el('option', { value: 'break', text: 'Transmitter wire broken (0 mA)' }),
        el('option', { value: 'stuck', text: 'Transmitter stuck at 12 mA' })
      );
      fault.onchange = () => ctl.setFault(fault.value);
      const spd = segmented(
        'Speed',
        [
          [1, '1×'],
          [2, '2×'],
          [4, '4×'],
          [8, '8×']
        ],
        1,
        v => (ctl.S.speed = v)
      );
      const focus = el(
        'div',
        { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
        ...[
          ['overview', 'Overview'],
          ['sensor', 'Transmitter'],
          ['pump', 'Pump'],
          ['panel', 'PLC readout']
        ].map(([v, t]) => button(t, () => ctl.focus(v)))
      );
      const groups = { onoff: [lo, hiR], pid: [sp, kp, ki], manual: [man] };
      const show = () =>
        Object.entries(groups).forEach(([m, list]) => list.forEach(n => (n.hidden = m !== ctl.mode)));
      side.append(
        chain,
        modeSeg,
        lo,
        hiR,
        sp,
        kp,
        ki,
        man,
        dem,
        field('Inject a fault', fault),
        spd,
        focus,
        button('Reset tank', () => (ctl.reset(), (fault.value = ''))),
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', {
              text: 'ON/OFF mode: watch the level saw-tooth between the two limits. Narrow the band: the pump cycles faster (more wear). Widen it: the level swings more.'
            }),
            el('li', {
              text: 'PID mode: set a setpoint and raise the draw-off. PID holds the level steady by adjusting the pump smoothly. Try Ki = 0: the level settles below the setpoint (offset).'
            }),
            el('li', {
              text: 'Inject "wire broken". The reading drops to 0 mA, below 3.6 mA: the PLC flags a fault and stops the pump. This is why live zero (4 mA) is used.'
            }),
            el('li', {
              text: 'Why does the program also use the high-level float switch? Because a stuck or scaled signal must never be the only protection against overflow.'
            })
          )
        )
      );
      show();
      const mem = c => ({
        LEVEL: c.scaled,
        SP: c.mode === 'pid' ? c.sp : c.mode === 'onoff' ? (c.lo + c.hi) / 2 : 0,
        PUMP: c.u * 100,
        LSH: +c.lsh,
        LT_FAULT: +c.rt.physOut.LT_FAULT
      });
      const live = liveLogic(
        panel,
        ctl,
        () => [
          { tag: 'LEVEL', label: 'Level %', kind: 'num', max: 100, color: '#62f292' },
          { tag: 'SP', label: 'Setpoint / mid-band', kind: 'num', max: 100, color: '#d8cbb6' },
          { tag: 'PUMP', label: 'Pump %', kind: 'num', max: 100, color: '#ffd166' },
          { tag: 'LT_FAULT', label: 'Fault', color: '#ff7a7a' }
        ],
        { mem }
      );
      ctl.onScan(c => {
        chain.innerHTML = '';
        chain.append(
          el('b', { text: 'The analog chain' }),
          el('p', {
            class: 'mono',
            text: `Level ${(c.h * 100).toFixed(1)} %  →  ${c.mA.toFixed(2)} mA  →  raw ${c.raw}  →  scaled ${c.scaled.toFixed(1)} %`
          }),
          el('p', {
            text: c.rt.physOut.LT_FAULT
              ? 'FAULT: current is below 3.6 mA, so the PLC treats the transmitter as broken and shuts the pump off.'
              : c.lsh
                ? 'High-level float switch tripped: the pump is forced off.'
                : c.mode === 'pid'
                  ? 'PID: the pump speed is adjusted continuously to match the setpoint.'
                  : c.mode === 'onoff'
                    ? 'ON/OFF: the pump is fully on or fully off.'
                    : 'Manual: you set the pump output.'
          })
        );
      });
      return () => {
        live.dispose();
        ctl.dispose();
      };
    }
  });

  /* ----------------------------- starter ----------------------------- */
  register('starter', {
    title: 'Motor starter: contactors and star-delta',
    async mount(panel) {
      const { stageWrap, side } = gridOf(panel);
      const { ctl } = await mountStage(stageWrap, Scenes.starter, 'tall');
      if (!ctl) return (noGL(side), () => {});
      ctl.S.speed = 0.6;
      const status = el('div', { class: 'phasecard', 'aria-live': 'polite' });
      const modeSeg = segmented(
        'Starting method',
        [
          ['dol', 'Direct on line'],
          ['sd', 'Star-delta'],
          ['sdu', 'Star-delta, no interlock']
        ],
        'sd',
        v => {
          if (v === 'dol') ctl.setMode('dol');
          else ctl.setMode('stardelta', v === 'sd');
          live.rebuild();
        }
      );
      const bStart = toggleBtn('START: released', 0, 0, () => ctl.toggle('START'));
      const bStop = toggleBtn('STOP: released', 0, 0, () => ctl.toggle('STOP'));
      const trip = button('Reset the breaker', () => ctl.resetTrip());
      const spd = segmented(
        'Speed',
        [
          [0.25, '0.25×'],
          [0.6, '0.6×'],
          [1, '1×'],
          [2, '2×']
        ],
        0.6,
        v => (ctl.S.speed = v)
      );
      const focus = el(
        'div',
        { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
        ...[
          ['overview', 'Overview'],
          ['motor', 'Motor'],
          ['contactors', 'Contactors'],
          ['terminals', 'Terminals']
        ].map(([v, t]) => button(t, () => ctl.focus(v)))
      );
      side.append(
        status,
        modeSeg,
        el('div', { class: 'row' }, bStart, bStop, trip),
        spd,
        focus,
        button('Reset', () => ctl.reset()),
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', {
              text: 'Direct on line: START. The motor draws a big surge (about 6× running current) while it accelerates.'
            }),
            el('li', {
              text: 'Star-delta: START. Windings are in star for 4 s (one-third the starting current and torque), then switch to delta. Watch the red link bars move in the terminal box.'
            }),
            el('li', {
              text: 'The rotating field: three coil pairs light in turn (red, yellow, blue). The white arrow is the combined field. The rotor chases it.'
            }),
            el('li', {
              text: 'Pick "no interlock". At the switch-over the star and delta contactors are briefly closed together: a phase-to-phase short circuit. The interlock and dead time in the safe program prevent it. (Simulation only.)'
            })
          )
        )
      );
      const live = (() => {
        const lvHost = el('div', {
          class: 'lv-host',
          role: 'region',
          'aria-label': 'Live ladder diagram',
          tabindex: '0'
        });
        const trHost = el('div', { class: 'trace-host' });
        panel.append(
          labeled('The ladder program that is running this starter', lvHost),
          labeled('Timing diagram', trHost)
        );
        let view, trace;
        const rebuild = () => {
          trace && trace.dispose();
          trHost.innerHTML = '';
          view = new LadderView.View(lvHost, ctl.prog, { inputs: [] });
          trace = new LadderView.Trace(
            trHost,
            [
              { tag: 'RUN', label: 'RUN' },
              { tag: 'K1', label: 'K1 main', color: '#ffd166' },
              { tag: 'K2', label: 'K2 star', color: '#ffd166' },
              { tag: 'K3', label: 'K3 delta', color: '#ffd166' },
              { tag: 'SPEED', label: 'Speed %', kind: 'num', max: 100, color: '#62f292' },
              { tag: 'AMPS', label: 'Current × rated', kind: 'num', max: 6.5, color: '#ff8a8a' }
            ],
            { keep: 220, dt: 80, noTime: true }
          );
        };
        rebuild();
        return {
          rebuild,
          update: c => (
            view.update(c.rt),
            trace.push(Object.assign({}, c.rt.mem, { SPEED: c.speed * 100, AMPS: c.current }))
          ),
          dispose: () => trace && trace.dispose()
        };
      })();
      ctl.onScan((c, rebuilt) => {
        if (rebuilt) live.rebuild();
        if (c.rt.flows) live.update(c);
        bStart.setAttribute('aria-pressed', String(c.dev.START));
        bStop.setAttribute('aria-pressed', String(c.dev.STOP));
        bStart.textContent = 'START: ' + (c.dev.START ? 'pressed' : 'released');
        bStop.textContent = 'STOP: ' + (c.dev.STOP ? 'pressed' : 'released');
        const o = c.rt.physOut;
        status.innerHTML = '';
        status.append(
          el('b', {
            text: c.tripped
              ? 'BREAKER TRIPPED'
              : c.powered
                ? c.vf < 1
                  ? 'Running in STAR'
                  : 'Running in DELTA / direct'
                : 'Motor off'
          }),
          el('p', {
            class: 'mono',
            text: `Speed ${(c.speed * 100).toFixed(0)} %   Line current ${c.current.toFixed(1)} × rated   K1 ${o.K1 ? 'on' : 'off'}  K2 ${o.K2 ? 'on' : 'off'}  K3 ${o.K3 ? 'on' : 'off'}`
          }),
          c.event ? el('p', { class: 'warn', text: c.event }) : ''
        );
      });
      return () => {
        live.dispose();
        ctl.dispose();
      };
    }
  });

  /* ----------------------------- traffic ----------------------------- */
  register('traffic', {
    title: 'Sequencing: the traffic-light controller',
    async mount(panel) {
      const { stageWrap, side } = gridOf(panel);
      const { ctl } = await mountStage(stageWrap, Scenes.traffic, 'tall');
      if (!ctl) return (noGL(side), () => {});
      ctl.S.speed = 1;
      const steps = el('ol', { class: 'steps-diagram', 'aria-label': 'Sequence steps' });
      const defs = [
        ['S1', 'North–south GREEN', 'T1', 6000],
        ['S2', 'North–south YELLOW', 'T2', 2000],
        ['S3', 'East–west GREEN', 'T3', 6000],
        ['S4', 'East–west YELLOW', 'T4', 2000]
      ];
      const items = defs.map(([id, name, t, ms]) => {
        const li = el(
          'li',
          {},
          el('b', { text: id }),
          ' ' + name,
          el('span', { class: 'tm' }),
          el('span', { class: 'bar' }, el('i'))
        );
        steps.append(li);
        return { id, t, ms, li };
      });
      const run = toggleBtn('RUN: on', 0, 0, b => {
        ctl.setRun(!ctl.run);
        b.setAttribute('aria-pressed', String(!ctl.run));
        b.textContent = 'RUN: ' + (ctl.run ? 'on' : 'off (all red)');
      });
      run.setAttribute('aria-pressed', 'false');
      const cars = el('input', { type: 'checkbox', checked: true });
      cars.onchange = () => (ctl.cars = cars.checked);
      const spd = segmented(
        'Speed',
        [
          [1, '1×'],
          [2, '2×'],
          [4, '4×']
        ],
        1,
        v => (ctl.S.speed = v)
      );
      side.append(
        el('p', {
          class: 'small',
          text: 'This is a sequencer: one "step" bit is true at a time, each step has a timer, and when the timer finishes the next step is set and this one is cleared.'
        }),
        steps,
        el(
          'div',
          { class: 'row' },
          run,
          button('Restart', () => ctl.reset())
        ),
        el('label', { class: 'check' }, cars, ' Show traffic'),
        spd,
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', {
              text: 'Find the rungs that move from step to step. Each sets the NEXT step first, then clears its own. Why that order? (Rungs run top to bottom: if the step cleared itself first, the "set next" rung would no longer be true.)'
            }),
            el('li', { text: 'Turn RUN off. All steps clear and every light goes red: a safe default.' }),
            el('li', {
              text: 'Notice the yellow step: both directions are red for no overlap in this simple version. Real controllers add an "all-red clearance" step. How would you add one?'
            })
          )
        )
      );
      const live = liveLogic(
        panel,
        ctl,
        () => [
          { tag: 'S1', label: 'S1 NS green' },
          { tag: 'S2', label: 'S2 NS yellow' },
          { tag: 'S3', label: 'S3 EW green' },
          { tag: 'S4', label: 'S4 EW yellow' },
          { tag: 'NS_G', label: 'NS green', color: '#7dffcb' },
          { tag: 'EW_G', label: 'EW green', color: '#7dffcb' }
        ],
        { maxHeight: '420px' }
      );
      ctl.onScan(c => {
        const m = c.rt.mem;
        items.forEach(it => {
          const on = !!m[it.id];
          it.li.classList.toggle('on', on);
          if (on) it.li.setAttribute('aria-current', 'step');
          else it.li.removeAttribute('aria-current');
          const acc = m[it.t + '.ACC'] || 0;
          it.li.querySelector('.tm').textContent = on
            ? ' ' + (acc / 1000).toFixed(1) + ' / ' + it.ms / 1000 + ' s'
            : '';
          it.li.querySelector('i').style.width = on ? Math.min(100, (acc / it.ms) * 100) + '%' : '0%';
        });
      });
      return () => {
        live.dispose();
        ctl.dispose();
      };
    }
  });

  /* ----------------------------- network ----------------------------- */
  register('network', {
    title: 'Industrial networks and protocols',
    async mount(panel) {
      const { stageWrap, side } = gridOf(panel);
      const { ctl } = await mountStage(stageWrap, Scenes.network, 'tall');
      if (!ctl) return (noGL(side), () => {});
      const card = el('div', { class: 'infocard', 'aria-live': 'polite' });
      const modes = segmented(
        'Protocol',
        [
          ['modbus', 'Modbus TCP'],
          ['eip', 'EtherNet/IP'],
          ['profinet', 'PROFINET'],
          ['opcua', 'OPC UA'],
          ['mqtt', 'MQTT']
        ],
        'modbus',
        m => ctl.setMode(m)
      );
      const nodeBtns = el(
        'div',
        { class: 'seg', role: 'group', 'aria-label': 'Devices on the network' },
        ...Object.entries(ctl.nodes).map(([id, n]) => button(n.name, () => ctl.focus(id))),
        button('Overview', () => ctl.focus(null))
      );
      const draw = () => {
        const i = ctl.info();
        card.innerHTML = '';
        card.append(el('h4', { text: i.title }), el('p', { text: i.text }));
        if (ctl.selected)
          card.append(
            el('p', {
              class: 'see',
              text: ctl.nodes[ctl.selected].name + ': ' + ctl.nodes[ctl.selected].info
            })
          );
      };
      ctl.onChange(draw);
      side.append(
        card,
        modes,
        el('h4', { text: 'Look at a device' }),
        nodeBtns,
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', {
              text: 'Compare "ask and answer" (Modbus polling) with "scheduled exchange" (EtherNet/IP, PROFINET) and "push on change" (OPC UA, MQTT).'
            }),
            el('li', {
              text: 'Which would you pick for a drive that must get a new setpoint every few milliseconds? Which for a dashboard in another country?'
            })
          )
        ),
        note(
          'safe',
          '<b>Security:</b> never connect a control network straight to the internet. Use firewalls, separate networks and authentication.'
        )
      );
      draw();
      return () => ctl.dispose();
    }
  });
})();
