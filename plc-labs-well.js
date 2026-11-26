/* PLC Academy lab: the three-phase water well with an HMI faceplate. */
(() => {
  const { register, el, button, segmented, field, range, note } = PLCLabs;

  const gauge = (psi, cutIn, cutOut) => {
    const a0 = -220,
      a1 = 40; // degrees: 0 psi at -220, 100 psi at +40
    const ang = v => ((a0 + ((a1 - a0) * Math.min(v, 100)) / 100) * Math.PI) / 180;
    const pt = (v, r) => [100 + Math.cos(ang(v)) * r, 100 + Math.sin(ang(v)) * r];
    const arc = (v0, v1, r) => {
      const [x0, y0] = pt(v0, r),
        [x1, y1] = pt(v1, r);
      return `M${x0} ${y0}A${r} ${r} 0 ${ang(v1) - ang(v0) > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
    };
    let ticks = '';
    for (let v = 0; v <= 100; v += 10) {
      const [x0, y0] = pt(v, 74),
        [x1, y1] = pt(v, v % 20 ? 80 : 84);
      ticks += `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#bfb8ae" stroke-width="2"/>`;
      if (v % 20 === 0) {
        const [tx, ty] = pt(v, 62);
        ticks += `<text x="${tx}" y="${ty + 4}" text-anchor="middle" class="g-t">${v}</text>`;
      }
    }
    const [nx, ny] = pt(psi, 70);
    return `<svg viewBox="0 0 200 170" class="hmi-gauge" role="img" aria-label="Tank pressure ${psi.toFixed(0)} psi; pump starts at ${cutIn} and stops at ${cutOut}">
      <path d="${arc(0, 100, 88)}" stroke="#3a3632" stroke-width="10" fill="none"/>
      <path d="${arc(cutIn, cutOut, 88)}" stroke="#35e07a" stroke-width="10" fill="none"/>
      ${ticks}
      <path d="M100 100L${nx} ${ny}" stroke="#ff5c6c" stroke-width="4" stroke-linecap="round"/>
      <circle cx="100" cy="100" r="7" fill="#f8f5f1"/>
      <text x="100" y="140" text-anchor="middle" class="g-v">${psi.toFixed(0)}</text>
      <text x="100" y="158" text-anchor="middle" class="g-t">psi · cut-in ${cutIn} / out ${cutOut}</text>
    </svg>`;
  };

  register('well', {
    title: 'Three-phase water well with HMI',
    async mount(panel) {
      const grid = el('div', { class: 'lab-grid ws-grid' });
      const stageWrap = el('div', { class: 'stage-wrap' });
      const host = el('div', { class: 'stage tall cabinet' });
      stageWrap.append(host);
      const side = el('div', { class: 'side' });
      grid.append(stageWrap, side);
      panel.append(grid);
      const ctl = await Scenes.well(host);
      if (!ctl) {
        side.append(note('warn', 'The 3D well needs WebGL. The lessons above explain the same system.'));
        return () => {};
      }
      stageWrap.append(
        el(
          'div',
          { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
          ...[
            ['overview', 'Whole system'],
            ['pump', 'Pump and motor'],
            ['house', 'Pump house'],
            ['panel', 'Control panel'],
            ['pole', 'Power supply']
          ].map(([v, t]) => button(t, () => ctl.focus(v)))
        )
      );
      const hmi = el('div', { class: 'hmi', role: 'region', 'aria-label': 'HMI: pump station overview' });
      const hoa = segmented(
        'Hand-Off-Auto',
        [
          ['H', 'HAND'],
          ['O', 'OFF'],
          ['A', 'AUTO']
        ],
        'A',
        v => ctl.set('hoa', v)
      );
      const brk = segmented(
        'Main breaker',
        [
          [true, 'Breaker ON'],
          [false, 'OFF']
        ],
        true,
        v => ctl.set('breaker', v)
      );
      const dem = range(
        'Water used by the house',
        0,
        16,
        4,
        0.5,
        v => ctl.set('demand', v),
        v => v + ' gpm'
      );
      const spd = segmented(
        'Simulation speed',
        [
          [1, '1×'],
          [5, '5×'],
          [20, '20×']
        ],
        1,
        v => (ctl.S.speed = v)
      );
      const fsel = el(
        'select',
        {},
        ...Object.entries(ctl.FAULTS).map(([id, f]) => el('option', { value: id, text: f.label }))
      );
      fsel.onchange = () => {
        ctl.setFault(fsel.value);
        hoa.set('A');
        brk.set(true);
      };
      side.append(
        hmi,
        el('h4', { text: 'Operator controls' }),
        hoa,
        brk,
        dem,
        button('Reset trips (overload, dry-run relay, breaker)', () => ctl.set('reset')),
        field('Inject a problem', fsel),
        spd,
        el(
          'div',
          { class: 'tipbox' },
          el('b', { text: 'Try this' }),
          el(
            'ol',
            { class: 'tips' },
            el('li', {
              text: 'Leave it in AUTO and raise the water use. Watch the pressure fall to 40 psi: the pressure switch closes, the pump starts, then stops at 60.'
            }),
            el('li', {
              text: 'Inject "waterlogged tank". The pressure now swings fast and the pump short-cycles. Watch the starts per hour climb: each start heats the motor.'
            }),
            el('li', {
              text: 'Inject "low-yield well" at 20× speed. The water level drops to the intake, the current falls, and the dry-run relay trips before the pump is damaged.'
            }),
            el('li', {
              text: 'Inject "two motor leads swapped". The pump still runs, but the flow is weak and the pressure struggles. Only a flow check finds it.'
            }),
            el('li', {
              text: 'Compare the three phase currents. The HMI does the Franklin unbalance sum: average, biggest difference from the average, percent.'
            })
          )
        )
      );
      const update = c => {
        const s = c.state();
        const amps = s.amps;
        const avg = (amps[0] + amps[1] + amps[2]) / 3;
        const dev = avg ? Math.max(...amps.map(a => Math.abs(a - avg))) : 0;
        const unb = avg ? (dev / avg) * 100 : 0;
        const alarms = [];
        if (s.ol.tripped) alarms.push('OVERLOAD TRIPPED');
        if (!s.pr.ok) alarms.push('DRY RUN: ' + s.pr.why);
        if (!s.pm.ok) alarms.push('PHASE FAULT: ' + s.pm.why);
        if (s.q1.tripped) alarms.push('MAIN BREAKER TRIPPED');
        if (s.startsHour > 12) alarms.push('SHORT CYCLING: ' + s.startsHour + ' starts in the last hour');
        if (s.run && s.dir < 0) alarms.push('LOW FLOW for the current drawn: check rotation');
        hmi.innerHTML = `
          <div class="hmi-head"><b>WELL 1 · PUMP STATION</b><span class="hmi-clock">${s.hoa === 'A' ? 'AUTO' : s.hoa === 'H' ? 'HAND' : 'OFF'}</span></div>
          <div class="hmi-row">
            <div class="hmi-g">${gauge(s.psi, 40, 60)}</div>
            <div class="hmi-tiles">
              <div class="tile ${s.run ? 'on' : ''}"><span>PUMP</span><b>${s.run ? 'RUNNING' : 'STOPPED'}</b></div>
              <div class="tile"><span>FLOW</span><b>${s.flow.toFixed(1)} gpm</b></div>
              <div class="tile ${s.levelFt > s.intakeFt - 10 ? 'warn' : ''}"><span>WATER LEVEL</span><b>${s.levelFt.toFixed(0)} ft</b><i>static ${s.staticFt} ft · intake ${s.intakeFt.toFixed(0)} ft</i></div>
              <div class="tile ${s.startsHour > 12 ? 'warn' : ''}"><span>STARTS / HOUR</span><b>${s.startsHour}</b><i>run ${s.runHours.toFixed(2)} h</i></div>
            </div>
          </div>
          <div class="hmi-amps">${['L1', 'L2', 'L3']
            .map(
              (L, i) =>
                `<div class="amp"><span>${L}</span><i style="width:${Math.min(100, (amps[i] / 15) * 100)}%"></i><b>${amps[i].toFixed(1)} A</b></div>`
            )
            .join(
              ''
            )}<p class="mono small">Unbalance: average ${avg.toFixed(2)} A, largest difference ${dev.toFixed(2)} A → ${unb.toFixed(1)} %${unb > 5 ? ' (too high: roll the leads)' : ''}</p></div>
          <div class="hmi-alarms ${alarms.length ? 'active' : ''}"><b>ALARMS</b>${alarms.length ? alarms.map(a => `<div>${a}</div>`).join('') : '<div>none</div>'}</div>`;
      };
      ctl.onTick(update);
      update(ctl);
      return () => ctl.dispose();
    }
  });
})();
