/* PLC Academy 3D scenes, part D: the water-tank (analog) plant and the star-delta motor starter.
   Both run the real PLC engine for the logic and a small physical model for the plant. */
(() => {
  const { HEX } = Scenes;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ================================================================== */
  /*  TANK: analog level, 4-20 mA, ON/OFF vs PID                         */
  /* ================================================================== */
  const tankSrc = (
    lo,
    hi
  ) => `// ON/OFF control with a hysteresis band: pump starts below ${lo} %, stops above ${hi} %
LES(LEVEL,${lo}) OTL(RUN_P)
GRT(LEVEL,${hi}) OTU(RUN_P)
// A broken transmitter wire reads under 3.6 mA (raw 5760): flag a fault
LES(RAW,5760) OTE(LT_FAULT)
// The high-level float switch and the fault always override the pump
XIC(RUN_P) XIO(LSH) XIO(LT_FAULT) OTE(PUMP)`;

  async function tank(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D water tank with a pump, outlet valve, 4 to 20 milliamp level transmitter and float switches, controlled by a PLC',
      cam: { az: 0.5, el: 0.3, r: 17, target: [0, 2.6, 0] },
      min: 7,
      max: 32,
      floorSize: 16
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    const IO = { inputs: ['RAW', 'LEVEL', 'LSH'], outputs: ['PUMP', 'LT_FAULT'] };
    const ctl = {
      S,
      io: IO,
      mode: 'onoff',
      lo: 30,
      hi: 70,
      sp: 60,
      kp: 3,
      ki: 0.25,
      kd: 0,
      demand: 0.5,
      manual: 0.6,
      fault: null,
      h: 0.45,
      u: 0,
      handlers: [],
      integ: 0,
      pe: 0,
      mA: 12,
      raw: 0,
      scaled: 0,
      scans: 0
    };
    const build = () => {
      ctl.source = tankSrc(ctl.lo, ctl.hi);
      ctl.prog = PLCEngine.parse(ctl.source);
      ctl.rt = new PLCEngine.Runtime(ctl.prog, IO);
    };
    build();
    ctl.onScan = fn => ctl.handlers.push(fn);

    /* ----- tank ----- */
    const tank = k.group([0, 0, 0]);
    const glass = k.mat(0x9fd4ff, { m: 0.1, r: 0.08, a: 0.16, side: T.DoubleSide, unique: true });
    glass.depthWrite = false;
    const shell = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 5.2, 48, 1, true), glass);
    shell.position.y = 2.75;
    shell.renderOrder = 5;
    tank.add(shell);
    const steel = k.mat(0xaca396, { m: 0.9, r: 0.3 });
    [0.15, 5.35].forEach(y => k.cyl(2.3, 2.3, 0.2, steel, [0, y, 0], tank, 48));
    [0, 1, 2, 3].forEach(i => {
      const a = (i * Math.PI) / 2 + 0.78;
      k.box(0.2, 0.7, 0.2, steel, [Math.cos(a) * 1.9, -0.2, Math.sin(a) * 1.9], tank);
    });
    const liqMat = k.mat(0x2aa8ff, { m: 0.1, r: 0.15, a: 0.8, e: 0x0a5a9a, ei: 0.8, unique: true });
    liqMat.depthWrite = false;
    const liquid = new T.Mesh(new T.CylinderGeometry(2.12, 2.12, 1, 48), liqMat);
    tank.add(liquid);
    const surf = new T.Mesh(
      new T.CircleGeometry(2.12, 48),
      new T.MeshBasicMaterial({
        color: 0x8fdcff,
        transparent: true,
        opacity: 0.55,
        toneMapped: false,
        side: T.DoubleSide
      })
    );
    surf.rotation.x = -Math.PI / 2;
    tank.add(surf);
    // scale marks
    for (let i = 0; i <= 4; i++)
      k.label(i * 25 + '%', { pos: [2.55, 0.25 + i * 1.2, 0], parent: tank, h: 0.3, fs: 18 });

    /* ----- reservoir, pump, pipes ----- */
    const res = k.rbox(3.2, 1.4, 3.2, 0.2, k.mat(0x615b55, { m: 0.4, r: 0.5 }), [-7.2, 0.7, 0.8]);
    void res;
    k.label('Reservoir', { pos: [-7.2, 2.0, 0.8], h: 0.36, fs: 20 });
    const pump = k.group([-4.4, 0.7, 0.8]);
    k.cyl(0.7, 0.7, 0.5, k.mat(0xc0392b, { m: 0.4, r: 0.4 }), [0, 0, 0], pump, 32).rotation.x = Math.PI / 2;
    const imp = k.group([0, 0, 0.3], pump);
    for (let i = 0; i < 5; i++) {
      const pv = new T.Group();
      pv.rotation.z = (i * Math.PI * 2) / 5;
      imp.add(pv);
      k.box(0.08, 0.5, 0.06, k.mat(0xefece6, { m: 0.8, r: 0.3 }), [0, 0.3, 0], pv);
    }
    k.rbox(1.1, 0.9, 0.9, 0.1, k.mat(0x9e652b, { m: 0.55, r: 0.35 }), [-0.9, 0, 0], pump);
    k.label('Pump', { pos: [0, 1.4, 0], parent: pump, h: 0.36, fs: 20 });
    const pipeMat = k.mat(0x6e7f98, { m: 0.8, r: 0.3 });
    const inPath = k.route(
      [
        [-7.2, 0.9, 0.8],
        [-5.4, 0.7, 0.8],
        [-4.4, 0.7, 0.8],
        [-3.2, 0.7, 0.8],
        [-3.2, 6.1, 0.8],
        [-0.4, 6.1, 0.8],
        [-0.4, 4.6, 0.8]
      ],
      0.5
    );
    k.tube(inPath, 0.17, pipeMat);
    const inFlow = k.flow(inPath, { color: 0x6fd0ff, size: 0.11, speed: 0.6, count: 46 });
    const outPath = k.route(
      [
        [2.3, 0.8, 0],
        [4.4, 0.8, 0],
        [4.4, 0.8, 2.6],
        [6.4, 0.8, 2.6]
      ],
      0.4
    );
    k.tube(outPath, 0.17, pipeMat);
    const outFlow = k.flow(outPath, { color: 0x6fd0ff, size: 0.11, speed: 0.6, count: 30 });
    const valve = k.group([3.4, 0.8, 0]);
    k.sphere(0.34, k.mat(0x504b46, { m: 0.6, r: 0.4 }), [0, 0, 0], valve);
    const handle = k.box(0.9, 0.1, 0.12, k.mat(0xff8a4c, { m: 0.2, r: 0.4 }), [0, 0.5, 0], valve);
    k.label('Outlet valve\n(demand)', { pos: [0, 1.4, 0], parent: valve, h: 0.5, fs: 18 });

    /* ----- instruments ----- */
    const lt = k.group([2.5, 2.7, 0]);
    k.cyl(0.26, 0.26, 0.9, k.mat(0x9e652b, { m: 0.6, r: 0.3 }), [0.4, 0, 0], lt, 24).rotation.z = Math.PI / 2;
    const ltScr = k.screen(1.5, 0.8, 256);
    ltScr.position.set(1.4, 0.0, 0.3);
    lt.add(ltScr);
    k.label('LT-101 level transmitter', { pos: [1.2, 0.9, 0], parent: lt, h: 0.36, fs: 18 });
    const mkFloat = (y, name) => {
      const f = k.group([-2.35, y, 0]);
      k.cyl(0.18, 0.18, 0.5, k.mat(0xff8a4c, { m: 0.3, r: 0.4 }), [0, 0, 0], f, 16).rotation.z = Math.PI / 2;
      const led = k.led(HEX.red, [-0.35, 0.2, 0], f, 0.08);
      k.label(name, { pos: [-1.0, 0, 0], parent: f, h: 0.34, fs: 20 });
      return led;
    };
    const lshLed = mkFloat(4.5, 'LSH (high)');
    const cab = k.group([6.2, 0, -2.4]);
    k.rbox(2.8, 3.4, 1.1, 0.1, k.mat(0x504a45, { m: 0.5, r: 0.45 }), [0, 1.7, 0], cab);
    const cabScr = k.screen(2.4, 2.0, 512);
    cabScr.position.set(0, 1.9, 0.57);
    cab.add(cabScr);
    k.label('PLC', { pos: [0, 3.9, 0], parent: cab, h: 0.46, fs: 24 });
    const sig = k.route(
      [
        [2.5, 2.7, 0.2],
        [2.5, 2.7, -2.4],
        [5.2, 2.7, -2.4]
      ],
      0.3
    );
    k.tube(sig, 0.04, k.mat(HEX.purple, { m: 0.2, r: 0.6 }));
    const sigFlow = k.flow(sig, { color: 0xeae3d7, size: 0.07, speed: 0.5 });
    sigFlow.level = 1;

    /* ----- model + control ----- */
    const SCAN = 0.02;
    let acc = 0,
      uiT = 0,
      impA = 0,
      noise = 0;
    const doScan = () => {
      const f = ctl.fault;
      ctl.mA = f === 'break' ? 0 : f === 'stuck' ? 12 : 4 + 16 * ctl.h + noise;
      ctl.raw = Math.round(ctl.mA * 1600);
      ctl.scaled = clamp(((ctl.raw - 6400) / 25600) * 100, -25, 125);
      ctl.lsh = ctl.h > 0.9;
      const r = ctl.rt.scan({ RAW: ctl.raw, LEVEL: Math.round(ctl.scaled), LSH: ctl.lsh }, SCAN * 1000);
      ctl.scans++;
      const blocked = ctl.lsh || r.outputs.LT_FAULT;
      let u = 0;
      if (ctl.mode === 'onoff') u = ctl.rt.physOut.PUMP ? 1 : 0;
      else if (ctl.mode === 'manual') u = blocked ? 0 : ctl.manual;
      else {
        const e = (ctl.sp - ctl.scaled) / 100;
        ctl.integ = clamp(ctl.integ + e * SCAN, -2, 2);
        const d = (e - ctl.pe) / SCAN;
        ctl.pe = e;
        u = clamp(ctl.kp * e + ctl.ki * ctl.integ * 10 + ctl.kd * d, 0, 1);
        if (blocked) {
          u = 0;
          ctl.integ = 0;
        }
      }
      ctl.uCmd = u;
    };
    const liquidSet = h => {
      const H = Math.max(h, 0.002) * 4.9;
      liquid.scale.y = H;
      liquid.position.y = 0.25 + H / 2;
      surf.position.y = 0.25 + H + 0.005;
    };
    const drawCab = () =>
      cabScr.userData.draw((g, w, h) => {
        g.fillStyle = '#181512';
        g.fillRect(0, 0, w, h);
        const row = (i, a, b, c) => {
          g.font = `600 ${h * 0.075}px "Segoe UI", sans-serif`;
          g.fillStyle = '#bfb8ae';
          g.textAlign = 'left';
          g.fillText(a, 14, h * (0.12 + i * 0.125));
          g.font = `700 ${h * 0.085}px Consolas, monospace`;
          g.fillStyle = c || '#7dffcb';
          g.textAlign = 'right';
          g.fillText(b, w - 14, h * (0.12 + i * 0.125));
        };
        row(0, 'Current', ctl.mA.toFixed(2) + ' mA');
        row(1, 'Raw count', String(ctl.raw));
        row(2, 'Scaled level', ctl.scaled.toFixed(1) + ' %', ctl.rt.physOut.LT_FAULT ? '#ff7a7a' : '#7dffcb');
        row(
          3,
          ctl.mode === 'pid' ? 'Setpoint' : 'Band',
          ctl.mode === 'pid' ? ctl.sp + ' %' : ctl.lo + '–' + ctl.hi + ' %',
          '#ffd166'
        );
        row(4, 'Pump', Math.round(ctl.u * 100) + ' %', ctl.u > 0.05 ? '#51ec85' : '#aea599');
        row(5, 'High float LSH', ctl.lsh ? 'TRIPPED' : 'clear', ctl.lsh ? '#ff7a7a' : '#aea599');
        row(
          6,
          'Transmitter',
          ctl.rt.physOut.LT_FAULT ? 'WIRE FAULT' : 'OK',
          ctl.rt.physOut.LT_FAULT ? '#ff7a7a' : '#aea599'
        );
      });
    const drawLT = () =>
      ltScr.userData.draw((g, w, h) => {
        g.fillStyle = '#1d1a17';
        g.fillRect(0, 0, w, h);
        g.fillStyle = ctl.fault === 'break' ? '#ff7a7a' : '#7dffcb';
        g.font = `700 ${h * 0.5}px Consolas, monospace`;
        g.textAlign = 'center';
        g.fillText(ctl.mA.toFixed(1), w / 2, h * 0.62);
        g.fillStyle = '#bfb8ae';
        g.font = `600 ${h * 0.22}px "Segoe UI", sans-serif`;
        g.fillText('mA', w / 2, h * 0.92);
      });
    S.onFrame(dt => {
      acc += dt;
      let n = 0;
      noise = (Math.random() - 0.5) * 0.04;
      while (acc >= SCAN && n < 8) {
        acc -= SCAN;
        n++;
        doScan();
        // plant physics
        const qin = 0.05 * ctl.u,
          qout = ctl.demand * 0.05 * Math.sqrt(Math.max(ctl.h, 0));
        ctl.h = clamp(ctl.h + (qin - qout) * SCAN, 0, 1);
      }
      ctl.u = S.damp(ctl.u, ctl.uCmd || 0, 6, dt || 0.016);
      liquidSet(ctl.h);
      inFlow.level = ctl.u > 0.03 ? Math.min(1, ctl.u * 1.2 + 0.15) : 0;
      outFlow.level = ctl.h > 0.01 && ctl.demand > 0.02 ? Math.min(1, ctl.demand * 1.1 + 0.1) : 0;
      impA += ctl.u * 14 * dt;
      imp.rotation.z = impA;
      handle.rotation.z = lerp(Math.PI / 2, 0, ctl.demand);
      lshLed.set(ctl.lsh);
      lshLed.lens.material.color.setHex(ctl.lsh ? 0xff4d5e : 0x330a10);
      uiT += dt;
      if (uiT > 0.1) {
        uiT = 0;
        drawCab();
        drawLT();
        ctl.handlers.forEach(h => h(ctl));
      }
    });
    ctl.setMode = m => {
      ctl.mode = m;
      ctl.integ = 0;
      ctl.pe = 0;
    };
    ctl.setBand = (lo, hi) => {
      ctl.lo = lo;
      ctl.hi = hi;
      build();
      ctl.handlers.forEach(h => h(ctl, true));
    };
    ctl.setFault = f => (ctl.fault = f || null);
    ctl.reset = () => {
      ctl.h = 0.45;
      ctl.u = 0;
      ctl.integ = 0;
      ctl.fault = null;
      build();
      ctl.handlers.forEach(h => h(ctl, true));
    };
    ctl.focus = w => {
      const v = {
        overview: { az: 0.5, el: 0.3, r: 17, target: [0, 2.6, 0] },
        sensor: { az: 0.6, el: 0.2, r: 8, target: [2.4, 2.8, 0] },
        pump: { az: 0.3, el: 0.3, r: 9, target: [-5, 1, 0.8] },
        panel: { az: -0.3, el: 0.2, r: 9, target: [6, 1.9, -2.4] }
      }[w];
      if (v) S.flyTo(v);
    };
    liquidSet(ctl.h);
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.tank = tank;

  /* ================================================================== */
  /*  STARTER: contactors, star-delta, rotating magnetic field           */
  /* ================================================================== */
  const SD_SAFE = `// Start/stop seal-in with overload contact
[XIC(START) | XIC(RUN)] XIC(STOP) XIC(OVL) OTE(RUN)
// Star time: 4 s
XIC(RUN) TON(T1,4s)
// Main contactor
XIC(RUN) OTE(K1)
// Star contactor: only while timing, never while delta is closed
XIC(RUN) XIO(T1.DN) XIO(K3F) OTE(K2)
// Dead time: wait 0.1 s after star has really opened
XIC(T1.DN) XIO(K2F) TON(T2,100ms)
// Delta contactor, interlocked with star
XIC(T2.DN) XIO(K2F) OTE(K3)`;
  const SD_UNSAFE = `// Start/stop seal-in with overload contact
[XIC(START) | XIC(RUN)] XIC(STOP) XIC(OVL) OTE(RUN)
// Star time: 4 s
XIC(RUN) TON(T1,4s)
// Main contactor
XIC(RUN) OTE(K1)
// Star contactor (NO interlock)
XIC(RUN) XIO(T1.DN) OTE(K2)
// Delta contactor (NO interlock, NO dead time)
XIC(T1.DN) OTE(K3)`;
  const DOL = `// Direct on line: START seals in, K1 connects the motor to the supply
[XIC(START) | XIC(RUN)] XIC(STOP) XIC(OVL) OTE(RUN)
XIC(RUN) OTE(K1)`;

  async function starter(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D three-phase motor cutaway with rotating magnetic field, three contactors and a PLC running a star-delta start',
      cam: { az: -0.25, el: 0.22, r: 17, target: [0.5, 2.3, 0] },
      min: 6,
      max: 30,
      floorSize: 16
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    const IO = { inputs: ['START', 'STOP', 'OVL', 'K2F', 'K3F'], outputs: ['RUN', 'K1', 'K2', 'K3'] };
    const ctl = {
      S,
      io: IO,
      mode: 'stardelta',
      safe: true,
      dev: { START: false, STOP: false },
      tripped: false,
      handlers: [],
      speed: 0,
      field: 0,
      current: 0,
      event: '',
      scans: 0
    };
    const sources = () => (ctl.mode === 'dol' ? DOL : ctl.safe ? SD_SAFE : SD_UNSAFE);
    const build = () => {
      ctl.source = sources();
      ctl.prog = PLCEngine.parse(ctl.source);
      ctl.rt = new PLCEngine.Runtime(ctl.prog, IO);
    };
    build();
    ctl.onScan = fn => ctl.handlers.push(fn);

    /* ----- motor ----- */
    const M = k.group([4.2, 2.4, 0]);
    const ringShape = new T.Shape();
    ringShape.absarc(0, 0, 1.9, 0, Math.PI * 2, false);
    const hole = new T.Path();
    hole.absarc(0, 0, 0.98, 0, Math.PI * 2, true);
    ringShape.holes.push(hole);
    const ringGeo = new T.ExtrudeGeometry(ringShape, { depth: 2.2, bevelEnabled: false, curveSegments: 48 });
    ringGeo.translate(0, 0, -1.1);
    const ring = new T.Mesh(ringGeo, k.mat(0x55504a, { m: 0.6, r: 0.4, a: 0.4, unique: true }));
    ring.material.depthWrite = false;
    ring.renderOrder = 3;
    M.add(ring);
    k.cyl(0.08, 0.08, 4, k.mat(0xe2dbcf, { m: 0.9, r: 0.2 }), [0, 0, 0.4], M, 16).rotation.x = Math.PI / 2;
    const phaseCol = [0xff5c6c, 0xffd166, 0xffac5a];
    const blocks = [
      { a: 0, p: 0, s: 1 },
      { a: 60, p: 2, s: -1 },
      { a: 120, p: 1, s: 1 },
      { a: 180, p: 0, s: -1 },
      { a: 240, p: 2, s: 1 },
      { a: 300, p: 1, s: -1 }
    ].map(b => {
      const mat = k.mat(phaseCol[b.p], { m: 0.3, r: 0.4, e: phaseCol[b.p], ei: 0, unique: true });
      const g = new T.Group();
      g.rotation.z = (b.a * Math.PI) / 180;
      M.add(g);
      k.box(0.5, 0.75, 2.1, mat, [1.38, 0, 0], g);
      return Object.assign(b, { mat });
    });
    const rotor = new T.Group();
    M.add(rotor);
    k.cyl(0.75, 0.75, 2.3, k.mat(0x6c7a90, { m: 0.85, r: 0.35 }), [0, 0, 0], rotor, 32).rotation.x =
      Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      k.box(
        0.12,
        0.12,
        2.35,
        k.mat(0xd9a05b, { m: 0.9, r: 0.3 }),
        [Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0],
        rotor
      );
    }
    k.box(0.3, 0.9, 0.08, k.mat(0xffffff, { e: 0xffffff, ei: 1, unique: true }), [0, 0.45, 1.2], rotor);
    // field arrow
    const arrow = new T.Group();
    M.add(arrow);
    const arrMat = k.mat(0xffffff, { e: 0xffffff, ei: 2.4, unique: true });
    k.box(0.8, 0.1, 0.1, arrMat, [0.4, 0, 1.28], arrow);
    const head = new T.Mesh(new T.ConeGeometry(0.2, 0.4, 16), arrMat);
    head.rotation.z = -Math.PI / 2;
    head.position.set(0.95, 0, 1.28);
    arrow.add(head);
    k.label('Rotating\nmagnetic field', { pos: [0, 2.7, 1.2], parent: M, h: 0.6, fs: 20 });
    k.label('Rotor', { pos: [0, -2.4, 1.2], parent: M, h: 0.32, fs: 20 });
    [-1.9, 0, 1.9].forEach((x, i) => void i || void x);
    // terminal box with links
    const tbx = k.group([4.2, 5.2, 0]);
    k.rbox(3.0, 0.8, 1.2, 0.1, k.mat(0x504a45, { m: 0.5, r: 0.45 }), [0, 0, 0], tbx);
    const term = {};
    ['U1', 'V1', 'W1', 'W2', 'U2', 'V2'].forEach((n, i) => {
      const x = -1.1 + (i % 3) * 1.1,
        z = i < 3 ? 0.3 : -0.3;
      k.cyl(0.13, 0.13, 0.25, k.mat(0xe8e2d8, { m: 0.9, r: 0.25 }), [x, 0.5, z], tbx, 16);
      term[n] = [x, z];
    });
    k.label('U1  V1  W1\nW2  U2  V2', { pos: [0, 1.4, 0], parent: tbx, h: 0.5, fs: 18 });
    const linkMat = k.mat(0xff8a4c, { m: 0.6, r: 0.35, e: 0xff5a1c, ei: 0.7, unique: true });
    const starLinks = new T.Group();
    tbx.add(starLinks);
    k.box(2.4, 0.08, 0.12, linkMat, [0, 0.7, -0.3], starLinks);
    const deltaLinks = new T.Group();
    tbx.add(deltaLinks);
    [
      ['U1', 'W2'],
      ['V1', 'U2'],
      ['W1', 'V2']
    ].forEach(([a, b]) => {
      const p = term[a],
        q = term[b];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const bar = k.box(0.1, 0.08, len, linkMat, [(p[0] + q[0]) / 2, 0.7, (p[1] + q[1]) / 2], deltaLinks);
      bar.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]);
    });
    const linkLabel = k.label('STAR link', {
      pos: [0, 2.1, 0],
      parent: tbx,
      h: 0.4,
      fs: 20,
      color: '#ffc29a'
    });

    /* ----- contactors ----- */
    const names = [
      ['K1', 'MAIN', -6.4],
      ['K2', 'STAR', -4.2],
      ['K3', 'DELTA', -2.0]
    ];
    const KC = {};
    names.forEach(([id, role, x]) => {
      const g = k.group([x, 0, 0]);
      k.rbox(1.7, 2.4, 1.2, 0.1, k.mat(0x504a45, { m: 0.5, r: 0.45 }), [0, 1.5, 0], g);
      const arm = k.box(1.1, 0.4, 0.5, k.mat(0xc0b8ae, { m: 0.8, r: 0.3 }), [0, 1.9, 0.62], g);
      const led = k.led(HEX.amber, [-0.55, 2.4, 0.62], g, 0.09);
      k.label(id + '\n' + role, { pos: [0, 3.35, 0], parent: g, h: 0.62, fs: 22 });
      KC[id] = { g, arm, led, t: 0, main: false, aux: false, coil: false };
    });
    const bus = k.group([-8.5, 0, 0]);
    k.label('Supply\nL1 L2 L3', { pos: [0, 3.2, 0], parent: bus, h: 0.6, fs: 20 });
    const flows = [0, 1, 2].map(i => {
      const z = -0.4 + 0.4 * i;
      const col = phaseCol[i];
      const pa = k.route(
        [
          [-9.2, 3.1, z],
          [-6.4, 3.1, z]
        ],
        0.2
      );
      const pb = k.route(
        [
          [-6.4, 0.9, z],
          [-6.4, 0.35, z],
          [2.1, 0.35, z],
          [2.1, 5.2, z],
          [3.2 + 1.1 * i, 5.2, z]
        ],
        0.35
      );
      k.tube(pa, 0.05, k.mat(col, { m: 0.3, r: 0.5 }));
      k.tube(pb, 0.05, k.mat(col, { m: 0.3, r: 0.5 }));
      const fa = k.flow(pa, { color: col, size: 0.07, speed: 0.3, count: 12 });
      const fb = k.flow(pb, { color: col, size: 0.07, speed: 0.5, count: 40 });
      fa.level = 0.3;
      return fb;
    });
    // operator buttons
    const ped = k.group([-5.2, 0, 3.4]);
    k.rbox(1.8, 1.0, 0.8, 0.1, k.mat(0x504b46, { m: 0.5, r: 0.45 }), [0, 0.5, 0], ped);
    const bS = k.cyl(
      0.26,
      0.28,
      0.18,
      k.mat(HEX.green, { m: 0.1, r: 0.35, e: 0x0d6b43, ei: 0.6, unique: true }),
      [-0.45, 1.1, 0],
      ped,
      28
    );
    const bT = k.cyl(
      0.26,
      0.28,
      0.18,
      k.mat(HEX.red, { m: 0.1, r: 0.35, e: 0x7a1020, ei: 0.5, unique: true }),
      [0.45, 1.1, 0],
      ped,
      28
    );
    k.label('START', { pos: [-0.45, 1.6, 0], parent: ped, h: 0.34, fs: 20 });
    k.label('STOP', { pos: [0.45, 1.6, 0], parent: ped, h: 0.34, fs: 20 });
    const hS = k.cyl(0.45, 0.45, 0.6, k.mat(0, { a: 0.0001 }), [-0.45, 1.1, 0], ped, 12);
    const hT = k.cyl(0.45, 0.45, 0.6, k.mat(0, { a: 0.0001 }), [0.45, 1.1, 0], ped, 12);
    S.pickable(hS, { dev: 'START' });
    S.pickable(hT, { dev: 'STOP' });
    S.onPick(o => o.userData.dev && ctl.toggle(o.userData.dev));
    // spark for a short circuit
    const spark = k.glow(0xffd166, 5, [-4.2, 1.8, 0.8]);
    spark.visible = false;
    let sparkT = 0;

    /* ----- physics ----- */
    const SCAN = 0.01;
    let acc = 0,
      uiT = 0,
      fieldA = 0,
      rotA = 0,
      fieldW = 0;
    const PULL = 0.04,
      AUX_OFF = 0.03,
      MAIN_CLEAR = 0.06,
      DROP_START = 0;
    void DROP_START;
    const contactor = (c, coil, dt) => {
      if (coil) {
        c.t = Math.min(c.t + dt, 1);
        if (c.t >= PULL && !c.main) {
          c.main = true;
          c.aux = true;
        }
        c.dropT = 0;
      } else {
        c.dropT = (c.dropT || 0) + dt;
        if (c.dropT >= AUX_OFF) c.aux = false;
        if (c.dropT >= MAIN_CLEAR) c.main = false;
        if (!c.main) c.t = 0;
      }
      c.coil = coil;
    };
    const doScan = () => {
      const physIn = {
        START: ctl.dev.START,
        STOP: !ctl.dev.STOP,
        OVL: !ctl.tripped,
        K2F: KC.K2.aux,
        K3F: KC.K3.aux
      };
      ctl.rt.scan(physIn, SCAN * 1000);
      ctl.scans++;
      const o = ctl.rt.physOut;
      ['K1', 'K2', 'K3'].forEach(id => contactor(KC[id], !!o[id], SCAN));
      const k1 = KC.K1.main,
        star = KC.K2.main,
        delta = ctl.mode === 'dol' ? true : KC.K3.main;
      if (ctl.mode !== 'dol' && star && delta && !ctl.tripped) {
        ctl.tripped = true;
        sparkT = 1.2;
        ctl.event =
          'SHORT CIRCUIT: star and delta contactors were closed together. The breaker tripped. (Simulation only.)';
      }
      const powered = k1 && (ctl.mode === 'dol' || star || delta) && !ctl.tripped;
      const vf = ctl.mode === 'dol' ? 1 : delta ? 1 : star ? 0.577 : 0;
      ctl.powered = powered;
      ctl.vf = vf;
      const target = powered ? (vf < 1 ? 0.8 : 0.97) : 0;
      if (powered) {
        const accel = (vf * vf) / 1.5;
        ctl.speed += (target - ctl.speed) * accel * SCAN * 1.6;
        const slipFrac = clamp(1 - ctl.speed / target, 0, 1);
        ctl.current =
          (vf < 1 ? 1 / 3 : 1) *
          (0.55 + 5.5 * Math.pow(slipFrac, 1.4)) *
          (ctl.mode === 'dol' || delta ? 1 : 1);
      } else {
        ctl.speed = Math.max(0, ctl.speed - ctl.speed * SCAN * 0.4);
        ctl.current = 0;
      }
    };
    const draw = () => 0;
    void draw;
    S.onFrame((dt, t) => {
      acc += dt;
      let n = 0;
      while (acc >= SCAN && n < 12) {
        acc -= SCAN;
        n++;
        doScan();
      }
      fieldW = S.damp(fieldW, ctl.powered ? 1 : 0, 12, dt || 0.016);
      const wField = 3.2 * fieldW;
      fieldA += wField * dt;
      rotA += ctl.speed * 3.2 * dt;
      rotor.rotation.z = rotA;
      blocks.forEach(b => {
        const s = Math.sin(fieldA - b.p * ((2 * Math.PI) / 3)) * b.s;
        b.mat.emissiveIntensity = Math.max(0, s) * 2.6 * fieldW;
      });
      arrow.rotation.z = fieldA - Math.PI / 2;
      arrow.visible = fieldW > 0.05;
      Object.keys(KC).forEach(id => {
        const c = KC[id];
        c.arm.position.y = S.damp(c.arm.position.y, c.main ? 1.6 : 1.9, 30, dt || 0.016);
        c.led.set(c.coil);
      });
      flows.forEach(f => (f.level = KC.K1.main && !ctl.tripped ? 1 : 0));
      const starOn = ctl.mode !== 'dol' && KC.K2.main;
      starLinks.visible = starOn;
      deltaLinks.visible = ctl.mode === 'dol' || KC.K3.main || !starOn;
      linkLabel.visible = S.labelsOn;
      bS.position.y = S.damp(bS.position.y, ctl.dev.START ? 1.0 : 1.1, 18, dt || 0.016);
      bT.position.y = S.damp(bT.position.y, ctl.dev.STOP ? 1.0 : 1.1, 18, dt || 0.016);
      sparkT = Math.max(0, sparkT - dt);
      spark.visible = sparkT > 0;
      spark.scale.setScalar(3 + Math.sin(t * 80) * 1.5);
      uiT += dt;
      if (uiT > 0.08) {
        uiT = 0;
        ctl.handlers.forEach(h => h(ctl));
      }
    });
    ctl.toggle = name => {
      ctl.dev[name] = !ctl.dev[name];
    };
    ctl.setMode = (mode, safe) => {
      ctl.mode = mode;
      if (safe !== undefined) ctl.safe = safe;
      ctl.reset();
    };
    ctl.resetTrip = () => {
      ctl.tripped = false;
      ctl.event = '';
    };
    ctl.reset = () => {
      ctl.dev.START = ctl.dev.STOP = false;
      ctl.tripped = false;
      ctl.speed = ctl.current = 0;
      ctl.event = '';
      Object.values(KC).forEach(c =>
        Object.assign(c, { t: 0, main: false, aux: false, coil: false, dropT: 0 })
      );
      build();
      ctl.handlers.forEach(h => h(ctl, true));
    };
    ctl.focus = w => {
      const v = {
        overview: { az: -0.25, el: 0.22, r: 17, target: [0.5, 2.3, 0] },
        motor: { az: 0, el: 0.05, r: 8.5, target: [4.2, 2.4, 0] },
        contactors: { az: -0.15, el: 0.25, r: 9.5, target: [-4.2, 1.8, 0] },
        terminals: { az: 0.1, el: 0.35, r: 6.5, target: [4.2, 5.2, 0] }
      }[w];
      if (v) S.flyTo(v);
    };
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.starter = starter;
})();
