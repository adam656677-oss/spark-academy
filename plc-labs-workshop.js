/* PLC Academy labs, part 4: the cabinet workshop.
   - cabinet-build: pick the right parts, mount them, wire the panel in 3D, then power it up and test it.
   - cabinet-fix: eight ready-built cabinets with a hidden fault; measure with the multimeter, diagnose, repair.
   Both run the real PanelSim simulation on whatever wiring is actually in the cabinet. */
(() => {
  const { register, el, button, segmented, field, note } = PLCLabs;
  const D = PanelDesigns;
  const SAVE = 'spark-plc-workshop-v1';
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(SAVE)) || {};
    } catch (e) {
      return {};
    }
  };
  const save = v => {
    try {
      localStorage.setItem(SAVE, JSON.stringify(Object.assign(load(), v)));
    } catch (e) {}
  };
  const nice = t => t.replace('.', ' ');

  /* ------------------------------------------------------------------ schematic (SVG) */
  const schematic = adv => {
    const y0 = 40;
    const rail = (x1, x2, y) => `<path d="M${x1} ${y}H${x2}" class="sc-w"/>`;
    const contact = (x, y, label, nc) =>
      `<g><path d="M${x - 14} ${y}H${x - 6}M${x + 6} ${y}H${x + 14}M${x - 6} ${y - 10}V${y + 10}M${x + 6} ${y - 10}V${y + 10}" class="sc-s"/>${nc ? `<path d="M${x - 10} ${y + 10}L${x + 10} ${y - 10}" class="sc-s"/>` : ''}<text x="${x}" y="${y - 16}" class="sc-t">${label}</text></g>`;
    const coil = (x, y, label) =>
      `<g><circle cx="${x}" cy="${y}" r="13" class="sc-s" fill="none"/><text x="${x}" y="${y + 4}" class="sc-t">${label}</text></g>`;
    const lamp = (x, y, label) =>
      `<g><circle cx="${x}" cy="${y}" r="12" class="sc-s" fill="none"/><path d="M${x - 8} ${y - 8}L${x + 8} ${y + 8}M${x + 8} ${y - 8}L${x - 8} ${y + 8}" class="sc-s"/><text x="${x}" y="${y - 18}" class="sc-t">${label}</text></g>`;
    const fuse = (x, y, label) =>
      `<g><rect x="${x - 14}" y="${y - 6}" width="28" height="12" rx="3" class="sc-s" fill="none"/><path d="M${x - 14} ${y}H${x + 14}" class="sc-s"/><text x="${x}" y="${y - 12}" class="sc-t">${label}</text></g>`;
    let s = `<svg class="schematic" viewBox="0 0 980 ${adv ? 470 : 420}" role="img" aria-label="Schematic of the well pump panel. Power: L1 L2 L3 through main breaker Q1, contactor K1 and overload OL1 to the motor. Control: transformer X1 through fuse F3, phase monitor contact, the Hand-Off-Auto switch, the pressure switch in Auto, the overload contact${adv ? ', the dry-run relay contact' : ''} to the K1 coil and back to X2. The RUN lamp is fed through K1's auxiliary contact.">`;
    // power circuit
    s += `<text x="20" y="22" class="sc-h">Power circuit (480 V)</text>`;
    ['L1', 'L2', 'L3'].forEach((L, i) => {
      const x = 60 + i * 40;
      s += `<text x="${x}" y="${y0}" class="sc-t">${L}</text><path d="M${x} ${y0 + 6}V${y0 + 320}" class="sc-w"/>`;
      s += `<path d="M${x - 8} ${y0 + 40}L${x + 8} ${y0 + 30}" class="sc-s"/>`;
      s += `<path d="M${x - 8} ${y0 + 120}L${x + 6} ${y0 + 106}" class="sc-s"/>`;
      s += `<rect x="${x - 7}" y="${y0 + 190}" width="14" height="22" class="sc-s" fill="none"/>`;
    });
    s += `<text x="190" y="${y0 + 40}" class="sc-t" text-anchor="start">Q1 main breaker</text><text x="190" y="${y0 + 116}" class="sc-t" text-anchor="start">K1 contacts</text><text x="190" y="${y0 + 205}" class="sc-t" text-anchor="start">OL1 heaters (Class 10)</text>`;
    s += `<circle cx="100" cy="${y0 + 350}" r="30" class="sc-s" fill="none"/><text x="100" y="${y0 + 355}" class="sc-t">M 3~</text><text x="190" y="${y0 + 355}" class="sc-t" text-anchor="start">submersible motor, 9.6 A</text>`;
    // control circuit
    const cx = 420;
    s += `<text x="${cx}" y="22" class="sc-h">Control circuit (120 V)</text>`;
    s += `<text x="${cx}" y="${y0 + 10}" class="sc-t">X1</text><text x="950" y="${y0 + 10}" class="sc-t">X2</text>`;
    s += `<path d="M${cx} ${y0 + 18}V${adv ? 420 : 370}M950 ${y0 + 18}V${adv ? 420 : 370}" class="sc-rail"/>`;
    const r1 = y0 + 60;
    s +=
      rail(cx, cx + 30, r1) +
      fuse(cx + 44, r1, 'F3') +
      rail(cx + 58, cx + 90, r1) +
      contact(cx + 104, r1, 'PM1 11-14') +
      rail(cx + 118, cx + 150, r1);
    s += `<text x="${cx + 175}" y="${r1 - 18}" class="sc-t">HOA</text>`;
    s += contact(cx + 175, r1, 'H') + rail(cx + 189, cx + 360, r1);
    s +=
      `<path d="M${cx + 150} ${r1}V${r1 + 60}" class="sc-w"/>` +
      rail(cx + 150, cx + 161, r1 + 60) +
      contact(cx + 175, r1 + 60, 'A') +
      rail(cx + 189, cx + 230, r1 + 60) +
      contact(cx + 244, r1 + 60, 'PS1') +
      rail(cx + 258, cx + 360, r1 + 60) +
      `<path d="M${cx + 360} ${r1}V${r1 + 60}" class="sc-w"/>`;
    s += `<text x="${cx + 244}" y="${r1 + 92}" class="sc-t">closes below cut-in</text>`;
    s += contact(cx + 374, r1, 'OL1 95-96', true) + rail(cx + 388, adv ? cx + 410 : cx + 500, r1);
    if (adv) s += contact(cx + 424, r1, 'PR1 11-12') + rail(cx + 438, cx + 500, r1);
    s += coil(cx + 514, r1, 'K1') + rail(cx + 527, 950, r1);
    const r3 = y0 + 190;
    s +=
      rail(cx, cx + 90, r3) +
      contact(cx + 104, r3, 'K1 13-14') +
      rail(cx + 118, cx + 500, r3) +
      lamp(cx + 514, r3, 'RUN') +
      rail(cx + 526, 950, r3);
    if (adv) {
      const r4 = y0 + 260;
      s +=
        rail(cx, cx + 90, r4) +
        contact(cx + 104, r4, 'OL1 97-98') +
        rail(cx + 118, cx + 500, r4) +
        lamp(cx + 514, r4, 'FAULT') +
        rail(cx + 526, 950, r4);
      const r5 = y0 + 330;
      s +=
        rail(cx, cx + 500, r5) +
        `<rect x="${cx + 490}" y="${r5 - 14}" width="48" height="28" class="sc-s" fill="none"/><text x="${cx + 514}" y="${r5 + 4}" class="sc-t">PR1</text>` +
        rail(cx + 538, 950, r5);
      s += `<text x="${cx + 300}" y="${r5 - 18}" class="sc-t">dry-run relay supply (A1-A2)</text>`;
    }
    s += `<text x="${cx}" y="${adv ? 452 : 402}" class="sc-t" text-anchor="start">X2 is bonded to ground at the terminal strip. Transformer TR1: H1-H2 480 V (fused F1, F2), X1-X2 120 V.</text>`;
    return s + '</svg>';
  };
  PLCLabs.schematic = schematic;

  /* ------------------------------------------------------------------ shared: meter + controls */
  const meterWidget = (getPanel, view) => {
    const st = { mode: 'VAC', red: null, black: null };
    const lcd = el(
      'div',
      { class: 'lcd', 'aria-live': 'polite' },
      el('span', { class: 'lcd-val', text: '---' }),
      el('span', { class: 'lcd-unit', text: 'V~' })
    );
    const probesTxt = el('p', { class: 'small mono' });
    const noteP = el('p', { class: 'small' });
    const modes = segmented(
      'Meter mode',
      [
        ['VAC', 'V~'],
        ['VDC', 'V⎓'],
        ['OHM', 'Ω'],
        ['MEG', 'MΩ insulation'],
        ['AMP', 'A clamp']
      ],
      'VAC',
      m => {
        st.mode = m;
        st.red = st.black = null;
        view && view.probe('red', null);
        view && view.probe('black', null);
        read();
      }
    );
    const read = () => {
      const p = getPanel();
      const unit = { VAC: 'V~', VDC: 'V⎓', OHM: 'Ω', MEG: 'MΩ', AMP: 'A' }[st.mode];
      lcd.querySelector('.lcd-unit').textContent = unit;
      if (!p) return;
      let r = { text: '---' };
      if (st.mode === 'AMP' ? st.red : st.red && st.black) r = p.measure(st.red, st.black, st.mode);
      lcd.querySelector('.lcd-val').textContent = r.text.replace(/ ?(V AC|V DC|Ω|MΩ|A)$/, '');
      lcd.classList.toggle('danger', r.text === 'DANGER');
      probesTxt.textContent =
        st.mode === 'AMP'
          ? 'Clamp: ' + (st.red ? nice(st.red) : 'click a motor lead terminal (U, V, W)')
          : 'Red probe: ' +
            (st.red ? nice(st.red) : '–') +
            '   Black probe: ' +
            (st.black ? nice(st.black) : '–');
      noteP.textContent = r.note || '';
      return r;
    };
    const touch = term => {
      if (st.mode === 'AMP') st.red = term;
      else if (!st.red || (st.red && st.black)) {
        st.red = term;
        st.black = null;
      } else st.black = term;
      view && view.probe('red', st.red);
      view && view.probe('black', st.mode === 'AMP' ? null : st.black);
      const r = read();
      if (r && r.value !== null && r.value !== undefined && (st.mode === 'AMP' || st.black))
        wrap.dispatchEvent(
          new CustomEvent('reading', { detail: { mode: st.mode, a: st.red, b: st.black, r } })
        );
    };
    const pickA = el('select', { 'aria-label': 'Red probe terminal' });
    const pickB = el('select', { 'aria-label': 'Black probe terminal' });
    const fill = () => {
      const p = getPanel();
      if (!p) return;
      const opts = p.terms().filter(t => !/^(SUP|M1|PS1|S1|PL1|PL2)\./.test(t));
      [pickA, pickB].forEach(s => {
        s.innerHTML = '';
        s.append(el('option', { value: '', text: '–' }));
        opts.forEach(t => s.append(el('option', { value: t, text: nice(t) })));
      });
    };
    const kb = el(
      'details',
      { class: 'meter-kb' },
      el('summary', { text: 'Place the probes with the keyboard' }),
      el(
        'div',
        { class: 'row' },
        field('Red', pickA),
        field('Black', pickB),
        button('Measure', () => {
          st.red = null;
          st.black = null;
          if (pickA.value) touch(pickA.value);
          if (pickB.value && st.mode !== 'AMP') touch(pickB.value);
        })
      )
    );
    const wrap = el(
      'div',
      { class: 'meter' },
      el(
        'div',
        { class: 'meter-head' },
        el('b', { text: 'Multimeter' }),
        button('Clear probes', () => {
          st.red = st.black = null;
          view && view.probe('red', null);
          view && view.probe('black', null);
          read();
        })
      ),
      lcd,
      modes,
      probesTxt,
      noteP,
      kb
    );
    wrap.touch = touch;
    wrap.read = read;
    wrap.fill = fill;
    wrap.st = st;
    return wrap;
  };

  const controlsWidget = (getPanel, onChange) => {
    const pw = segmented(
      'Main breaker Q1',
      [
        ['on', 'Breaker ON'],
        ['off', 'OFF (locked out)']
      ],
      'on',
      v => {
        const p = getPanel();
        p.set('Q1', { on: v === 'on' });
        onChange();
      }
    );
    const hoa = segmented(
      'Hand-Off-Auto selector',
      [
        ['H', 'HAND'],
        ['O', 'OFF'],
        ['A', 'AUTO']
      ],
      'O',
      v => {
        getPanel().set('S1', { pos: v });
        onChange();
      }
    );
    const ps = segmented(
      'Tank pressure (pressure switch)',
      [
        ['low', 'Pressure low: switch closed'],
        ['high', 'Pressure high: open']
      ],
      'high',
      v => {
        getPanel().set('PS1', { closed: v === 'low' });
        onChange();
      }
    );
    const reset = button('Reset overload / breaker', () => {
      const p = getPanel();
      p.set('OL1', { tripped: false, heat: 0 });
      if (p.get('Q1').s.tripped) p.set('Q1', { tripped: false });
      onChange();
    });
    const box = el(
      'div',
      { class: 'ctrls' },
      el('h4', { text: 'Main breaker' }),
      pw,
      el('h4', { text: 'Door selector' }),
      hoa,
      el('h4', { text: 'In the field' }),
      ps,
      reset
    );
    box.sync = () => {
      const p = getPanel();
      pw.set(p.get('Q1').s.on ? 'on' : 'off');
      hoa.set(p.get('S1').s.pos);
      ps.set(p.get('PS1').s.closed ? 'low' : 'high');
    };
    return box;
  };

  /** reveal = false shows only what a technician can see or hear (fault-finding mode). */
  const statusWidget = (getPanel, reveal = true) => {
    const box = el('div', { class: 'phasecard', 'aria-live': 'off' });
    box.update = () => {
      const p = getPanel();
      if (!p) return;
      const m = p.motor().s;
      const k1 = p.get('K1').s,
        ol = p.get('OL1').s,
        pm = p.get('PM1').s;
      const motor = m.run
        ? m.dir > 0
          ? 'running forwards'
          : 'running BACKWARDS'
        : m.single
          ? 'humming on two phases (single-phasing)'
          : 'stopped';
      box.innerHTML = '';
      if (!reveal) {
        const lamps = [
          p.get('PL1').s.lit ? 'RUN lamp on' : 'RUN lamp off',
          ol.tripped ? 'overload trip flag showing' : 'overload flag clear',
          pm.ok
            ? 'phase monitor: green OK light'
            : p.utility.on
              ? 'phase monitor: red FAULT light'
              : 'phase monitor dark'
        ];
        box.append(
          el('b', { text: 'What you can see and hear' }),
          el('p', {
            text: `Motor ${m.run ? (m.dir > 0 ? 'running' : 'running (water flow weak)') : 'stopped'}. Contactor K1 ${k1.closed ? 'pulled in (clunk)' : 'not pulled in'}. ${lamps.join('. ')}. Main breaker ${p.get('Q1').s.tripped ? 'TRIPPED' : p.get('Q1').s.on ? 'on' : 'off'}.`
          })
        );
        const ev = p.events.filter(e => /tripped|Short|Ground fault/.test(e)).slice(-1);
        if (ev.length)
          box.append(
            el('p', {
              class: 'warn',
              text:
                'You heard something: ' +
                (/Ground|Short/.test(ev[0]) ? 'a loud snap from the breaker.' : 'a click from the overload.')
            })
          );
        return;
      }
      box.append(
        el('b', { text: 'Motor ' + motor }),
        el('p', {
          class: 'mono',
          text: `Amps U ${m.amps[0].toFixed(1)}  V ${m.amps[1].toFixed(1)}  W ${m.amps[2].toFixed(1)}   K1 ${k1.closed ? 'pulled in' : 'open'}${k1.burnt ? ' (coil burnt)' : ''}`
        }),
        el('p', {
          class: 'mono',
          text: `OL1 ${ol.tripped ? 'TRIPPED' : 'ok'} (set ${ol.set} A)   PM1 ${pm.ok ? 'OK' : pm.why}   F3 ${p.get('F3').s.blown ? 'BLOWN' : 'ok'}   Q1 ${p.get('Q1').s.tripped ? 'TRIPPED' : p.get('Q1').s.on ? 'on' : 'off'}`
        })
      );
      const ev = p.events.slice(-3);
      if (ev.length)
        box.append(
          el(
            'ul',
            { class: 'events' },
            ev.map(e => el('li', { text: e }))
          )
        );
    };
    return box;
  };

  const layoutShell = panel => {
    const grid = el('div', { class: 'lab-grid ws-grid' });
    const stageWrap = el('div', { class: 'stage-wrap' });
    const host = el('div', { class: 'stage tall cabinet' });
    stageWrap.append(host);
    const side = el('div', { class: 'side' });
    grid.append(stageWrap, side);
    panel.append(grid);
    return { host, side, stageWrap };
  };
  const views = view =>
    el(
      'div',
      { class: 'seg', role: 'group', 'aria-label': 'Camera views' },
      ...[
        ['overview', 'Whole cabinet'],
        ['top', 'Top row'],
        ['middle', 'Contactor'],
        ['strip', 'Terminal strip'],
        ['door', 'Door']
      ].map(([v, t]) => button(t, () => view.focus(v)))
    );

  /* ------------------------------------------------------------------ BUILD */
  register('cabinet-build', {
    title: 'Cabinet workshop: build a well pump panel',
    async mount(panel, opts = {}) {
      let adv = !!opts.advanced;
      const { host, side, stageWrap } = layoutShell(panel);
      const design = () => D.design(adv);
      let def = design();
      const strip = Object.keys(D.LAYOUT).filter(id => !D.LAYOUT[id].slot && (adv || !D.LAYOUT[id].advanced));
      const slotIds = () =>
        Object.keys(D.LAYOUT).filter(id => D.LAYOUT[id].slot && (adv || !D.LAYOUT[id].advanced));
      const view = await PanelView.create(host, { mode: 'build', mount: strip });
      if (!view) {
        side.append(note('warn', 'The 3D cabinet needs WebGL. You can still study the schematic below.'));
        panel.append(el('div', { class: 'lv-host' }, el('div', { html: schematic(adv) })));
        return () => {};
      }
      let step = 1,
        userWires = [],
        color = 'black',
        firstTerm = null,
        assisted = false,
        sim = null;
      const chosen = {}; // slot -> part
      let onSlot = null,
        onTerm = null,
        onWire = null;
      view.on('slot', id => onSlot && onSlot(id));
      view.on('terminal', t => onTerm && onTerm(t));
      view.on('wire', (i, w) => onWire && onWire(i, w));
      const stepTabs = segmented(
        'Mission step',
        [
          [1, '1 · Parts'],
          [2, '2 · Wiring'],
          [3, '3 · Power up and test']
        ],
        1,
        v => go(v)
      );
      const body = el('div', { class: 'ws-body' });
      const levelSeg = segmented(
        'Panel',
        [
          [false, 'Basic panel'],
          [true, 'With dry-run protection']
        ],
        adv,
        v => {
          adv = v;
          reset();
        }
      );
      side.append(el('div', { class: 'row' }, levelSeg), stepTabs, body);
      stageWrap.append(views(view));
      const sch = el(
        'details',
        { class: 'st sch' },
        el('summary', { text: 'Show the schematic (the drawing you are building from)' }),
        el('div', { class: 'sch-host', html: schematic(adv) })
      );
      panel.append(sch);

      const simPanel = () => sim;
      const meter = meterWidget(simPanel, view);
      const status = statusWidget(simPanel);
      const ctrls = controlsWidget(simPanel, () => (refreshSim(), checklist()));

      const reset = () => {
        Object.keys(view.parts).forEach(id => view.unmount(id));
        def = design();
        Object.keys(D.LAYOUT)
          .filter(id => !D.LAYOUT[id].slot && (adv || !D.LAYOUT[id].advanced))
          .forEach(view.mount);
        Object.keys(chosen).forEach(k2 => delete chosen[k2]);
        userWires = [];
        sim = null;
        view.setPanel(null);
        sch.querySelector('.sch-host').innerHTML = schematic(adv);
        go(1);
      };
      const mountedAll = () => slotIds().every(id => chosen[id]);
      const buildSim = () => {
        const comps = def.components.map(c => {
          const part = chosen[c.id];
          return part && part.params
            ? Object.assign({}, c, { params: Object.assign({}, c.params, part.params) })
            : c;
        });
        sim = new PanelSim.Panel({ components: comps, wires: def.fixed.concat(userWires), fla: def.fla });
        sim.set('Q1', { on: true });
        view.setPanel(sim);
        meter.fill();
      };

      /* step 1: parts */
      const step1 = () => {
        body.innerHTML = '';
        const remaining = slotIds().filter(id => !chosen[id]);
        let part = null;
        const msg = el('div', { class: 'phasecard', 'aria-live': 'polite' });
        msg.append(
          el('b', {
            text: 'Pick a part, then click a glowing slot in the cabinet (or choose the slot from the list).'
          }),
          el('p', {
            text: `${slotIds().length - remaining.length} of ${slotIds().length} slots filled. Read the specs: some parts in the bin are wrong for this job.`
          })
        );
        const slotSel = el('select');
        const fillSlots = () => {
          slotSel.innerHTML = '';
          slotIds()
            .filter(id => !chosen[id])
            .forEach(id => slotSel.append(el('option', { value: id, text: D.LAYOUT[id].name })));
        };
        fillSlots();
        const bin = el('div', { class: 'bin', role: 'list' });
        D.PARTS.filter(p => adv || !p.advanced).forEach(p => {
          const used = Object.values(chosen).filter(c => c.id === p.id).length;
          const left = (p.count || 1) - used;
          const b = button(
            p.name + (p.count ? ` (×${Math.max(0, left)})` : ''),
            () => {
              part = p;
              bin.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false'));
              b.setAttribute('aria-pressed', 'true');
              view.showSlots(slotIds().filter(id => !chosen[id]));
            },
            { 'aria-pressed': 'false', disabled: left <= 0 && !!p.ok }
          );
          bin.append(el('div', { role: 'listitem' }, b));
        });
        const place = id => {
          if (!part) return (msg.querySelector('b').textContent = 'First pick a part from the bin.');
          if (chosen[id]) return;
          msg.innerHTML = '';
          if (part.wrong) {
            msg.append(
              el('b', { class: 'bad', text: 'That part is wrong for this panel.' }),
              el('p', { text: part.wrong })
            );
            return;
          }
          if (!part.ok.includes(id)) {
            msg.append(
              el('b', { class: 'bad', text: 'Right part, wrong place.' }),
              el('p', {
                text: `That slot is for ${D.LAYOUT[id].name}. ${part.name} belongs in ${part.ok.map(x => D.LAYOUT[x].name).join(' or ')}.`
              })
            );
            return;
          }
          chosen[id] = part;
          view.mount(id);
          view.showSlots([]);
          step1();
          if (mountedAll()) {
            body.prepend(
              el(
                'div',
                { class: 'phasecard' },
                el('b', { class: 'ok', text: 'All parts mounted.' }),
                el('p', { text: 'Next: wire the panel. Open step 2.' })
              )
            );
            save({ mounted: true });
          }
        };
        onSlot = place;
        onTerm = null;
        onWire = null;
        body.append(
          msg,
          el('h4', { text: 'Parts bin' }),
          bin,
          el(
            'div',
            { class: 'row' },
            field('Slot', slotSel),
            button('Mount here', () => place(slotSel.value))
          ),
          button('Mount all the right parts for me', () => {
            slotIds().forEach(id => {
              if (!chosen[id]) {
                chosen[id] = D.PARTS.find(p => p.ok && p.ok.includes(id));
                view.mount(id);
              }
            });
            assisted = true;
            step1();
          })
        );
      };

      /* step 2: wiring */
      const wireList = el('ol', { class: 'wirelist' });
      const step2 = () => {
        body.innerHTML = '';
        if (!mountedAll()) {
          body.append(note('warn', 'Mount all the parts first (step 1).'));
          return;
        }
        if (!sim) buildSim();
        const res = el('div', { class: 'phasecard', 'aria-live': 'polite' });
        res.append(
          el('b', { text: 'Click a terminal, then the terminal it connects to.' }),
          el('p', {
            text: 'Follow the schematic below the cabinet. Each wire you add is routed through the duct. Click a wire to remove it.'
          })
        );
        const cols = segmented(
          'Wire colour',
          [
            ['black', 'Black (480 V power)'],
            ['red', 'Red (120 V control)'],
            ['white', 'White (X2 grounded)'],
            ['green', 'Green (ground)']
          ],
          color,
          v => (color = v)
        );
        const from = el('select'),
          to = el('select');
        const terms = sim.terms().filter(t => view.termPos(t));
        [from, to].forEach(s => terms.forEach(t => s.append(el('option', { value: t, text: nice(t) }))));
        const check = () => {
          const r = PanelSim.checkWiring(def, def.wires, def.fixed.concat(userWires));
          res.innerHTML = '';
          res.append(
            el('b', {
              class: r.ok ? 'ok' : '',
              text: r.ok
                ? 'Wiring matches the schematic!'
                : `${r.done} of ${r.total} connections are complete.`
            })
          );
          if (r.wrong.length)
            res.append(
              el('p', {
                class: 'warn',
                text:
                  'Miswired: ' +
                  r.wrong.map(g => g.map(part => part.map(nice).join(' + ')).join('  ⟷  ')).join(';  ') +
                  '. These points should not be connected to each other.'
              })
            );
          if (r.ok) {
            save({ wired: true });
            res.append(el('p', { text: 'Next: power up and test (step 3).' }));
          }
          return r;
        };
        const hint = () => {
          const r = check();
          if (!r.missing.length) return;
          const g = r.missing[0];
          res.append(el('p', { text: `Hint: ${nice(g[0][0])} must be connected to ${nice(g[1][0])}.` }));
        };
        const listWires = () => {
          wireList.innerHTML = '';
          userWires.forEach((w, i) =>
            wireList.append(
              el(
                'li',
                {},
                el('span', { class: 'swatch ' + w.color }),
                ` ${nice(w.a)} → ${nice(w.b)} `,
                button('Remove', () => removeWire(i), { class: 'mini' })
              )
            )
          );
        };
        const addWire = (a, b) => {
          if (a === b) return;
          userWires.push({ a, b, color });
          sim.wires.push({ a, b, color, id: 'U' + userWires.length });
          sim.solve();
          view.redrawWires();
          listWires();
          meter.fill();
        };
        const removeWire = i => {
          const w = userWires.splice(i, 1)[0];
          sim.wires = sim.wires.filter(x => !(x.a === w.a && x.b === w.b && !x.fixed));
          sim.solve();
          view.redrawWires();
          listWires();
        };
        onSlot = null;
        onTerm = t => {
          if (!firstTerm) {
            firstTerm = t;
            view.select(t);
          } else {
            addWire(firstTerm, t);
            firstTerm = null;
            view.select(null);
          }
        };
        onWire = (i, w) => {
          if (!w || w.fixed) return;
          const j = userWires.findIndex(x => x.a === w.a && x.b === w.b);
          if (j >= 0) removeWire(j);
        };
        body.append(
          res,
          cols,
          el(
            'div',
            { class: 'row' },
            button('Check my wiring', check, { class: 'primary' }),
            button('Hint', hint),
            button('Finish the wiring for me', () => {
              const r = PanelSim.checkWiring(def, def.wires, def.fixed.concat(userWires));
              userWires = def.student.map(w => Object.assign({}, w));
              sim.wires = def.fixed.concat(userWires).map(w => Object.assign({}, w));
              sim.solve();
              view.redrawWires();
              listWires();
              assisted = true;
              check();
              void r;
            })
          ),
          el(
            'details',
            { class: 'st' },
            el('summary', { text: 'Add a wire with the keyboard' }),
            el(
              'div',
              { class: 'row' },
              field('From', from),
              field('To', to),
              button('Add wire', () => addWire(from.value, to.value))
            )
          ),
          el('h4', { text: `Your wires (${userWires.length})` }),
          wireList
        );
        listWires();
      };

      /* step 3: test */
      const checks = el('ul', { class: 'checklist' });
      const done = {};
      const checklist = () => {
        if (!sim) return;
        const m = sim.motor().s,
          s1 = sim.get('S1').s.pos,
          ps = sim.get('PS1').s.closed;
        if (s1 === 'O' && !m.run) done.off = true;
        if (s1 === 'H' && m.run && m.dir > 0) done.hand = true;
        if (s1 === 'A' && ps && m.run) done.autoOn = true;
        if (s1 === 'A' && !ps && !m.run && done.autoOn) done.autoOff = true;
        const items = [
          ['off', 'In OFF the motor stays stopped'],
          ['hand', 'In HAND the motor runs, forwards'],
          ['autoOn', 'In AUTO with low pressure, the pump starts'],
          ['autoOff', 'In AUTO with high pressure, the pump stops'],
          ['volts', 'Measure 120 V of control power (X1 to X2)'],
          ['amps', 'Clamp a motor lead and read the running current']
        ];
        checks.innerHTML = '';
        items.forEach(([k2, t]) =>
          checks.append(el('li', { class: done[k2] ? 'done' : '' }, (done[k2] ? '✓ ' : '○ ') + t))
        );
        if (items.every(([k2]) => done[k2])) {
          checks.append(
            el(
              'li',
              { class: 'done big' },
              assisted
                ? '★ Panel commissioned (with some help). Try again without the helper buttons for the full badge.'
                : '★ Panel commissioned! You built and tested a three-phase pump panel.'
            )
          );
          save({ ['built_' + (adv ? 'adv' : 'basic')]: assisted ? 'assisted' : 'solo' });
          if (window.SparkFX)
            SparkFX.win(
              assisted ? 150 : 300,
              assisted ? 'Panel commissioned!' : 'Panel commissioned with no help!'
            );
        }
      };
      meter.addEventListener('reading', e => {
        const { mode, r } = e.detail;
        if (mode === 'VAC' && Math.abs(r.value - 120) < 6) done.volts = true;
        if (mode === 'AMP' && r.value > 5) done.amps = true;
        checklist();
      });
      const refreshSim = () => {
        status.update();
        meter.read();
      };
      const step3 = () => {
        body.innerHTML = '';
        if (!mountedAll() || !sim) {
          body.append(note('warn', 'Mount the parts and wire the panel first.'));
          return;
        }
        const r = PanelSim.checkWiring(def, def.wires, def.fixed.concat(userWires));
        if (!r.ok)
          body.append(
            note(
              'warn',
              'Your wiring does not match the schematic yet. You can still power up: the simulator runs YOUR wiring, so mistakes behave like they would in real life (fuses blow, nothing starts...).'
            )
          );
        onSlot = null;
        onWire = null;
        onTerm = t => meter.touch(t);
        body.append(el('h4', { text: 'Commissioning checklist' }), checks, status, ctrls, meter);
        ctrls.sync();
        checklist();
      };

      const go = s => {
        step = s;
        stepTabs.set(s);
        view.showSlots(s === 1 ? slotIds().filter(id => !chosen[id]) : []);
        view.door(s === 3 ? 0.98 : 1);
        if (s === 1) step1();
        if (s === 2) step2();
        if (s === 3) step3();
      };
      go(1);
      const tick = setInterval(() => {
        if (sim && step === 3) {
          sim.step(0.2);
          status.update();
          meter.read();
          checklist();
        }
      }, 200);
      return () => {
        clearInterval(tick);
        view.dispose();
      };
    }
  });

  /* ------------------------------------------------------------------ FIX */
  register('cabinet-fix', {
    title: 'Cabinet workshop: find and fix the fault',
    async mount(panel) {
      const { host, side, stageWrap } = layoutShell(panel);
      const def = D.design(false);
      const view = await PanelView.create(host, {
        mode: 'fault',
        mount: Object.keys(D.LAYOUT).filter(id => !D.LAYOUT[id].advanced)
      });
      if (!view) {
        side.append(
          note(
            'warn',
            'The 3D cabinet needs WebGL. The schematic below still helps you reason about the faults.'
          )
        );
        panel.append(el('div', { class: 'lv-host' }, el('div', { html: schematic(false) })));
        return () => {};
      }
      stageWrap.append(views(view));
      let sim = null,
        fault = null,
        readings = 0,
        wrongGuesses = 0,
        solved = false;
      const simPanel = () => sim;
      const meter = meterWidget(simPanel, view);
      const status = statusWidget(simPanel, false);
      const ctrls = controlsWidget(simPanel, () => (status.update(), meter.read()));
      meter.addEventListener('reading', () => readings++);
      view.on('terminal', t => meter.touch(t));
      const body = el('div', { class: 'ws-body' });
      const picker = el('div', { class: 'fault-pick', role: 'list' });
      const solvedSet = () => load().faults || {};
      const drawPicker = () => {
        picker.innerHTML = '';
        D.FAULTS.forEach((f, i) =>
          picker.append(
            el(
              'div',
              { role: 'listitem' },
              button(`${i + 1}. ${f.title}${solvedSet()[f.id] ? ' ✓' : ''}`, () => start(f), {
                'aria-pressed': String(fault === f)
              })
            )
          )
        );
      };
      const start = f => {
        fault = f;
        solved = false;
        readings = 0;
        wrongGuesses = 0;
        sim = new PanelSim.Panel({ components: def.components, wires: def.wires, fla: def.fla });
        f.apply(sim);
        sim.solve();
        view.setPanel(sim);
        meter.fill();
        ctrls.sync();
        drawPicker();
        drawBody();
      };
      const drawBody = () => {
        body.innerHTML = '';
        if (!fault) {
          body.append(
            el(
              'div',
              { class: 'phasecard' },
              el('b', { text: 'Pick a faulty cabinet above.' }),
              el('p', {
                text: 'Each one is a real-world fault. Use the controls to reproduce the symptom, the meter to find where the voltage stops, then choose your diagnosis.'
              })
            )
          );
          return;
        }
        const form = el('form', { class: 'quiz' });
        const name = 'fx-' + fault.id;
        const fb = el('div', { class: 'phasecard', 'aria-live': 'polite' });
        fault.options.forEach((o, i) => {
          const id = name + i;
          form.append(
            el(
              'div',
              { class: 'opt' },
              el('input', { type: 'radio', name, id, value: i }),
              el('label', { for: id, text: o })
            )
          );
        });
        const fixBtn = button(
          fault.fix.label,
          () => {
            fault.fix.do(sim);
            sim.set('Q1', { tripped: false });
            sim.set('OL1', { tripped: false, heat: 0 });
            sim.solve();
            view.redrawWires();
            fb.append(
              el('p', {
                text: 'Repaired. Now prove it: put the selector in HAND and check the motor runs forwards.'
              })
            );
            fixBtn.disabled = true;
            solved = 'fixed';
          },
          { class: 'primary', hidden: true }
        );
        form.append(
          el(
            'div',
            { class: 'row' },
            button(
              'Check my diagnosis',
              () => {
                const p = form.querySelector('input:checked');
                if (!p) return (fb.textContent = 'Choose a diagnosis first.');
                fb.innerHTML = '';
                if (+p.value === fault.correct) {
                  fb.append(el('b', { class: 'ok', text: 'Correct.' }), el('p', { text: fault.explain }));
                  fixBtn.hidden = false;
                } else {
                  wrongGuesses++;
                  fb.append(
                    el('b', { class: 'bad', text: 'Not that one.' }),
                    el('p', { text: 'Keep measuring. ' + fault.hint })
                  );
                }
              },
              { class: 'primary' }
            ),
            button('Hint', () => (fb.textContent = fault.hint))
          )
        );
        form.onsubmit = e => e.preventDefault();
        body.append(
          el('div', { class: 'phasecard' }, el('b', { text: fault.title }), el('p', { text: fault.symptom })),
          status,
          ctrls,
          meter,
          el('h4', { text: 'Your diagnosis' }),
          form,
          fixBtn,
          fb
        );
        status.update();
      };
      side.append(el('h4', { text: 'Faulty cabinets' }), picker, body);
      panel.append(
        el(
          'details',
          { class: 'st sch' },
          el('summary', { text: 'Show the schematic' }),
          el('div', { class: 'sch-host', html: schematic(false) })
        )
      );
      drawPicker();
      drawBody();
      const tick = setInterval(() => {
        if (!sim) return;
        sim.step(0.2);
        status.update();
        meter.read();
        if (solved === 'fixed' && sim.motor().s.run && sim.motor().s.dir > 0) {
          solved = true;
          const f = solvedSet();
          f[fault.id] = { readings, wrongGuesses };
          save({ faults: f });
          if (window.SparkFX) SparkFX.win(Math.max(40, 120 - wrongGuesses * 20), 'Cabinet fixed and proven!');
          body.prepend(
            el(
              'div',
              { class: 'phasecard' },
              el('b', { class: 'ok', text: '★ Fault fixed and proven.' }),
              el('p', {
                text: `You took ${readings} meter readings and made ${wrongGuesses} wrong guess${wrongGuesses === 1 ? '' : 'es'}. Pick another cabinet.`
              })
            )
          );
          drawPicker();
        }
      }, 200);
      return () => {
        clearInterval(tick);
        view.dispose();
      };
    }
  });
})();
