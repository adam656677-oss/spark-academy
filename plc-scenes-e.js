/* PLC Academy 3D scenes, part E: the industrial network and the traffic-light sequencer. */
(() => {
  const { HEX } = Scenes;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ================================================================== */
  /*  NETWORK                                                            */
  /* ================================================================== */
  const NET_MODES = {
    modbus: {
      title: 'Modbus TCP: a client asks, the server answers',
      text: 'The HMI (client) sends a request, "read holding registers 0 to 9". The PLC (server) answers with the values. Nothing moves unless the client asks, so the HMI repeats the question every second or so (polling).',
      len: 3.6,
      steps: [
        { at: 0.2, from: 'hmi', to: 'plc', label: 'Request:\nread regs 0-9', color: 0x6fd0ff },
        { at: 1.7, from: 'plc', to: 'hmi', label: 'Response:\n10 values', color: 0x7dffcb }
      ]
    },
    eip: {
      title: 'EtherNet/IP: cyclic I/O every few milliseconds',
      text: 'Once a connection is set up, the PLC and the remote I/O block swap small packets on a fixed schedule: outputs go out, inputs come back. No asking each time, so the timing is steady.',
      len: 1.8,
      steps: [
        { at: 0.1, from: 'plc', to: 'rio', label: 'Outputs', color: 0xffc94d },
        { at: 0.9, from: 'rio', to: 'plc', label: 'Inputs', color: 0x7dffcb }
      ]
    },
    profinet: {
      title: 'PROFINET: cyclic data to a drive',
      text: 'The PLC (controller) writes a speed setpoint to the drive (device) and reads its status in every cycle. The device is described by a GSD file, and the network can also carry safety data.',
      len: 1.8,
      steps: [
        { at: 0.1, from: 'plc', to: 'vfd', label: 'Speed 75 %\nRUN', color: 0xffc94d },
        { at: 0.9, from: 'vfd', to: 'plc', label: 'Status:\nat speed', color: 0x7dffcb }
      ]
    },
    opcua: {
      title: 'OPC UA: browse, subscribe, get changes',
      text: "SCADA browses the PLC's tag tree once, then subscribes. After that the PLC pushes a message only when a value changes, with a timestamp and quality. It adds security: certificates and encryption.",
      len: 4,
      steps: [
        { at: 0.2, from: 'scada', to: 'plc', label: 'Subscribe:\nTank level', color: 0x6fd0ff },
        { at: 1.5, from: 'plc', to: 'scada', label: 'Level 62.4 %\n(good)', color: 0x7dffcb },
        { at: 2.7, from: 'plc', to: 'scada', label: 'Level 62.9 %\n(changed)', color: 0x7dffcb }
      ]
    },
    mqtt: {
      title: 'MQTT: publish to a broker',
      text: 'A gateway publishes values to a topic on a broker. Anyone subscribed (a dashboard, a cloud service) receives them. The PLC never has to accept incoming connections, which is good for security.',
      len: 3.4,
      steps: [
        { at: 0.2, from: 'plc', to: 'cloud', label: 'PUBLISH\nplant/tank/level', color: 0xd9c2ff },
        { at: 1.7, from: 'cloud', to: 'scada', label: 'Delivered to\nsubscriber', color: 0x7dffcb }
      ]
    }
  };
  const NODES = {
    plc: {
      name: 'PLC',
      pos: [-5.5, 0, -2.5],
      info: 'The controller. Runs the program and answers or sends data.'
    },
    hmi: { name: 'HMI panel', pos: [-5.5, 0, 3.2], info: 'A touch screen at the machine for operators.' },
    rio: {
      name: 'Remote I/O',
      pos: [5.5, 0, -2.5],
      info: 'Input and output modules placed near the sensors, linked by one cable.'
    },
    vfd: {
      name: 'Drive (VFD)',
      pos: [5.5, 0, 3.2],
      info: "Controls a motor's speed; takes setpoints and reports status."
    },
    scada: { name: 'SCADA PC', pos: [0, 0, 7.4], info: 'Plant-wide screens, alarms and trends.' },
    cloud: { name: 'Broker / cloud', pos: [0, 0, -8], info: 'A server that stores or forwards data.' }
  };

  async function network(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D industrial network: PLC, HMI, remote I/O, drive, SCADA computer and cloud broker connected through a switch, with data packets moving between them',
      cam: { az: 0.5, el: 0.55, r: 22, target: [0, 0.6, 0] },
      min: 8,
      max: 36,
      floorSize: 17
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    const ctl = { S, mode: 'modbus', handlers: [], selected: null, packets: 0 };
    ctl.onChange = fn => ctl.handlers.push(fn);
    const nodes = {};
    const dark = k.mat(0x39465c, { m: 0.5, r: 0.45 });
    // the switch
    const sw = k.group([0, 0, 0]);
    k.rbox(2.6, 0.7, 1.4, 0.1, k.mat(0x2b6b5e, { m: 0.5, r: 0.4 }), [0, 0.35, 0], sw);
    for (let i = 0; i < 6; i++) k.led(HEX.green, [-1.0 + i * 0.4, 0.72, 0.5], sw, 0.05).set(true);
    k.label('Ethernet switch', { pos: [0, 1.4, 0], parent: sw, h: 0.4, fs: 22 });
    const mk = {
      plc: g => {
        k.rbox(2.4, 1.8, 1.2, 0.1, k.mat(0x2e5fb0, { m: 0.4, r: 0.4 }), [0, 0.9, 0], g);
        k.box(2.0, 0.9, 0.05, k.mat(0x0b1017), [0, 1.0, 0.62], g);
        k.led(HEX.green, [-0.8, 1.35, 0.66], g).set(true);
      },
      hmi: g => {
        k.box(0.2, 1.4, 0.2, dark, [0, 0.7, 0], g);
        k.rbox(2.2, 1.5, 0.2, 0.1, dark, [0, 1.9, 0], g).rotation.x = 0.3;
        const sc = k.screen(1.9, 1.2, 256);
        sc.position.set(0, 1.9, 0.14);
        sc.rotation.x = 0;
        g.add(sc);
        sc.userData.draw((c, w, h) => {
          c.fillStyle = '#0b2438';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#4df0c6';
          c.font = `700 ${h * 0.2}px sans-serif`;
          c.fillText('TANK 62%', 12, h * 0.4);
          c.fillStyle = '#ffd166';
          c.fillText('PUMP ON', 12, h * 0.75);
        });
      },
      rio: g => {
        for (let i = 0; i < 3; i++)
          k.rbox(
            0.8,
            1.6,
            1.0,
            0.08,
            k.mat([0xffc94d, 0xff8a4c, 0xb98cff][i], { m: 0.3, r: 0.5 }),
            [-0.9 + i * 0.9, 0.8, 0],
            g
          );
      },
      vfd: g => {
        k.rbox(1.4, 2.0, 1.0, 0.1, k.mat(0x555f73, { m: 0.5, r: 0.4 }), [0, 1.0, 0], g);
        const f = k.cyl(0.4, 0.4, 0.1, k.mat(0x20262f, { m: 0.5 }), [0, 0.6, 0.55], g, 24);
        f.rotation.x = Math.PI / 2;
        k.cyl(0.5, 0.5, 0.9, k.mat(0x2b5f9e, { m: 0.55, r: 0.35 }), [1.8, 0.5, 0], g, 24).rotation.z =
          Math.PI / 2;
      },
      scada: g => {
        k.box(0.2, 0.5, 0.2, dark, [0, 0.8, 0], g);
        k.rbox(2.4, 1.4, 0.15, 0.08, dark, [0, 1.8, 0], g);
        const sc = k.screen(2.1, 1.1, 256);
        sc.position.set(0, 1.8, 0.1);
        g.add(sc);
        sc.userData.draw((c, w, h) => {
          c.fillStyle = '#0b2438';
          c.fillRect(0, 0, w, h);
          c.strokeStyle = '#4df0c6';
          c.lineWidth = 3;
          c.beginPath();
          for (let x = 0; x < w; x += 6) c.lineTo(x, h * 0.55 + Math.sin(x / 18) * h * 0.2);
          c.stroke();
        });
        k.rbox(2.0, 0.12, 0.8, 0.05, dark, [0, 0.55, 0.9], g);
      },
      cloud: g => {
        const m = k.mat(0xdde8f7, { m: 0, r: 0.9 });
        [
          [-0.9, 1.1, 0, 0.8],
          [0, 1.4, 0, 1.0],
          [0.9, 1.1, 0, 0.8],
          [0, 1.0, 0.3, 0.9]
        ].forEach(([x, y, z, r]) => k.sphere(r, m, [x, y, z], g));
      }
    };
    Object.entries(NODES).forEach(([id, d]) => {
      const g = k.group(d.pos);
      mk[id](g);
      k.label(d.name, { pos: [0, 3.5, 0], parent: g, h: 0.46, fs: 24 });
      g.traverse(n => {
        if (n.isMesh && n.material && n.material.emissive && !n.material.userData.keep) n.userData.cm = true;
      });
      S.pickable(g, { node: id });
      const glow = k.glow(0x7dffcb, 4.2, [0, 1.2, 0], g);
      glow.visible = false;
      // cable to the switch
      const p = d.pos;
      const c = k.route(
        [
          [p[0], 0.25, p[2]],
          [p[0] * 0.5, 0.25, p[2]],
          [0, 0.25, p[2] * 0.4 + (p[2] > 0 ? 0.3 : -0.3) * 0],
          [0, 0.25, p[2] > 0 ? 0.8 : -0.8]
        ],
        1.2
      );
      k.tube(c, 0.06, k.mat(0x4fe3e0, { m: 0.3, r: 0.5 }));
      nodes[id] = { g, glow, curve: c, pulse: 0 };
    });
    // packets
    const pk = [];
    const geo = new T.BoxGeometry(0.34, 0.34, 0.34);
    const legs = (a, b) => [nodes[a].curve, nodes[b].curve];
    const send = (step, delay = 0) => {
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: step.color, toneMapped: false }));
      m.visible = false;
      S.scene.add(m);
      const lab = k.label(step.label, { h: 0.55, fs: 18, parent: m, pos: [0, 0.9, 0] });
      pk.push({ m, lab, a: step.from, b: step.to, t: -delay, dur: 1.5 });
      ctl.packets++;
    };
    const tp = new T.Vector3();
    let clock = 0,
      armed = 0;
    ctl.setMode = m => {
      ctl.mode = m;
      clock = 0;
      armed = 0;
      pk.splice(0).forEach(p => {
        S.scene.remove(p.m);
        p.m.material.dispose();
      });
      ctl.handlers.forEach(h => h(ctl));
    };
    ctl.info = () => NET_MODES[ctl.mode];
    S.onPick(o => {
      ctl.selected = o.userData.node;
      ctl.handlers.forEach(h => h(ctl));
    });
    S.onFrame((dt, t) => {
      const M = NET_MODES[ctl.mode];
      clock += dt;
      M.steps.forEach((s, i) => {
        // fire each step once per loop
        const phase = clock % M.len;
        const key = Math.floor(clock / M.len) * 10 + i;
        if (phase >= s.at && armed !== key && !(s._k === key)) {
          s._k = key;
          send(s);
        }
      });
      for (let i = pk.length - 1; i >= 0; i--) {
        const p = pk[i];
        p.t += dt;
        if (p.t < 0) continue;
        p.m.visible = true;
        const u = clamp(p.t / p.dur, 0, 1);
        const [ca, cb] = legs(p.a, p.b);
        if (u < 0.5) ca.getPointAt(u * 2, tp);
        else cb.getPointAt(1 - (u - 0.5) * 2, tp);
        p.m.position.copy(tp);
        p.m.rotation.y += dt * 3;
        if (u >= 1) {
          nodes[p.b].pulse = 1;
          S.scene.remove(p.m);
          p.m.material.dispose();
          pk.splice(i, 1);
        }
      }
      Object.entries(nodes).forEach(([id, n]) => {
        n.pulse = Math.max(0, n.pulse - dt * 1.4);
        n.glow.visible = n.pulse > 0.05 || ctl.selected === id;
        n.glow.material.opacity = ctl.selected === id ? 0.6 : n.pulse;
      });
      void t;
    });
    ctl.focus = id => {
      ctl.selected = id || null;
      const n = id && NODES[id];
      if (n) S.flyTo({ az: 0.3, el: 0.4, r: 9, target: [n.pos[0], 1.2, n.pos[2]] });
      else S.resetView();
      ctl.handlers.forEach(h => h(ctl));
    };
    ctl.nodes = NODES;
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.network = network;
  Scenes.NET_MODES = NET_MODES;

  /* ================================================================== */
  /*  TRAFFIC: a sequencer made of step bits and timers                  */
  /* ================================================================== */
  const TRAFFIC_SRC = `// Start in step 1 when nothing is active
XIC(RUN) XIO(S1) XIO(S2) XIO(S3) XIO(S4) OTL(S1)
// Each step has its own timer
XIC(S1) TON(T1,6s)
XIC(S2) TON(T2,2s)
XIC(S3) TON(T3,6s)
XIC(S4) TON(T4,2s)
// Set the NEXT step first, then clear this one (scan order matters!)
XIC(T1.DN) OTL(S2)
XIC(T1.DN) OTU(S1)
XIC(T2.DN) OTL(S3)
XIC(T2.DN) OTU(S2)
XIC(T3.DN) OTL(S4)
XIC(T3.DN) OTU(S3)
XIC(T4.DN) OTL(S1)
XIC(T4.DN) OTU(S4)
// If RUN is turned off, clear every step
XIO(RUN) OTU(S1)
XIO(RUN) OTU(S2)
XIO(RUN) OTU(S3)
XIO(RUN) OTU(S4)
// Lamps
XIC(S1) OTE(NS_G)
XIC(S2) OTE(NS_Y)
[XIC(S3) | XIC(S4) | XIO(RUN)] OTE(NS_R)
XIC(S3) OTE(EW_G)
XIC(S4) OTE(EW_Y)
[XIC(S1) | XIC(S2) | XIO(RUN)] OTE(EW_R)`;

  async function traffic(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D road intersection with traffic lights controlled by a PLC step sequencer; cars stop on red and go on green',
      cam: { az: 0.7, el: 0.7, r: 26, target: [0, 0, 0] },
      min: 9,
      max: 40,
      floorSize: 22
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    const IO = { inputs: ['RUN'], outputs: ['NS_G', 'NS_Y', 'NS_R', 'EW_G', 'EW_Y', 'EW_R'] };
    const ctl = { S, io: IO, source: TRAFFIC_SRC, run: true, handlers: [], cars: true, scans: 0 };
    ctl.prog = PLCEngine.parse(TRAFFIC_SRC);
    ctl.rt = new PLCEngine.Runtime(ctl.prog, IO);
    ctl.onScan = fn => ctl.handlers.push(fn);
    // roads
    const asph = k.mat(0x1d2430, { m: 0.1, r: 0.8 });
    k.box(34, 0.1, 4.4, asph, [0, 0.05, 0]);
    k.box(4.4, 0.1, 34, asph, [0, 0.06, 0]);
    const line = k.mat(0xdfe6f2, { m: 0, r: 0.6 });
    for (let i = -16; i <= 16; i += 2) {
      if (Math.abs(i) > 3) {
        k.box(1.0, 0.02, 0.1, line, [i, 0.12, 0]);
        k.box(0.1, 0.02, 1.0, line, [0, 0.13, i]);
      }
    }
    [
      [0, -2.9],
      [0, 2.9]
    ].forEach(([x, z]) => k.box(4.4, 0.02, 0.2, line, [x, 0.12, z]));
    [
      [-2.9, 0],
      [2.9, 0]
    ].forEach(([x, z]) => k.box(0.2, 0.02, 4.4, line, [x, 0.12, z]));
    // light heads
    const heads = [];
    const head = (x, z, ry, axis) => {
      const g = k.group([x, 0, z]);
      g.rotation.y = ry;
      k.cyl(0.08, 0.08, 3.0, k.mat(0x59667d, { m: 0.7, r: 0.4 }), [0, 1.5, 0], g, 10);
      k.box(0.6, 1.7, 0.5, k.mat(0x151a22, { m: 0.3, r: 0.5 }), [0, 3.2, 0], g);
      const lamps = [
        [HEX.red, 'R', 3.75],
        [HEX.amber, 'Y', 3.2],
        [HEX.green, 'G', 2.65]
      ].map(([c, id, y]) => {
        const m = k.mat(new T.Color(c).multiplyScalar(0.15).getHex(), {
          m: 0,
          r: 0.3,
          e: c,
          ei: 0,
          unique: true
        });
        const s = k.sphere(0.2, m, [0, y, 0.26], g, 16);
        const gl = k.glow(c, 1.8, [0, y, 0.5], g);
        gl.visible = false;
        return { id, m, gl, s };
      });
      heads.push({ axis, lamps });
    };
    head(2.9, -3.2, 0, 'NS');
    head(-2.9, 3.2, Math.PI, 'NS');
    head(-3.2, -2.9, Math.PI / 2, 'EW');
    head(3.2, 2.9, -Math.PI / 2, 'EW');
    k.label('North–south lights', { pos: [3.4, 5.0, -3.2], h: 0.5, fs: 22 });
    k.label('East–west lights', { pos: [-3.6, 5.0, -3.2], h: 0.5, fs: 22 });
    // cars
    const lanes = [
      { axis: 'NS', dx: 0, dz: 1, x: 0.95, z: -17, stop: -3.2 },
      { axis: 'NS', dx: 0, dz: -1, x: -0.95, z: 17, stop: 3.2 },
      { axis: 'EW', dx: 1, dz: 0, x: -17, z: -0.95, stop: -3.2 },
      { axis: 'EW', dx: -1, dz: 0, x: 17, z: 0.95, stop: 3.2 }
    ];
    const colors = [0xff6b6b, 0x5aa8ff, 0xffd166, 0x7dffcb, 0xd9c2ff, 0xe6e9ef];
    let cars = [];
    let ci = 0;
    // one template per colour; every car is a clone that shares its geometry and materials
    const carTemplates = colors.map(c => {
      const g = new T.Group();
      k.rbox(0.95, 0.5, 1.9, 0.18, k.mat(c, { m: 0.5, r: 0.3 }), [0, 0.45, 0], g);
      k.rbox(0.8, 0.4, 1.0, 0.15, k.mat(0x1a2536, { m: 0.2, r: 0.2 }), [0, 0.85, -0.1], g).castShadow = false;
      [
        [-0.5, -0.6],
        [0.5, -0.6],
        [-0.5, 0.6],
        [0.5, 0.6]
      ].forEach(([x, z]) => {
        const w = k.cyl(0.2, 0.2, 0.15, k.mat(0x0b0e13), [x, 0.2, z], g, 12);
        w.rotation.z = Math.PI / 2;
        w.castShadow = false;
      });
      return g;
    });
    const mkCar = lane => {
      const g = carTemplates[ci++ % carTemplates.length].clone(true);
      g.position.set(lane.x, 0.1, lane.z);
      g.rotation.y = Math.atan2(lane.dx, lane.dz);
      S.scene.add(g);
      return { g, lane, s: 0, v: 0 };
    };
    const along = (lane, c) => (lane.dx ? c.g.position.x * lane.dx : c.g.position.z * lane.dz);
    const stopAt = lane => (lane.dx ? lane.stop * lane.dx : lane.stop * lane.dz);
    let spawnT = [0, 1, 2, 3];
    const light = () => {
      const o = ctl.rt.physOut;
      return {
        NS: o.NS_G ? 'G' : o.NS_Y ? 'Y' : 'R',
        EW: o.EW_G ? 'G' : o.EW_Y ? 'Y' : 'R'
      };
    };
    const SCAN = 0.02;
    let acc = 0,
      uiT = 0;
    S.onFrame(dt => {
      acc += dt;
      let n = 0;
      while (acc >= SCAN && n < 8) {
        acc -= SCAN;
        n++;
        ctl.rt.scan({ RUN: ctl.run }, SCAN * 1000);
        ctl.scans++;
      }
      const o = ctl.rt.physOut,
        L = light();
      heads.forEach(h => {
        const on =
          h.axis === 'NS' ? { R: o.NS_R, Y: o.NS_Y, G: o.NS_G } : { R: o.EW_R, Y: o.EW_Y, G: o.EW_G };
        h.lamps.forEach(l => {
          l.m.emissiveIntensity = on[l.id] ? 3 : 0;
          l.gl.visible = !!on[l.id];
        });
      });
      // spawn
      lanes.forEach((ln, i) => {
        spawnT[i] -= dt;
        if (spawnT[i] <= 0 && ctl.cars) {
          const tail = cars.filter(
            c => c.lane === ln && Math.abs(along(ln, c) - (ln.dx ? ln.x * ln.dx : ln.z * ln.dz)) < 2.4
          );
          if (!tail.length) cars.push(mkCar(ln));
          spawnT[i] = 2.4 + Math.random() * 3;
        }
      });
      // drive
      cars.forEach(c => {
        const ln = c.lane,
          pos = along(ln, c),
          sp = stopAt(ln);
        let want = 3.4;
        const dStop = sp - 1.3 - pos; // distance to the stop line, bumper-adjusted
        const lamp = L[ln.axis];
        if (lamp !== 'G' && dStop > -0.2 && dStop < 6) {
          const mustStop = lamp === 'R' || dStop > 1.6;
          if (mustStop) want = clamp(dStop * 1.2, 0, 3.4);
        }
        const ahead = cars.filter(o2 => o2 !== c && o2.lane === ln && along(ln, o2) > pos);
        if (ahead.length) {
          const gap = Math.min(...ahead.map(o2 => along(ln, o2))) - pos - 2.0;
          want = Math.min(want, clamp(gap * 1.6, 0, 3.4));
        }
        c.v += (want - c.v) * Math.min(1, dt * 3);
        c.g.position.x += ln.dx * c.v * dt;
        c.g.position.z += ln.dz * c.v * dt;
      });
      cars = cars.filter(c => {
        const far = Math.abs(c.g.position.x) > 18 || Math.abs(c.g.position.z) > 18;
        if (far) S.scene.remove(c.g);
        return !far;
      });
      uiT += dt;
      if (uiT > 0.08) {
        uiT = 0;
        ctl.handlers.forEach(h => h(ctl));
      }
    });
    ctl.setRun = v => (ctl.run = !!v);
    ctl.reset = () => {
      ctl.rt = new PLCEngine.Runtime(ctl.prog, IO);
      ctl.run = true;
      cars.forEach(c => S.scene.remove(c.g));
      cars = [];
    };
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.traffic = traffic;
  Scenes.TRAFFIC_SRC = TRAFFIC_SRC;
})();
