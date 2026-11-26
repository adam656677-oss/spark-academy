/* PLC Academy 3D scene: a well station control panel with a reduced-voltage autotransformer starter.
   Modelled on a photo of a real panel: the parts and their positions follow it, the roles of some parts are
   inferred from the labels that could be read (BACK SPIN TR-1, CHLORINATOR TR-3, CPT-500VA, #2 FLUORIDE
   PUMP, CHL. PUMP, X-FORMER FEEDER, NEUTRAL BUSS). The scene draws what StationSim decides. */
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Every part you can click: where it sits (x, y on the backplate, z out from it) and what to know. */
  const PARTS = [
    {
      id: 'Q0',
      asset: 'mccb_large',
      pos: [3.6, 5.6, 1.1],
      name: 'Q0 · Main breaker',
      what: 'The large molded-case breaker with the rotary handle. The incoming 480 V service lands on top. Turning it off (and locking it) kills everything in the panel, so this is your lockout point.',
      test: 'Measure line-side L1–L2, L2–L3 and L3–L1 at the top lugs: about 480 V each. These lugs stay live with Q0 off: only the utility can kill them.'
    },
    {
      id: 'Q1',
      asset: 'breaker_op',
      pos: [9.2, 5.6, 1.0],
      name: 'Q1 · Motor breaker (door-operated)',
      what: 'A 400 A breaker with a flange operating mechanism: the arm reaches the handle on the door, and the door cannot open with it on. It feeds the big contactors and gives the motor short-circuit and ground-fault protection.',
      test: 'Load side T1–T2, T2–T3, T3–T1: about 480 V when closed. If it trips the instant the well starts, suspect a ground fault: megger the motor before any reset.'
    },
    {
      id: 'K2S',
      asset: 'contactor_large',
      pos: [1.2, -3.4, 1.3],
      name: '2S · Start contactor (line to autotransformer)',
      what: 'Connects the line to the full winding of the autotransformer, so the motor gets the tap voltage. It can only close after 1S, through a 1S auxiliary contact, and it drops when RUN closes.',
      test: 'Coil A1–A2: 120 V while starting. The orange window shows the armature: dark bar down = closed.'
    },
    {
      id: 'K1S',
      asset: 'contactor_large',
      pos: [4.8, -3.4, 1.3],
      name: '1S · Star-point contactor',
      what: 'Its line terminals are bridged by the copper bar. When it closes it joins the three winding ends of the autotransformer into a star (wye) point. It closes first and opens first at the transition.',
      test: 'Coil A1–A2: 120 V for the first part of the start only. Locked out, a healthy coil reads about 12 Ω; OL means an open coil.'
    },
    {
      id: 'KRN',
      asset: 'contactor_large',
      pos: [8.4, -3.4, 1.3],
      name: 'RUN · Run contactor',
      what: 'Connects the motor straight to the line for full voltage. It closes after 1S has opened (closed transition: 2S is still in, so the motor is never disconnected), then a RUN auxiliary contact drops 2S.',
      test: 'Coil A1–A2: 120 V while running. Check the lugs for discolouration: they carry full motor current all day.'
    },
    {
      id: 'AT',
      asset: 'autotransformer',
      pos: [3.2, -10.6, 1.3],
      name: 'Starting autotransformer',
      what: 'Three tapped windings on one core. Taps at 50, 65 and 80 % set the starting voltage. Line current on a tap is the tap squared times the full-voltage starting current. It is rated for short starts only and has a thermal switch.',
      test: 'Look and smell: darkened varnish, a burnt smell or a tripped thermal switch mean it carried current too long (a transition that never happened, or too many starts).'
    },
    {
      id: 'OL',
      asset: 'overload',
      pos: [10.6, -9.4, 1.3],
      scale: 2.4,
      name: 'Motor overload relay',
      what: 'Watches the current in the three motor leads and opens its 95–96 contact in the control circuit if the motor is overloaded too long.',
      test: 'Clamp each motor lead here and compare: unbalance over 5 % points to a supply or connection problem. 95–96 reads 0 V across it when closed.'
    },
    {
      id: 'CPT',
      asset: 'transformer',
      pos: [-8.8, 7.8, 1.0],
      scale: 1.7,
      name: 'CPT · 500 VA control transformer',
      what: 'Makes 120 V control power from 480 V. Two primary fuses (F1, F2) and one secondary fuse (F3) sit on top of it.',
      test: 'Primary H1–H4 about 480 V; secondary X1–X2 about 120 V; then after F3. Voltage before a fuse and none after it = open fuse.'
    },
    {
      id: 'TR1',
      asset: 'timer_rte',
      pos: [-6.0, 7.4, 0.8],
      scale: 1.2,
      name: 'TR-1 · Backspin timer',
      what: 'When the well stops, the water in the column runs back down through the pump and spins it backwards. This timer blocks a restart until the pump has stopped: starting a pump that is spinning backwards can snap a shaft.',
      test: 'While it times, its contact is open (120 V across it). It should close after its setting (minutes). If it never does, the timer has failed.'
    },
    {
      id: 'TR3',
      asset: 'timer_rte',
      pos: [-3.3, 7.4, 0.8],
      scale: 1.2,
      name: 'TR-3 · Chlorinator delay timer',
      what: 'Starts the chemical feed pumps only after the well has run for a while, so chemical goes into flowing water.',
      test: 'Its output only comes on while RUN is in and after its delay.'
    },
    {
      id: 'TR2',
      asset: 'timer_rte',
      pos: [-0.9, 7.4, 0.8],
      scale: 1.2,
      name: 'TR-2 · Transition timer',
      what: 'Sets how long the motor stays on the autotransformer tap. It should time out when the motor is near full speed (about 80–90 %). In the photo this is the round plug-in relay on the top rail: check your drawings for its real role.',
      test: 'If it never times out, the starter stays on the tap and the autotransformer overheats.'
    },
    {
      id: 'PM',
      asset: 'phase_monitor',
      pos: [1.1, 7.3, 1.2],
      scale: 2.0,
      name: 'Phase monitor',
      what: 'Checks all three phases for loss, low or high voltage, unbalance and reversal. Its contact must be closed before the well may start. Never jumper it out.',
      test: 'Green = healthy, red = fault. A fault here sends you to the line side of Q0 with your meter.'
    },
    {
      id: 'CLK',
      asset: 'time_clock',
      pos: [-11.6, 4.6, 0.45],
      scale: 1.1,
      name: '7-day time clock',
      what: 'Enables the well in AUTO only during the programmed hours (for example off-peak power). After an outage a dead backup battery can lose the program.',
      test: 'Output O1 to N: 120 V when it allows the well to run.'
    },
    {
      id: 'PCB',
      asset: 'pcb_board',
      pos: [-10.2, 1.3, 0.35],
      scale: 1.0,
      name: 'Electronic control board',
      what: 'An electronic board on the left (a monitor, alarm or telemetry interface; identify it from the drawings). The current transformer near the terminal strip can feed a board like this a signal proportional to the motor current.',
      test: 'Check its power LED, its fuse and its input signals against the drawings.'
    },
    {
      id: 'XF',
      asset: 'mcb3',
      pos: [-7.7, 1.2, 0.7],
      name: 'Transformer feeder breaker',
      what: 'A 3-pole miniature breaker labelled for the transformer feeder: it feeds the dry-type transformer below.',
      test: 'Line and load side voltage; handle position.'
    },
    {
      id: 'MMP',
      asset: 'mmp',
      pos: [-6.5, 1.2, 0.75],
      scale: 1.1,
      name: 'Fluoride pump motor protector',
      what: 'A manual motor protector: a breaker with a built-in overload and START/STOP buttons, for the fluoride pump.',
      test: 'Voltage on the line side but none on the load side = tripped. Find out why (a jammed pump) before resetting.'
    },
    {
      id: 'CB2',
      asset: 'mcb3',
      pos: [-5.2, 1.2, 0.7],
      name: 'Chlorine pump breaker',
      what: 'A 3-pole miniature breaker for the chlorine pump starter.',
      test: 'Line and load side voltage; handle position.'
    },
    {
      id: 'MF',
      asset: 'starter00',
      pos: [-8.0, -2.6, 0.85],
      scale: 1.05,
      name: 'Fluoride pump starter',
      what: 'A NEMA size 00 starter: contactor with a 120 V coil on top, thermal overload below (red reset). It runs the fluoride feed pump.',
      test: 'Coil 120 V only while the well runs and after the chlorinator delay. 120 V with the well off means the interlock has been bypassed.'
    },
    {
      id: 'MC',
      asset: 'starter00',
      pos: [-5.0, -2.6, 0.85],
      scale: 1.05,
      name: 'Chlorine pump starter',
      what: 'The same type of starter for the chlorine feed pump.',
      test: 'Same as the fluoride starter: never energized with the well stopped.'
    },
    {
      id: 'RCB',
      asset: 'mcb3',
      pos: [-10.3, -2.2, 0.7],
      scale: 0.95,
      name: 'Receptacle breaker',
      what: 'Feeds the service receptacle from the dry-type transformer secondary, with the neutral bus below it.',
      test: 'Receptacle 120 V; test the GFCI.'
    },
    {
      id: 'CT',
      asset: 'ct_donut',
      pos: [-4.3, -5.4, 0.4],
      scale: 1.1,
      name: 'Current transformer',
      what: 'A conductor passes through the window; the CT makes a small current proportional to it for a meter, relay or the control board.',
      test: 'Never open-circuit a loaded CT secondary: it can develop a dangerous voltage.'
    },
    {
      id: 'DT',
      asset: 'drytype',
      pos: [-8.3, -9.4, 1.5],
      name: 'Dry-type transformer',
      what: 'Steps 480 V down to 240/120 V for lights, receptacles and small loads in the well house.',
      test: 'Secondary voltages at the breakers it feeds. Keep the vents clear: it runs warm.'
    }
  ];
  const partById = id => PARTS.find(p => p.id === id);

  async function station(host, opts = {}) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D model of a well station control panel: main breaker, motor breaker, three large contactors (1S, 2S, RUN) and a starting autotransformer, a control transformer, timers, a phase monitor, chemical pump starters and a dry-type transformer',
      cam: { az: 0.18, el: 0.08, r: 40, target: [0, -1, 0] },
      min: 4,
      max: 70,
      floor: false,
      bloomThreshold: 2.2,
      bloom: 0.35,
      exposure: 0.62,
      envIntensity: 0.28,
      bgTop: '#393531',
      bgMid: '#3b4552',
      bgBottom: '#4b5563'
    });
    if (!S) return null;
    let lib;
    try {
      lib = await Gfx3D.models();
    } catch (e) {
      S.dispose();
      return null;
    }
    const T = S.THREE,
      k = S.k;
    S.key.position.set(10, 22, 30);
    const sc = S.key.shadow.camera;
    sc.left = -22;
    sc.right = 22;
    sc.top = 22;
    sc.bottom = -22;
    sc.far = 90;
    S.key.shadow.mapSize.set(2048, 2048);
    const ctl = { S, PARTS, handlers: [], sim: null };

    /* ---------- enclosure: grey steel box, white backplate ---------- */
    const W = 30,
      H = 30,
      D = 8;
    const grey = k.mat(0x80868c, { m: 0.35, r: 0.5 });
    const cab = k.group([0, 0, 0]);
    k.box(W + 1, H + 1, 0.3, grey, [0, 0, -0.45], cab);
    k.box(0.4, H + 1, D, grey, [-(W + 1) / 2, 0, D / 2 - 0.6], cab);
    k.box(0.4, H + 1, D, grey, [(W + 1) / 2, 0, D / 2 - 0.6], cab);
    k.box(W + 1.4, 0.4, D, grey, [0, (H + 1) / 2, D / 2 - 0.6], cab);
    k.box(W + 1.4, 0.4, D, grey, [0, -(H + 1) / 2, D / 2 - 0.6], cab);
    const plate = k.box(28, 28, 0.15, k.mat(0xc9cac6, { m: 0.0, r: 0.42 }), [0, 0, -0.2], cab);
    plate.castShadow = false;
    // mounting-screw heads and the strips of double-sided tape that hold wire saddles (as in the photo)
    const tape = k.mat(0xe7b35a, { r: 0.7 });
    [
      [-12.6, 6],
      [-12.6, 2.5],
      [-12.6, -1],
      [-12.6, -4.5],
      [-3, 4],
      [-1.2, 4],
      [-3.8, -0.4],
      [2.5, 1.6],
      [6.5, -0.6],
      [12.5, -2],
      [-1.2, -8.5],
      [0.6, -7.6]
    ].forEach(([x, y]) => k.box(0.45, 0.45, 0.04, tape, [x, y, -0.1], cab));

    /* ---------- parts ---------- */
    const parts = {};
    PARTS.forEach(p => {
      const m = k.model(lib, p.asset, p.pos, cab, p.scale || 1);
      parts[p.id] = { ...p, model: m };
      S.pickable(m, { part: p.id });
    });

    /* ---------- printed nameplates on the parts (model and ratings; no logos) ---------- */
    const plateOn = (id, lines, dy = 0, w = 2, h = 0.7, opts = {}) => {
      const m = parts[id].model;
      if (!m) return;
      cab.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(m);
      const c = b.getCenter(new T.Vector3());
      const pl = k.nameplate(lines, w, h, opts);
      pl.position.copy(cab.worldToLocal(new T.Vector3(c.x + (opts.dx || 0), c.y + dy, b.max.z + 0.03)));
      cab.add(pl);
    };
    ['K2S', 'K1S', 'KRN'].forEach(id =>
      plateOn(id, ['GMC-300', '300 A  ·  coil 120 V AC'], -1.75, 1.6, 0.5, { cream: true })
    );
    plateOn('Q0', ['MOLDED CASE BREAKER', 'Tmax T5  ·  400 A  ·  480 V'], 2.55, 2.4, 0.55);
    plateOn('AT', ['STARTING AUTOTRANSFORMER', '480 V  ·  TAPS 50 / 65 / 80 %'], 1.15, 3.4, 0.6, {
      dx: -2.3
    });
    plateOn('DT', ['DRY-TYPE TRANSFORMER', '480 V – 240/120 V  ·  1 PH'], 0.6, 2.6, 0.7, { cream: true });
    plateOn('CPT', ['CPT-500VA', '480 – 120 V'], -1.6, 1.6, 0.45, { cream: true });
    // DIN rails behind the top timers and the middle breakers
    const rail = (x0, x1, y) => {
      const r = k.model(lib, 'din_rail', [(x0 + x1) / 2, y, 0.05], cab);
      r.scale.set((x1 - x0) * 1, 1.4, 1.4);
    };
    rail(-7.2, 2.2, 7.4);
    rail(-8.6, -4.2, 1.2);
    rail(-11.2, -9.4, -2.2);
    // terminal strip and neutral bus (rows of feed-through blocks)
    for (let i = 0; i < 14; i++) k.model(lib, 'tblock', [-3.2 + i * 0.26, -5.6, 0.5], cab, 4);
    for (let i = 0; i < 4; i++) k.model(lib, 'tblock', [-10.7 + i * 0.26, -4.6, 0.5], cab, 4);
    // copper bar bridging the line terminals of 1S: the star point
    const cu = k.mat(0xc4783f, { m: 1, r: 0.28 });
    const tp = (id, t) => {
      const p = parts[id];
      return k.terminalPos(p.model, p.asset, t) || new T.Vector3(...p.pos);
    };
    const star = tp('K1S', 'L2');
    k.box(3.0, 0.55, 0.2, cu, [star.x, star.y + 0.15, star.z + 0.75], cab);
    [-1, 0, 1].forEach(i =>
      k
        .cyl(
          0.13,
          0.13,
          0.12,
          k.mat(0x9aa2ab, { m: 1, r: 0.3 }),
          [star.x + i, star.y + 0.15, star.z + 0.9],
          cab,
          6
        )
        .rotateX(Math.PI / 2)
    );
    // nameplate labels as on the panel
    const tag = (text, x, y) => {
      const w = text.length * 0.15 + 0.4;
      const m = k.screen(w, 0.5, 512);
      m.userData.draw((g, cw, chh) => {
        g.fillStyle = '#f4f4ef';
        g.fillRect(0, 0, cw, chh);
        g.fillStyle = '#15181c';
        g.font =
          'bold ' +
          Math.round(Math.min(chh * 0.6, (cw * 0.92) / (text.length * 0.62))) +
          'px Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, cw / 2, chh * 0.54);
      });
      m.position.set(x, y, -0.05);
      cab.add(m);
      return m;
    };
    tag('BACK SPIN TR-1', -6.0, 9.0);
    tag('CHLORINATOR TR-3', -3.2, 9.0);
    tag('CPT-500VA', -8.8, 9.9);
    tag('X-FORMER FEEDER', -9.6, -0.2);
    tag('#2 FLUORIDE PUMP', -7.3, -0.45);
    tag('CHL. PUMP', -5.0, -0.45);
    tag('NEUTRAL BUSS', -10.3, -3.9);
    ['2-S', '1-S', 'RN'].forEach((t, i) => {
      const m = k.screen(0.7, 0.32, 128);
      m.userData.draw((g, cw, chh) => {
        g.fillStyle = '#f4f4ef';
        g.fillRect(0, 0, cw, chh);
        g.fillStyle = '#15181c';
        g.font = 'bold ' + Math.round(chh * 0.7) + 'px Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(t, cw / 2, chh * 0.55);
      });
      m.position.set([1.25, 4.85, 8.45][i], -4.65, 2.66);
      cab.add(m);
    });
    // floating labels for the main parts (the Labels button hides them)
    [
      ['Q0 main', 3.6, 10.2],
      ['Q1 motor breaker', 9.2, 9.6],
      ['Autotransformer', 3.2, -13.6],
      ['Overload', 10.6, -11.2],
      ['Dry-type transformer', -8.3, -13.6],
      ['Control', -3.6, 10.6]
    ].forEach(([t, x, y]) => k.label(t, { pos: [x, y, 3], h: 0.3, parent: cab }));

    /* ---------- heavy cables with phase tape (brown, orange, yellow for 480 V) ---------- */
    const PH = [0x7b4a2a, 0xe0701e, 0xf2c230];
    const cableMat = k.mat(0x15171a, { r: 0.55, m: 0.05 });
    const flows = [];
    const cable = (pts, ph, r = 0.26, flowColor = 0xffb347) => {
      const c = k.route(pts, 0.9);
      k.tube(c, r, cableMat, cab);
      [0.015, 0.985].forEach(u => {
        const a = c.getPointAt(Math.max(0, u - 0.012)),
          b = c.getPointAt(Math.min(1, u + 0.012));
        k.tube(new T.LineCurve3(a, b), r * 1.12, k.mat(PH[ph], { r: 0.5 }), cab);
      });
      const f = k.flow(c, { color: flowColor, size: 0.09, speed: 0.35, parent: cab });
      flows.push(f);
      return f;
    };
    const V = v => [v.x, v.y, v.z];
    const F = { inc: [], q0q1: [], q1rn: [], q1s2: [], s2at: [], at1s: [], atm: [], rnol: [], olm: [] };
    for (let i = 0; i < 3; i++) {
      const L = ['L1', 'L2', 'L3'][i],
        Tn = ['T1', 'T2', 'T3'][i];
      const q0t = tp('Q0', L),
        q0b = tp('Q0', Tn),
        q1t = tp('Q1', L),
        q1b = tp('Q1', Tn);
      const zc = 2.4 + i * 0.6;
      F.inc.push(cable([[q0t.x + 2 + i * 0.4, 16, zc], [q0t.x, 12, zc], V(q0t)], i));
      F.q0q1.push(
        cable(
          [
            V(q0b),
            [q0b.x, q0b.y - 1.6 - i * 0.5, zc],
            [6.4 + i * 0.5, q0b.y - 1.6 - i * 0.5, zc],
            [6.4 + i * 0.5, 11.2 + i * 0.4, zc],
            [q1t.x, 11.2 + i * 0.4, zc],
            V(q1t)
          ],
          i
        )
      );
      const rnL = tp('KRN', L),
        s2L = tp('K2S', L);
      F.q1rn.push(
        cable([V(q1b), [q1b.x, 0.4 + i * 0.35, zc + 0.6], [rnL.x, 0.4 + i * 0.35, zc + 0.6], V(rnL)], i)
      );
      F.q1s2.push(
        cable([V(q1b), [q1b.x + 0.2, 1.8 + i * 0.35, zc + 1.4], [s2L.x, 1.8 + i * 0.35, zc + 1.4], V(s2L)], i)
      );
      const s2T = tp('K2S', Tn),
        s1T = tp('K1S', Tn),
        rnT = tp('KRN', Tn);
      const ph = 'ABC'[i];
      const a100 = tp('AT', ph + '100'),
        a0 = tp('AT', ph + '0'),
        a65 = tp('AT', ph + '65');
      F.s2at.push(
        cable([V(s2T), [s2T.x, -8.0 - i * 0.2, zc], [a100.x, -8.0 - i * 0.2, zc], V(a100)], i, 0.2, 0xffb347)
      );
      F.at1s.push(
        cable(
          [V(s1T), [s1T.x, -7.6 - i * 0.2, zc + 1], [a0.x, -7.6 - i * 0.2, zc + 1], V(a0)],
          i,
          0.18,
          0xffe88c
        )
      );
      F.atm.push(
        cable(
          [V(a65), [a65.x, -8.6 + i * 0.1, zc + 1.8], [rnT.x, -8.6 + i * 0.1, zc + 1.8], V(rnT)],
          i,
          0.2,
          0x7af4a3
        )
      );
      const olT = tp('OL', Tn);
      F.rnol.push(
        cable(
          [V(rnT), [rnT.x, -7.2, zc + 0.3], [olT.x, -7.2, zc + 0.3], [olT.x, olT.y + 1.2, olT.z], V(olT)],
          i,
          0.24,
          0x7af4a3
        )
      );
      F.olm.push(cable([V(olT), [olT.x, -16, olT.z + 0.4 * i]], i, 0.26, 0x7af4a3));
    }
    // the hot-lug glow on phase B at the RUN load lug
    const lugGlow = k.glow(0xff5a1f, 2.2, V(tp('KRN', 'T2')), cab);
    lugGlow.material.opacity = 0;

    /* ---------- control wiring: the red harness ---------- */
    const redOff = k.mat(0x8e1e2c, { r: 0.5 });
    const redOn = k.mat(0xb02035, { r: 0.45, e: 0xff2a40, ei: 0.35 });
    const harness = [];
    const wire = (pts, r = 0.045) => {
      const m = k.tube(k.route(pts, 0.5), r, redOff, cab);
      harness.push(m);
      return m;
    };
    for (let i = 0; i < 7; i++) {
      const dx = -1.4 + i * 0.07;
      wire([
        [dx, 6.2, 0.3],
        [dx, -5.0 + i * 0.05, 0.3],
        [-2.4 + i * 0.3, -5.0 + i * 0.05, 0.4]
      ]);
    }
    [-6.0, -3.3, -0.9, 1.1].forEach((x, i) =>
      wire([
        [x, 6.5, 0.6],
        [x, 5.8 - i * 0.05, 0.3],
        [-1.3, 5.8 - i * 0.05, 0.3]
      ])
    );
    [-8.0, -5.0, -7.7, -5.2, -6.5].forEach((x, i) =>
      wire([
        [x, i < 2 ? -1.0 : 0.3, 0.7],
        [x, 2.9 + i * 0.05, 0.3],
        [-1.3, 2.9 + i * 0.05, 0.3]
      ])
    );
    [1.2, 4.8, 8.4].forEach((x, i) =>
      wire([
        [x + 0.9, -5.3, 1.6],
        [x + 0.9, -6.1 - i * 0.08, 0.3],
        [-1.3, -6.1 - i * 0.08, 0.3],
        [-1.3, -4.6, 0.3]
      ])
    );
    wire(
      [
        [-8.8, 6.7, 1.6],
        [-8.8, 5.9, 0.3],
        [-1.4, 5.9, 0.3]
      ],
      0.06
    );
    // blue cable across the middle and the white feed to the PCB, as in the photo
    k.tube(
      k.route(
        [
          [-12.8, -0.8, 0.4],
          [-4, -0.9, 0.4],
          [6.5, -0.7, 0.4],
          [12.8, -2, 0.4],
          [12.8, -12, 0.4]
        ],
        0.6
      ),
      0.07,
      k.mat(0xd0802f, { r: 0.5 }),
      cab
    );
    k.tube(
      k.route(
        [
          [-8.6, 6.6, 1.5],
          [-8.6, 3.2, 0.6],
          [-9.2, -0.2, 0.6],
          [-12.4, -0.4, 0.6]
        ],
        0.7
      ),
      0.12,
      k.mat(0xeeeeee, { r: 0.6 }),
      cab
    );

    /* ---------- moving bits ---------- */
    const node = (id, name) => parts[id].model.getObjectByName(name);
    const flags = {};
    ['K1S', 'K2S', 'KRN'].forEach(id => {
      const f = node(id, 'kl_flag');
      flags[id] = { o: f, y0: f.position.y };
    });
    ['MF', 'MC'].forEach(id => {
      const f = node(id, 'st_flag');
      flags[id] = { o: f, y0: f.position.y };
    });
    const q0h = node('Q0', 'mccb_handle');
    const q1l = node('Q1', 'op_lever');
    const toggles = {
      XF: node('XF', 'mcb_toggle'),
      CB2: node('CB2', 'mcb_toggle'),
      RCB: node('RCB', 'mcb_toggle')
    };
    const olFlag = node('OL', 'ol_tripflag');
    const olFlagY = olFlag.position.y;
    const mmpFlag = node('MMP', 'mp_tripflag');
    // LEDs at the Blender empties
    const ledAt = (id, name, color, r = 0.06) => {
      const e = node(id, name);
      cab.updateMatrixWorld(true);
      const p = cab.worldToLocal(e.getWorldPosition(new T.Vector3()));
      return k.led(color, [p.x, p.y, p.z + 0.05], cab, r);
    };
    const leds = {
      TR1o: ledAt('TR1', 'tm_led_out', 0xff8a1f),
      TR1p: ledAt('TR1', 'tm_led_pwr', 0x3dff7a),
      TR2o: ledAt('TR2', 'tm_led_out', 0xff8a1f),
      TR2p: ledAt('TR2', 'tm_led_pwr', 0x3dff7a),
      TR3o: ledAt('TR3', 'tm_led_out', 0xff8a1f),
      TR3p: ledAt('TR3', 'tm_led_pwr', 0x3dff7a),
      PMok: ledAt('PM', 'pm_led_ok', 0x3dff7a, 0.08),
      PMf: ledAt('PM', 'pm_led_fault', 0xff3344, 0.08)
    };
    // the time clock display
    const clockScreen = k.screen(1.2, 0.52, 256);
    clockScreen.position.set(parts.CLK.pos[0], parts.CLK.pos[1] + 0.38, parts.CLK.pos[2] + 0.53);
    cab.add(clockScreen);
    // autotransformer coils warm up visibly
    const coilMats = [];
    parts.AT.model.traverse(n => {
      if (n.isMesh && /coil/.test(n.name)) {
        n.material = n.material.clone();
        n.material.emissive = new T.Color(0xff3b0a);
        n.material.emissiveIntensity = 0;
        coilMats.push(n.material);
      }
    });

    /* ---------- selection box ---------- */
    const selBox = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
      new T.LineBasicMaterial({ color: 0x89f5ad, transparent: true, opacity: 0.95, toneMapped: false })
    );
    selBox.visible = false;
    cab.add(selBox);
    ctl.select = id => {
      selBox.visible = !!id;
      if (!id) return S.requestRender();
      const b = new T.Box3().setFromObject(parts[id].model);
      const sz = b.getSize(new T.Vector3()).addScalar(0.3);
      selBox.scale.copy(sz);
      selBox.position.copy(cab.worldToLocal(b.getCenter(new T.Vector3())));
      S.requestRender();
    };
    ctl.lookAt = id => {
      const p = parts[id];
      const s = Math.max(5, (p.scale || 1) * 4);
      S.flyTo({ az: 0.12, el: 0.06, r: s * 2.4, target: [p.pos[0], p.pos[1], 1] });
    };

    /* ---------- probes ---------- */
    const probe = col => {
      const g = new T.Group();
      const tip = new T.Mesh(new T.ConeGeometry(0.07, 0.5, 16), k.mat(0xe4e0d8, { m: 0.9, r: 0.25 }));
      tip.rotation.x = -Math.PI / 2;
      tip.position.z = 0.25;
      const body = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1.3, 16), k.mat(col, { r: 0.35 }));
      body.rotation.x = Math.PI / 2;
      body.position.z = 1.15;
      const lead = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3, 8), k.mat(col, { r: 0.5 }));
      lead.rotation.x = Math.PI / 2;
      lead.position.z = 3.2;
      g.add(tip, body, lead);
      g.scale.setScalar(1.4);
      g.visible = false;
      cab.add(g);
      return g;
    };
    const clampMesh = new T.Mesh(
      new T.TorusGeometry(0.75, 0.16, 12, 32, Math.PI * 1.7),
      k.mat(0xf2c230, { r: 0.4 })
    );
    clampMesh.visible = false;
    cab.add(clampMesh);
    const probes = [probe(0xd12c2c), probe(0x17191c)];
    ctl.probe = at => {
      probes.forEach(p => (p.visible = false));
      clampMesh.visible = false;
      if (at) {
        const [id, a, b, isClamp] = at;
        const pa = tp(id, a),
          pb = tp(id, b);
        if (isClamp) {
          clampMesh.visible = true;
          clampMesh.position.set(pa.x, pa.y - 1.0, pa.z + 0.3);
        } else {
          probes[0].position.copy(pa);
          probes[1].position.copy(
            pb.distanceTo(pa) < 0.05 ? pb.clone().add(new T.Vector3(0.5, -0.6, 0)) : pb
          );
          probes[0].rotation.set(-0.75, 0.35, 0);
          probes[1].rotation.set(-0.75, -0.35, 0);
          probes.forEach(p => (p.visible = true));
        }
      }
      S.requestRender();
    };

    /* ---------- views ---------- */
    const VIEWS = {
      overview: { az: 0.18, el: 0.08, r: 40, target: [0, -1, 0] },
      power: { az: 0.1, el: 0.05, r: 18, target: [6.2, 5, 1] },
      starter: { az: 0.12, el: 0.05, r: 20, target: [5, -6, 1] },
      control: { az: -0.08, el: 0.05, r: 17, target: [-5.5, 5.5, 1] },
      chem: { az: -0.1, el: 0.05, r: 15, target: [-6.8, -0.8, 1] },
      bottom: { az: 0.05, el: 0.06, r: 17, target: [4.5, -8.5, 1] }
    };
    ctl.focus = v => VIEWS[v] && S.flyTo(VIEWS[v]);

    /* ---------- drive the scene from the simulator ---------- */
    const FLA = StationSim.FLA;
    const lvl = a => (a > 0.5 ? clamp(0.35 + (a / FLA) * 0.35, 0.35, 1.6) : 0);
    ctl.show = st => {
      const sim = st;
      const closed = {
        K1S: sim.k.S1,
        K2S: sim.k.S2,
        KRN: sim.k.RN,
        MF: sim.chem.fl || (sim.chem.cmdF && sim.control()),
        MC: sim.chem.cl
      };
      Object.entries(flags).forEach(
        ([id, f]) => (f.target = closed[id] ? f.y0 - (id[0] === 'K' ? 0.22 : 0.14) : f.y0)
      );
      q0h.rotation.z = sim.q0.on ? 0 : -Math.PI / 2;
      q1l.rotation.z = sim.q1.tripped ? -0.22 : sim.q1.on ? 0 : -0.45;
      toggles.XF.rotation.x = 0;
      toggles.CB2.rotation.x = sim.chem.mcb2 ? 0 : 0.6;
      toggles.RCB.rotation.x = 0;
      olFlag.position.y = olFlagY + (sim.ol.tripped ? 0.08 : 0);
      mmpFlag.rotation.y = sim.chem.mmpTripped ? Math.PI / 2 : 0;
      const ctlOn = sim.control();
      leds.TR1p.set(ctlOn);
      leds.TR2p.set(ctlOn);
      leds.TR3p.set(ctlOn);
      leds.TR1o.set(ctlOn && (sim.tr1.remain > 0 || sim.tr1.failed));
      leds.TR2o.set(ctlOn && sim.tr2.el >= sim.tr2.set && !sim.tr2.failed && (sim.k.S2 || sim.k.RN));
      leds.TR3o.set(ctlOn && sim.chem.cmdF);
      leds.PMok.set(sim.pm.contact);
      leds.PMf.set(sim.cptPrimary() && !sim.pm.ok && !!sim.pm.why && sim.pm.why !== 'no power');
      harness.forEach(m => (m.material = ctlOn ? redOn : redOff));
      // current flow
      const bus = sim.bus();
      const la = sim.line.amps,
        ma = sim.motor.amps;
      for (let i = 0; i < 3; i++) {
        const lineA = (sim.k.RN ? ma[i] : 0) + (sim.k.S2 ? la[i] * (sim.k.RN ? 0 : 1) : 0);
        F.inc[i].level = lvl(lineA) || (sim.phases()[i] ? 0.12 : 0);
        F.q0q1[i].level = lvl(lineA) || (bus[i] ? 0.12 : 0);
        F.q1rn[i].level = sim.k.RN ? lvl(ma[i]) : 0;
        F.q1s2[i].level = sim.k.S2 && !sim.k.RN ? lvl(la[i]) : 0;
        F.s2at[i].level = sim.k.S2 && !sim.k.RN ? lvl(la[i]) : 0;
        F.at1s[i].level = sim.k.S1 && sim.k.S2 ? lvl(ma[i] - la[i]) : 0;
        F.atm[i].level = sim.k.S2 && !sim.k.RN ? lvl(ma[i]) : 0;
        F.rnol[i].level = lvl(ma[i]);
        F.olm[i].level = lvl(ma[i]);
      }
      const heat = clamp(sim.at.temp / 150, 0, 1.2);
      coilMats.forEach(m => (m.emissiveIntensity = heat * heat * 1.4));
      lugGlow.material.opacity = clamp(sim.lugTemp / 40, 0, 0.9);
      // clock display
      clockScreen.userData.draw((g, w, h) => {
        g.fillStyle = '#b9c6ad';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#1c2418';
        g.font = 'bold 64px monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const on = sim.cptPrimary() || sim.clock.ok;
        const blink = Math.floor(performance.now() / 500) % 2;
        const txt = !sim.clock.ok ? (blink ? '12:00' : '') : on ? '12:43' : '';
        g.fillText(txt, w * 0.45, h * 0.52);
        g.font = 'bold 20px monospace';
        g.fillText(sim.clock.ok ? (sim.clockOut() ? 'ON  AUTO' : 'OFF AUTO') : 'SET', w * 0.45, h * 0.86);
      });
      S.requestRender();
    };
    S.onFrame(dt => {
      Object.values(flags).forEach(f => {
        if (f.target === undefined) return;
        f.o.position.y += (f.target - f.o.position.y) * Math.min(1, dt * 18);
      });
    });

    ctl.parts = parts;
    ctl.dispose = () => S.dispose();
    return ctl;
  }

  Scenes.station = station;
  Scenes.stationParts = PARTS;
  void partById;
})();
