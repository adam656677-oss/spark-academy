/* PLC Academy 3D scene: a well panel with a solid-state soft starter, an isolation (MAIN) contactor and a
   BYPASS contactor. Modelled on a photo of a real panel at a second well site; parts and positions follow
   it, and roles are inferred from the visible labels (MAIN, XFMR, M2, TR1, WSS, "Bypass contactor").
   The scene draws what SoftStartSim decides. */
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const PARTS = [
    {
      id: 'Q0',
      asset: 'breaker_op',
      pos: [8.6, 9.6, 1.25],
      scale: 1.25,
      name: 'MAIN · 400 A breaker (door-operated)',
      what: 'A 400 A thermal-magnetic breaker with a flange operating mechanism: the arm reaches the handle on the door. The 480 V service lands on top. Off and locked, it kills everything in this panel.',
      test: 'Line side A–B, B–C, C–A about 480 V. These top lugs stay live with the breaker off.'
    },
    {
      id: 'PB',
      asset: 'power_block',
      pos: [0.8, 14.0, 0.6],
      scale: 1.2,
      name: 'Power distribution block',
      what: 'Splits the 480 V from the MAIN breaker to the motor circuit (big cables) and to the small XFMR and M2 breakers (smaller taps).',
      test: '480 V phase to phase. Check the lugs for discolouration and the taps for tightness.'
    },
    {
      id: 'XF',
      asset: 'mccb_small',
      pos: [1.0, 7.8, 0.95],
      name: 'XFMR breaker',
      what: 'Feeds the control and lighting transformer, which supplies the 120/240 V panelboard.',
      test: 'Load side 480 V when on. If it is off, nothing in the control circuit works.'
    },
    {
      id: 'M2',
      asset: 'mccb_small',
      pos: [3.9, 7.8, 0.95],
      name: 'M2 breaker',
      what: 'A second motor or equipment feeder (labelled M2). Check the drawings for what it feeds.',
      test: 'Load side 480 V when on.'
    },
    {
      id: 'LC',
      asset: 'loadcenter',
      pos: [-8.6, 11.6, 1.1],
      name: 'Panelboard (120/240 V)',
      what: 'Twelve circuits from the transformer: circuit 1 here feeds the 120 V control power (relays, timers, the soft starter control supply, the clock), others feed lights, heaters and receptacles.',
      test: 'Circuit 1 to neutral: about 120 V. A tripped circuit breaker sits mid-way between ON and OFF.'
    },
    {
      id: 'PMB',
      asset: 'pcb_board',
      pos: [13.0, 7.9, 0.35],
      scale: 0.85,
      name: 'Phase / monitor board',
      what: 'A small electronic board beside the MAIN breaker, wired to the line. Here it is treated as the phase monitor: its contact must be closed before the well can start.',
      test: 'Its LED shows healthy or fault. Identify it from the drawings.'
    },
    {
      id: 'R1',
      asset: 'relay_icecube',
      pos: [-10.6, 1.8, 0.7],
      scale: 1.15,
      name: 'Control relay',
      what: 'A plug-in "ice cube" relay on a socket: a 120 V coil switching control contacts. Plug-in relays can be swapped with a known good one to test them.',
      test: 'Coil A1–A2 120 V when it should be on; the LED and the moving contacts show it picked up.'
    },
    {
      id: 'TR1',
      asset: 'timer_rte',
      pos: [-9.2, 1.8, 0.8],
      scale: 1.2,
      name: 'TR1 · Backspin timer',
      what: 'Blocks a restart after a stop until the water column has drained back through the pump and the pump has stopped spinning backwards.',
      test: 'While timing, 120 V across its contact; it should clear after its setting.'
    },
    {
      id: 'WSS',
      asset: 'relay_icecube',
      pos: [-7.8, 1.8, 0.7],
      scale: 1.15,
      name: 'WSS relay',
      what: 'A relay labelled WSS. Check the drawings for what it does (for example, a well or water-storage signal from telemetry).',
      test: 'Coil voltage and contact state against the drawings.'
    },
    {
      id: 'R3',
      asset: 'relay_icecube',
      pos: [-6.4, 1.8, 0.7],
      scale: 1.15,
      name: 'Control relay (clear cover)',
      what: 'Another plug-in control relay in the start circuit.',
      test: 'Coil voltage; swap with a known good relay.'
    },
    {
      id: 'TD',
      asset: 'timer_rte',
      pos: [-9.0, -3.0, 0.8],
      scale: 1.15,
      name: 'Time-delay relay',
      what: 'An analog DIN-rail timer with a dial. Check the drawings for its role (a start delay after power returns is common).',
      test: 'Its setting and its output against the drawings.'
    },
    {
      id: 'CR1',
      asset: 'contactor',
      pos: [-6.7, -3.0, 0.9],
      scale: 1.5,
      name: 'Small contactor / control relay',
      what: 'Small DIN-rail contactors used as control relays in the start and alarm circuits.',
      test: 'Coil 120 V; contacts with the power off.'
    },
    {
      id: 'CR2',
      asset: 'contactor',
      pos: [-5.0, -3.0, 0.9],
      scale: 1.5,
      name: 'Small contactor / control relay',
      what: 'A second small contactor in the control circuit.',
      test: 'Coil 120 V; contacts with the power off.'
    },
    {
      id: 'CT',
      asset: 'ct_donut',
      pos: [-1.6, 1.0, 2.6],
      scale: 1.3,
      name: 'Current transformer',
      what: 'One of the incoming cables passes through it; it gives a small current proportional to the motor current for a meter, relay or the boards on the door.',
      test: 'Never open-circuit a loaded CT secondary.'
    },
    {
      id: 'KB',
      asset: 'contactor_large',
      pos: [-0.6, -6.8, 1.9],
      scale: 1.35,
      name: 'BYPASS contactor',
      what: 'Connected across the soft starter (input to output). At the end of the start the starter closes it, so the motor runs straight off the line and the thyristors stay cool.',
      test: 'Coil 120 V only when the motor is at speed. If it never closes, the starter overheats.'
    },
    {
      id: 'KM',
      asset: 'contactor_large',
      pos: [-5.8, -12.2, 1.3],
      name: 'MAIN contactor (isolation)',
      what: 'Connects the soft starter to the line only while the well is called. When it is open the starter input is dead, which protects it and the motor from leakage through the thyristors.',
      test: 'Coil 120 V on a call. 480 V on its line side, and on its load side when closed.'
    },
    {
      id: 'SS',
      asset: 'soft_starter',
      pos: [8.4, -8.2, 1.65],
      scale: 0.95,
      name: 'Soft starter (about 250 A)',
      what: 'Six thyristors (two per phase) fire later or earlier in each half-cycle to raise the motor voltage along a ramp, with a current limit. It also protects the motor: phase loss, thermal overload from its FLA setting, stall, shorted thyristors and its own temperature.',
      test: 'Read its display and fault history first. Input 1L1–3L2–5L3, output 2T1–4T2–6T3. Locked out, each thyristor (1L1–2T1 and so on) should read open.'
    },
    {
      id: 'CLK',
      asset: 'mech_clock',
      pos: [-10.6, -9.6, 0.9],
      scale: 1.25,
      name: 'Time clock',
      what: 'Lets the well run in AUTO only in the programmed hours. A mechanical clock stops during an outage and is then off schedule.',
      test: 'Load terminal to neutral: 120 V when it allows the well to run.'
    },
    {
      id: 'DB',
      asset: 'pcb_board',
      pos: [0, 0, 0],
      name: 'Boards on the door',
      what: 'Electronic boards mounted on the inside of the door: telemetry, alarm or level control cards. Their wiring comes through a harness at the hinge, which flexes every time the door opens.',
      test: 'Check the harness at the hinge, the board LEDs and fuses, and the inputs against the drawings.',
      door: true
    }
  ];

  async function softstart(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D model of a well panel with a soft starter: a 400 A main breaker, a power distribution block, small breakers, a panelboard, control relays and timers, a MAIN contactor, a BYPASS contactor and the soft starter, with electronic boards on the door',
      cam: { az: 0.14, el: 0.06, r: 50, target: [0, -1, 0] },
      min: 4,
      max: 80,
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
    S.key.position.set(10, 26, 34);
    const sc = S.key.shadow.camera;
    sc.left = -26;
    sc.right = 26;
    sc.top = 26;
    sc.bottom = -26;
    sc.far = 100;
    S.key.shadow.mapSize.set(2048, 2048);
    const ctl = { S };

    /* ---------- enclosure ---------- */
    const W = 30,
      H = 38,
      D = 8;
    const grey = k.mat(0x8a9095, { m: 0.35, r: 0.5 });
    const cab = k.group([0, 0, 0]);
    k.box(W + 1, H + 1, 0.3, grey, [0, 0, -0.45], cab);
    k.box(0.4, H + 1, D, grey, [-(W + 1) / 2, 0, D / 2 - 0.6], cab);
    k.box(0.4, H + 1, D, grey, [(W + 1) / 2, 0, D / 2 - 0.6], cab);
    k.box(W + 1.4, 0.4, D, grey, [0, (H + 1) / 2, D / 2 - 0.6], cab);
    k.box(W + 1.4, 0.4, D, grey, [0, -(H + 1) / 2, D / 2 - 0.6], cab);
    const plate = k.box(29, 37, 0.15, k.mat(0xc6c8c6, { r: 0.45 }), [0, 0, -0.2], cab);
    plate.castShadow = false;
    // "480 VOLTS" warning label at the top right
    const warn = k.screen(3.6, 0.8, 256);
    warn.userData.draw((g, w, h) => {
      g.fillStyle = '#ee6a2c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1a1208';
      g.font = 'bold ' + Math.round(h * 0.55) + 'px Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('480 VOLTS', w / 2, h * 0.55);
    });
    warn.position.set(7.2, 16.4, -0.05);
    cab.add(warn);
    // junction box and the vertical galvanized strut in front of the panel
    k.box(2.8, 3.0, 1.2, k.mat(0x9aa1a8, { m: 0.8, r: 0.35 }), [4.7, 13.6, 0.5], cab);
    k.box(0.7, H, 0.7, k.mat(0xa9b0b5, { m: 0.9, r: 0.5 }), [2.7, 0, 6.2], cab);

    /* ---------- wire duct (beige, as in the photo) ---------- */
    const beige = k.mat(0xd8c8a2, { r: 0.6 });
    const duct = (x, y, len, vertical) => {
      const d = k.model(lib, 'duct', [x, y, 0.35], cab);
      d.scale.set(len, 1.2, 1.2);
      if (vertical) d.rotation.z = Math.PI / 2;
      d.traverse(n => n.isMesh && (n.material = beige));
      return d;
    };
    duct(0, 4.8, 27);
    duct(-7.4, 0.2, 7.5);
    duct(-7.4, -5.0, 7.5);
    duct(-12.9, 0, 30, true);
    duct(-3.4, 1.0, 26, true);
    duct(13.2, -1, 30, true);
    duct(1.5, 11.1, 4.5);

    /* ---------- parts ---------- */
    const parts = {};
    const door = k.group([-(W + 1) / 2, 0, D - 0.6], cab);
    const DW = 15;
    k.box(DW, H, 0.25, grey, [DW / 2, 0, 0], door);
    k.box(DW - 2, H - 3, 0.12, k.mat(0x6f757b, { m: 0.3, r: 0.6 }), [DW / 2, 0, -0.17], door);
    door.rotation.y = -2.3;
    // the harness from the hinge to the boards on the door (it flexes every time the door opens)
    const hz = -0.75;
    for (let i = 0; i < 6; i++)
      k.tube(
        k.route(
          [
            [0.3, -3 + i * 0.2, hz],
            [2.2, -2 + i * 0.2, hz],
            [3.2 + i * 0.3, 0.6, hz],
            [3.6 + i * 0.4, 4.2 + (i % 2), hz]
          ],
          0.6
        ),
        0.06,
        k.mat(i % 2 ? 0xe8704a : 0xd94a3a, { r: 0.5 }),
        door
      );
    // Mechanical 24-hour time switch (Intermatic T100 style): a grey case, a printed dial that turns once a
    // day, with an ON tripper and an OFF tripper. Built here so the dial can rotate.
    const dialTex = k.screen(2.2, 2.2, 512);
    const drawDial = ok => {
      dialTex.userData.draw((g, w) => {
        const c = w / 2;
        g.fillStyle = '#e9e4da';
        g.fillRect(0, 0, w, w);
        g.fillStyle = '#d8d1c3';
        g.beginPath();
        g.arc(c, c, c * 0.98, 0, Math.PI * 2);
        g.fill();
        // night half shaded
        g.fillStyle = '#2b2724';
        g.beginPath();
        g.moveTo(c, c);
        g.arc(c, c, c * 0.96, Math.PI * 0.5, Math.PI * 1.5);
        g.fill();
        g.strokeStyle = '#17130e';
        g.fillStyle = '#17130e';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let hr = 0; hr < 24; hr++) {
          const a = (hr / 24) * Math.PI * 2 - Math.PI / 2;
          const night = hr < 6 || hr >= 18;
          g.strokeStyle = night ? '#e9e4da' : '#17130e';
          g.lineWidth = hr % 6 ? 3 : 7;
          g.beginPath();
          g.moveTo(c + Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.8);
          g.lineTo(c + Math.cos(a) * c * 0.94, c + Math.sin(a) * c * 0.94);
          g.stroke();
          if (hr % 3 === 0) {
            g.fillStyle = night ? '#e9e4da' : '#17130e';
            g.font = 'bold ' + Math.round(w * 0.06) + 'px Arial';
            g.fillText(
              String(hr === 0 ? 12 : hr > 12 ? hr - 12 : hr),
              c + Math.cos(a) * c * 0.66,
              c + Math.sin(a) * c * 0.66
            );
          }
        }
        g.fillStyle = '#ff6b1a';
        g.font = 'bold ' + Math.round(w * 0.05) + 'px Arial';
        g.fillText(ok ? 'AM  ·  PM' : 'RESET ME', c, c * 1.3);
        g.fillStyle = '#5c554c';
        g.beginPath();
        g.arc(c, c, c * 0.12, 0, Math.PI * 2);
        g.fill();
      });
    };
    drawDial(true);
    const mechClock = pos => {
      const g = new T.Group();
      g.position.set(...pos);
      k.rbox(3.0, 3.6, 1.6, 0.15, k.mat(0x8a8f8c, { m: 0.5, r: 0.45 }), [0, 0, -0.1], g);
      k.box(2.7, 3.3, 0.06, k.mat(0x1b1916, { r: 0.6 }), [0, 0, 0.72], g);
      const dial = new T.Group();
      dial.position.set(0, 0.25, 0.78);
      const face = new T.Mesh(new T.CircleGeometry(1.1, 64), dialTex.material);
      dial.add(face);
      // trippers: ON (green) and OFF (red) clips on the dial rim
      [
        [0x2fbf5a, 6],
        [0xd8322a, 18]
      ].forEach(([col, hr]) => {
        const a = -((hr / 24) * Math.PI * 2 - Math.PI / 2);
        const t = k.box(
          0.22,
          0.3,
          0.22,
          k.mat(col, { r: 0.4 }),
          [Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0.12],
          dial
        );
        t.rotation.z = a;
      });
      g.add(dial);
      // fixed pointer at the top and the manual lever
      k.box(0.08, 0.4, 0.1, k.mat(0xffcc00, { e: 0xffcc00, ei: 0.4 }), [0, 1.5, 0.86], g);
      k.box(0.5, 0.2, 0.2, k.mat(0x17130e), [0.95, -1.25, 0.82], g);
      k.box(1.8, 0.35, 0.3, k.mat(0x2a2622, { r: 0.6 }), [0, -1.5, 0.75], g);
      g.userData.dial = dial;
      cab.add(g);
      return g;
    };
    PARTS.forEach(p => {
      let m;
      if (p.door) {
        m = new T.Group();
        [
          [4, 6],
          [9, 6],
          [4, 1],
          [9.5, 0.5],
          [6.5, -5]
        ].forEach(([x, y], i) => {
          const b = k.model(lib, 'pcb_board', [x, y, -0.6], m, i === 4 ? 0.8 : 1.15);
          b.rotation.y = Math.PI;
        });
        door.add(m);
      } else if (p.asset === 'mech_clock') m = mechClock(p.pos);
      else m = k.model(lib, p.asset, p.pos, cab, p.scale || 1);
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
    plateOn('SS', ['Altistart 480  ·  ATS480C25Y', '250 A  ·  208–690 V  ·  ctl 110–230 V'], 3.35, 3.6, 0.5);
    plateOn('KB', ['TeSys F  ·  LC1F400', '400 A AC-3  ·  coil 120 V'], -2.6, 2.4, 0.5, { cream: true });
    plateOn('KM', ['NEMA SIZE 5', '270 A  ·  coil 120 V'], -1.8, 1.8, 0.5, { cream: true });
    plateOn('Q0', ['400 AMP  ·  MAIN', 'THERMAL-MAGNETIC CIRCUIT BREAKER'], 2.9, 3.0, 0.6);
    plateOn('LC', ['QO  ·  12 CIRCUITS', '120/240 V'], 4.0, 2.6, 0.45, { cream: true });
    // DIN rails
    const rail = (x0, x1, y) => {
      const r = k.model(lib, 'din_rail', [(x0 + x1) / 2, y, 0.05], cab);
      r.scale.set(x1 - x0, 1.4, 1.4);
    };
    rail(-11.4, -5.6, 1.8);
    rail(-10.0, -4.2, -3.0);

    const tp = (id, t) => {
      const p = parts[id];
      return (p.door ? null : k.terminalPos(p.model, p.asset, t)) || new T.Vector3(...(p.pos || [0, 0, 0]));
    };
    const V = v => [v.x, v.y, v.z];

    /* ---------- heavy cables with phase tape and current flow ---------- */
    const PH = [0x7b4a2a, 0xe0701e, 0xf2c230];
    const cableMat = k.mat(0x15171a, { r: 0.55, m: 0.05 });
    const cable = (pts, ph, r = 0.3, color = 0xffb347) => {
      const c = k.route(pts, 1.0);
      k.tube(c, r, cableMat, cab);
      [0.02, 0.98].forEach(u => {
        const a = c.getPointAt(Math.max(0, u - 0.012)),
          b = c.getPointAt(Math.min(1, u + 0.012));
        k.tube(new T.LineCurve3(a, b), r * 1.12, k.mat(PH[ph], { r: 0.5 }), cab);
      });
      return k.flow(c, { color, size: 0.1, speed: 0.35, parent: cab });
    };
    const F = { inc: [], q0pb: [], pbkm: [], kmss: [], kbl: [], kbt: [], mot: [] };
    for (let i = 0; i < 3; i++) {
      const L = ['L1', 'L2', 'L3'][i],
        Tn = ['T1', 'T2', 'T3'][i];
      const z = 2.6 + i * 0.6;
      const q0t = tp('Q0', L),
        q0b = tp('Q0', Tn),
        pbL = tp('PB', L),
        kmL = tp('KM', L),
        kmT = tp('KM', Tn),
        kbL = tp('KB', L),
        kbT = tp('KB', Tn);
      const ssL = tp('SS', ['1L1', '3L2', '5L3'][i]),
        ssT = tp('SS', ['2T1', '4T2', '6T3'][i]);
      F.inc.push(cable([[q0t.x + 3 + i * 0.5, 20, z], [q0t.x, 15.5, z], V(q0t)], i));
      F.q0pb.push(
        cable(
          [
            V(q0b),
            [q0b.x, 3.4 - i * 0.45, z],
            [pbL.x + 0.2, 3.4 - i * 0.45, z],
            [pbL.x + 0.2, pbL.y - 1.4, z],
            V(pbL)
          ],
          i
        )
      );
      const xr = -1.6 + i * 0.55; // the riser passes through the CT window (phase A)
      F.pbkm.push(
        cable(
          [
            V(pbL),
            [pbL.x, pbL.y + 1.6, z + 0.8],
            [xr, pbL.y + 1.6, z + 0.8],
            [xr, -7.6 - i * 0.4, z],
            [kmL.x, -7.6 - i * 0.4, z],
            V(kmL)
          ],
          i
        )
      );
      const xs = 4.3 + i * 0.55;
      F.kmss.push(
        cable(
          [
            V(kmT),
            [kmT.x, -16.6 - i * 0.35, z],
            [xs, -16.6 - i * 0.35, z],
            [xs, -0.6 - i * 0.35, z + 0.6],
            [ssL.x, -0.6 - i * 0.35, z + 0.6],
            V(ssL)
          ],
          i
        )
      );
      F.kbl.push(
        cable([V(kbL), [kbL.x, -2.2 - i * 0.3, z + 1.4], [xs, -2.2 - i * 0.3, z + 1.4]], i, 0.24, 0x7af4a3)
      );
      F.kbt.push(
        cable(
          [V(kbT), [kbT.x, -17.6 - i * 0.3, z + 1.2], [ssT.x, -17.6 - i * 0.3, z + 1.2], V(ssT)],
          i,
          0.24,
          0x7af4a3
        )
      );
      F.mot.push(cable([V(ssT), [ssT.x + 0.3, -19.5, ssT.z + 0.5]], i, 0.3, 0x7af4a3));
    }
    const lugGlow = k.glow(0xff5a1f, 2.4, V(tp('SS', '4T2')), cab);
    lugGlow.material.opacity = 0;
    const heatGlow = k.glow(0xff3b0a, 9, [8.6, -3.6, 4.6], cab);
    heatGlow.material.opacity = 0;

    /* ---------- control wiring ---------- */
    const redOff = k.mat(0x9a3a3a, { r: 0.5 });
    const redOn = k.mat(0xb8404a, { r: 0.45, e: 0xff2a40, ei: 0.3 });
    const harness = [];
    const wire = (pts, r = 0.05) => harness.push(k.tube(k.route(pts, 0.5), r, redOff, cab));
    [-10.6, -9.2, -7.8, -6.4].forEach((x, i) =>
      wire([
        [x, 2.9, 0.6],
        [x, 3.8 - i * 0.05, 0.4],
        [-4.2, 3.8 - i * 0.05, 0.4]
      ])
    );
    [-9.0, -6.7, -5.0].forEach((x, i) =>
      wire([
        [x, -1.6, 0.6],
        [x, -0.9 - i * 0.05, 0.4],
        [-4.0, -0.9 - i * 0.05, 0.4]
      ])
    );
    for (let i = 0; i < 6; i++)
      wire(
        [
          [-11.2 + i * 0.4, -1.3, 0.5],
          [-11.2 + i * 0.4, -4.2, 0.5],
          [-4.2, -4.2 - i * 0.08, 0.6]
        ],
        0.045
      );
    wire([
      [-10.6, -8.3, 0.7],
      [-10.6, -6.2, 0.5],
      [-4.0, -6.2, 0.5]
    ]);
    wire([
      [-5.2, -14.7, 1.4],
      [-4.0, -14.2, 0.6],
      [-4.0, -6.4, 0.5]
    ]);
    wire([
      [0.6, -9.6, 2.0],
      [-2.8, -9.6, 0.6],
      [-3.6, -6.6, 0.5]
    ]);
    wire(
      [
        [7.4, -14.8, 3.2],
        [12.6, -14.8, 0.8],
        [12.6, 3.6, 0.5],
        [-3.6, 3.6, 0.5]
      ],
      0.06
    );

    /* ---------- moving bits ---------- */
    const node = (id, name) => parts[id].model.getObjectByName(name);
    const flags = {};
    ['KM', 'KB'].forEach(id => {
      const f = node(id, 'kl_flag');
      flags[id] = { o: f, y0: f.position.y };
    });
    const q0l = node('Q0', 'op_lever');
    const lc1 = node('LC', 'lc_handle_1');
    const togg = { XF: node('XF', 'ms_toggle'), M2: node('M2', 'ms_toggle') };
    const ledAt = (id, name, color, r = 0.07) => {
      const e = node(id, name);
      cab.updateMatrixWorld(true);
      const p = cab.worldToLocal(e.getWorldPosition(new T.Vector3()));
      return k.led(color, [p.x, p.y, p.z + 0.06], cab, r);
    };
    const leds = {
      TR1o: ledAt('TR1', 'tm_led_out', 0xff8a1f),
      TR1p: ledAt('TR1', 'tm_led_pwr', 0x3dff7a),
      TDp: ledAt('TD', 'tm_led_pwr', 0x3dff7a),
      R1: ledAt('R1', 'ri_led', 0xff3344),
      WSS: ledAt('WSS', 'ri_led', 0xff3344),
      R3: ledAt('R3', 'ri_led', 0xff3344)
    };
    const pmLed = k.led(0x3dff7a, [13.8, 8.6, 0.7], cab, 0.1);
    const pmBad = k.led(0xff3344, [13.8, 8.2, 0.7], cab, 0.1);
    // soft starter display and the clock display
    const disp = k.screen(1.3, 0.82, 256);
    {
      cab.updateMatrixWorld(true);
      const p = cab.worldToLocal(node('SS', 'sst_disp').getWorldPosition(new T.Vector3()));
      disp.position.set(p.x, p.y, p.z + 0.04);
      cab.add(disp);
    }
    let clockWasOk = true;
    const tag = (text, x, y, w = 3) => {
      const m = k.screen(w, 0.5, 256);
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
        g.fillText(text, cw / 2, chh * 0.55);
      });
      m.position.set(x, y, 0.02);
      cab.add(m);
    };
    tag('TR1', -9.2, 3.2, 1.2);
    tag('WSS', -7.8, 3.2, 1.2);
    tag('XFMR', 1.0, 9.4, 1.4);
    tag('M2', 3.9, 9.4, 1.2);
    tag('MAIN', -5.8, -8.4, 1.6);
    // the hand-written note on the bypass contactor
    const note = k.screen(1.8, 1.0, 256);
    note.userData.draw((g, w, h) => {
      g.fillStyle = '#f2efe6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#504a45';
      g.font = 'italic ' + Math.round(h * 0.3) + 'px "Comic Sans MS", cursive';
      g.textAlign = 'center';
      g.fillText('Bypass', w / 2, h * 0.42);
      g.fillText('contactor', w / 2, h * 0.8);
    });
    {
      const p = parts.KB.pos;
      note.position.set(p[0] + 0.05, p[1] - 0.9, p[2] + 1.62);
      cab.add(note);
    }
    [
      ['MAIN breaker', 8.6, 15.2],
      ['Panelboard', -8.6, 18.4],
      ['Soft starter', 8.6, -17.8],
      ['BYPASS', -0.6, -1.4],
      ['MAIN contactor', -5.8, -17.2],
      ['Control', -8.2, 4.1]
    ].forEach(([t, x, y]) => k.label(t, { pos: [x, y, 3.2], h: 0.3, parent: cab }));

    /* ---------- selection, probes, views ---------- */
    const selBox = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)),
      new T.LineBasicMaterial({ color: 0x89f5ad, transparent: true, opacity: 0.95, toneMapped: false })
    );
    selBox.visible = false;
    S.scene.add(selBox);
    ctl.select = id => {
      selBox.visible = !!id;
      if (id) {
        const b = new T.Box3().setFromObject(parts[id].model);
        selBox.scale.copy(b.getSize(new T.Vector3()).addScalar(0.3));
        selBox.position.copy(b.getCenter(new T.Vector3()));
      }
      S.requestRender();
    };
    ctl.lookAt = id => {
      const p = parts[id];
      if (p.door) return ctl.focus('door');
      const s = Math.max(5, (p.scale || 1) * 4);
      S.flyTo({ az: 0.12, el: 0.06, r: s * 2.4, target: [p.pos[0], p.pos[1], 1] });
    };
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
    const probes = [probe(0xd12c2c), probe(0x17191c)];
    const clampMesh = new T.Mesh(
      new T.TorusGeometry(0.75, 0.16, 12, 32, Math.PI * 1.7),
      k.mat(0xf2c230, { r: 0.4 })
    );
    clampMesh.visible = false;
    cab.add(clampMesh);
    ctl.probe = at => {
      probes.forEach(p => (p.visible = false));
      clampMesh.visible = false;
      if (at) {
        const [id, a, b, isClamp] = at;
        const pa = tp(id, a),
          pb = tp(id, b);
        if (isClamp) {
          clampMesh.visible = true;
          clampMesh.position.set(pa.x, pa.y - 1.2, pa.z + 0.4);
        } else {
          probes[0].position.copy(pa);
          probes[1].position.copy(
            pb.distanceTo(pa) < 0.05 ? pb.clone().add(new T.Vector3(0.6, -0.8, 0)) : pb
          );
          probes[0].rotation.set(-0.75, 0.35, 0);
          probes[1].rotation.set(-0.75, -0.35, 0);
          probes.forEach(p => (p.visible = true));
        }
      }
      S.requestRender();
    };
    const VIEWS = {
      overview: { az: 0.14, el: 0.06, r: 50, target: [0, -1, 0] },
      power: { az: 0.1, el: 0.05, r: 22, target: [5, 10, 1] },
      starter: { az: 0.1, el: 0.04, r: 26, target: [2.5, -9, 1] },
      control: { az: -0.05, el: 0.04, r: 17, target: [-8, -0.6, 1] },
      door: { az: 0.84, el: 0.05, r: 20, target: [-20.5, 0, 13] }
    };
    ctl.focus = v => VIEWS[v] && S.flyTo(VIEWS[v]);

    /* ---------- drive from the simulator ---------- */
    const FLA = SoftStartSim.FLA;
    const lvl = a => (a > 0.5 ? clamp(0.35 + (a / FLA) * 0.35, 0.35, 1.6) : 0);
    ctl.show = s => {
      flags.KM.target = s.k.KM ? flags.KM.y0 - 0.22 : flags.KM.y0;
      flags.KB.target = s.k.KB ? flags.KB.y0 - 0.22 : flags.KB.y0;
      q0l.rotation.z = s.q0.tripped ? -0.22 : s.q0.on ? 0 : -0.45;
      lc1.rotation.z = s.cb1.tripped ? 0.6 : 0;
      togg.XF.rotation.x = s.xfmr.on ? 0 : 0.6;
      const c = s.control();
      leds.TR1p.set(c);
      leds.TDp.set(c);
      leds.TR1o.set(c && (s.tr1.remain > 0 || s.tr1.failed));
      leds.R1.set(c && s.cmd.RUN);
      leds.WSS.set(c && s.remote);
      leds.R3.set(c && s.k.KM);
      pmLed.set(s.pm.contact);
      pmBad.set(s.q0Closed() && !s.pm.ok && s.pm.why === 'phase loss');
      harness.forEach(m => (m.material = c ? redOn : redOff));
      const ph = s.phases(),
        bus = s.bus(),
        a = s.motor.amps;
      const scr = s.conn === 'scr';
      for (let i = 0; i < 3; i++) {
        F.inc[i].level = lvl(a[i]) || (ph[i] ? 0.12 : 0);
        F.q0pb[i].level = lvl(a[i]) || (bus[i] ? 0.12 : 0);
        F.pbkm[i].level = lvl(a[i]) || (bus[i] ? 0.12 : 0);
        F.kmss[i].level = s.k.KM ? lvl(a[i]) || 0.12 : 0;
        F.kbl[i].level = s.k.KB ? lvl(a[i]) : 0;
        F.kbt[i].level = s.k.KB ? lvl(a[i]) : 0;
        F.mot[i].level = lvl(a[i]);
      }
      heatGlow.material.opacity = clamp((s.ss.heat - 40) / 110, 0, 0.8) * (scr ? 1 : 0.6);
      lugGlow.material.opacity = clamp(s.lugTemp / 40, 0, 0.9);
      const msg =
        s.ss.state === 'fault'
          ? ['FAULT', s.ss.fault.slice(0, 22)]
          : !c
            ? ['', '']
            : s.ss.state === 'starting'
              ? ['ACC', Math.round(a[0]) + ' A']
              : s.ss.state === 'bypassed'
                ? [s.k.KB ? 'BYPASS' : 'RUN SCR', Math.round(a[0]) + ' A']
                : s.ss.state === 'stopping'
                  ? ['DEC', Math.round(a[0]) + ' A']
                  : ['READY', 'In ' + s.ss.In + ' A'];
      disp.userData.draw((g, w, h) => {
        g.fillStyle = c ? '#231f1c' : '#080707';
        g.fillRect(0, 0, w, h);
        g.fillStyle = s.ss.state === 'fault' ? '#ff6b6b' : '#e9e2d5';
        g.textAlign = 'center';
        g.font = 'bold ' + Math.round(h * 0.36) + 'px monospace';
        g.fillText(msg[0], w / 2, h * 0.45);
        g.font = Math.round(h * (s.ss.state === 'fault' ? 0.14 : 0.24)) + 'px monospace';
        g.fillText(msg[1], w / 2, h * 0.82);
      });
      if (s.clock.ok !== clockWasOk) {
        clockWasOk = s.clock.ok;
        drawDial(s.clock.ok);
      }
      // the dial turns (one turn a day in reality; sped up here so you can see it is running)
      clockSpin = s.clock.ok && c ? 0.05 : 0;
      S.requestRender();
    };
    let clockSpin = 0;
    S.onFrame(dt => {
      if (clockSpin) {
        parts.CLK.model.userData.dial.rotation.z -= clockSpin * dt;
        S.requestRender();
      }
      Object.values(flags).forEach(f => {
        if (f.target === undefined) return;
        f.o.position.y += (f.target - f.o.position.y) * Math.min(1, dt * 18);
      });
    });
    ctl.parts = parts;
    ctl.dispose = () => S.dispose();
    return ctl;
  }

  Scenes.softstart = softstart;
  Scenes.softstartParts = PARTS;
})();
