/* PLC Academy 3D scene: a three-phase water well, as a cutaway diorama.
   The panel is the PanelSim well-pump panel (with dry-run protection); the plant model here supplies the
   pressure switch, the motor load and the well level, and moves the water. */
(() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const FT = 10; // one scene unit is ten feet of depth in the diorama
  const STATIC = -8,
    INTAKE = -17.6;

  async function well(host, opts = {}) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D cutaway of a water well: soil layers, aquifer and water table, steel casing with the submersible pump and motor, the drop pipe, a pump house with pressure tank, pressure switch and the control panel, and a utility pole feeding three-phase power',
      cam: { az: 0.38, el: 0.14, r: 46, target: [4, -5, 0] },
      min: 6,
      max: 70,
      floor: false,
      bloomThreshold: 1.4,
      bgTop: '#7fa6cf',
      bgMid: '#c9d8e6',
      bgBottom: '#e8edf2',
      exposure: 0.95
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
    S.key.position.set(14, 26, 22);
    const sc = S.key.shadow.camera;
    sc.left = -30;
    sc.right = 30;
    sc.top = 30;
    sc.bottom = -30;
    sc.far = 90;
    S.key.shadow.mapSize.set(2048, 2048);

    /* ---------- the panel and plant ---------- */
    const d = PanelDesigns.design(true);
    const ctl = { S, handlers: [], panel: null, plant: null };
    const newPanel = () => {
      const p = new PanelSim.Panel({ components: d.components, wires: d.wires, fla: d.fla });
      p.set('S1', { pos: 'A' });
      return p;
    };
    ctl.panel = newPanel();
    const plant = (ctl.plant = {
      psi: 48,
      level: STATIC,
      demand: 4, // gpm drawn by the house
      flow: 0,
      cutIn: 40,
      cutOut: 60,
      recharge: 1, // aquifer yield factor
      waterlogged: false,
      leakyCheck: false,
      starts: [],
      runSec: 0,
      lastRun: 0,
      alarms: []
    });
    ctl.onTick = fn => ctl.handlers.push(fn);

    /* ---------- earth diorama: layered block, cut along z = 0 ---------- */
    const layers = [
      [0, -1.4, 0x5b4630, 'Topsoil'],
      [-1.4, -5, 0x8d7b62, 'Clay (confining layer)'],
      [-5, -16, 0xb59a6a, 'Sand and gravel aquifer'],
      [-16, -26, 0x5d6168, 'Bedrock']
    ];
    const earth = k.group([0, 0, 0]);
    layers.forEach(([top, bot, col, name], i) => {
      const h = top - bot;
      const m = k.box(26, h, 10, k.mat(col, { r: 0.95, m: 0 }), [1, (top + bot) / 2, -5], earth);
      m.castShadow = false;
      k.label(name, { pos: [-11.2, (top + bot) / 2, 0.3], h: 0.32 });
    });
    // a painted geological cross-section on the cut face
    {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 1024;
      const g = c.getContext('2d');
      const Y = v => (-v / 26) * 1024; // scene depth -> canvas y
      const rnd = (a, b) => a + Math.random() * (b - a);
      const band = (top, bot, base, fn) => {
        g.fillStyle = base;
        g.fillRect(0, Y(top), 1024, Y(bot) - Y(top));
        fn(Y(top), Y(bot));
      };
      band(0, -1.4, '#4a3524', (y0, y1) => {
        for (let i = 0; i < 4000; i++) {
          g.fillStyle = `rgba(${rnd(30, 90)},${rnd(20, 60)},${rnd(10, 35)},.6)`;
          g.fillRect(rnd(0, 1024), rnd(y0, y1), rnd(1, 3), rnd(1, 3));
        }
        g.strokeStyle = 'rgba(40,28,14,.7)';
        for (let i = 0; i < 70; i++) {
          g.beginPath();
          const x = rnd(0, 1024),
            y = rnd(y0, y0 + 30);
          g.moveTo(x, y);
          g.quadraticCurveTo(x + rnd(-14, 14), y + 14, x + rnd(-20, 20), y + rnd(18, 40));
          g.stroke();
        }
      });
      band(-1.4, -5, '#8a7660', (y0, y1) => {
        for (let k2 = 0; k2 < 9; k2++) {
          g.fillStyle = k2 % 2 ? 'rgba(120,104,84,.55)' : 'rgba(150,132,108,.45)';
          const yy = y0 + ((y1 - y0) * k2) / 9;
          g.beginPath();
          g.moveTo(0, yy);
          for (let x = 0; x <= 1024; x += 64) g.lineTo(x, yy + Math.sin(x / 90 + k2) * 4);
          g.lineTo(1024, yy + (y1 - y0) / 9);
          g.lineTo(0, yy + (y1 - y0) / 9);
          g.fill();
        }
      });
      band(-5, -16, '#b49a6c', (y0, y1) => {
        for (let i = 0; i < 2600; i++) {
          const r = rnd(1.5, 7);
          g.fillStyle = `rgb(${rnd(120, 200)},${rnd(110, 175)},${rnd(80, 130)})`;
          g.beginPath();
          g.ellipse(rnd(0, 1024), rnd(y0, y1), r, r * rnd(0.6, 1), rnd(0, 3), 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(60,45,30,.35)';
          g.stroke();
        }
      });
      band(-16, -26, '#565a60', (y0, y1) => {
        for (let i = 0; i < 1600; i++) {
          g.fillStyle = `rgba(${rnd(60, 110)},${rnd(64, 112)},${rnd(70, 118)},.5)`;
          g.fillRect(rnd(0, 1024), rnd(y0, y1), rnd(2, 10), rnd(1, 4));
        }
        g.strokeStyle = 'rgba(25,27,30,.75)';
        g.lineWidth = 2;
        for (let i = 0; i < 26; i++) {
          g.beginPath();
          let x = rnd(0, 1024),
            y = rnd(y0, y1);
          g.moveTo(x, y);
          for (let j2 = 0; j2 < 6; j2++) g.lineTo((x += rnd(-30, 30)), (y += rnd(8, 26)));
          g.stroke();
        }
      });
      // the saturated zone: a cool blue wash below the water table
      const grad = g.createLinearGradient(0, Y(STATIC), 0, Y(-16));
      grad.addColorStop(0, 'rgba(40,140,230,.42)');
      grad.addColorStop(1, 'rgba(30,110,200,.25)');
      g.fillStyle = grad;
      g.fillRect(0, Y(STATIC), 1024, Y(-16) - Y(STATIC));
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      const face = new T.Mesh(
        new T.PlaneGeometry(26, 26),
        new T.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0 })
      );
      face.position.set(1, -13, 0.015);
      face.receiveShadow = true;
      earth.add(face);
    }
    // grass on top
    k.box(26, 0.12, 10, k.mat(0x4f8a3a, { r: 0.9, m: 0 }), [1, 0.06, -5], earth);
    k.box(26, 0.1, 8, k.mat(0x5d9a44, { r: 0.9, m: 0 }), [1, 0.05, 4], earth).receiveShadow = true;
    k.label('Water table (static level)', { pos: [6, STATIC + 0.3, 0.3], h: 0.32, color: '#cfeaff' });
    const tableLine = k.box(26, 0.05, 0.05, k.mat(0x3fa9ff, { e: 0x3fa9ff, ei: 1.5, unique: true }), [
      1,
      STATIC,
      0.05
    ]);
    void tableLine;

    /* ---------- the well: casing, water column, drop pipe, pump and motor ---------- */
    const WX = -3;
    const steel = k.mat(0x7d8691, { m: 0.85, r: 0.38 });
    const casing = new T.Mesh(
      new T.CylinderGeometry(0.8, 0.8, 26.4, 48, 1, true, 0, Math.PI),
      new T.MeshStandardMaterial({ color: 0x8a939e, metalness: 0.85, roughness: 0.32, side: T.DoubleSide })
    );
    casing.position.set(WX, -13.2 + 0.4, 0);
    casing.rotation.y = Math.PI / 2;
    S.scene.add(casing);
    const screen = new T.Mesh(
      new T.CylinderGeometry(0.81, 0.81, 5, 48, 1, true, 0, Math.PI),
      new T.MeshStandardMaterial({
        color: 0x9aa3ae,
        metalness: 0.7,
        roughness: 0.5,
        side: T.DoubleSide,
        wireframe: true
      })
    );
    screen.position.set(WX, -13.5, 0);
    screen.rotation.y = Math.PI / 2;
    S.scene.add(screen);
    k.label('Well screen', { pos: [WX - 1.8, -13.5, 0.4], h: 0.28 });
    const waterMat = new T.MeshPhysicalMaterial({
      color: 0x3aa0ff,
      transparent: true,
      opacity: 0.55,
      roughness: 0.1,
      transmission: 0,
      emissive: 0x0c3a6a,
      emissiveIntensity: 0.4,
      depthWrite: false
    });
    const water = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 1, 48, 1, false, 0, Math.PI), waterMat);
    water.rotation.y = Math.PI / 2;
    S.scene.add(water);
    const cone = new T.Mesh(
      new T.ConeGeometry(6, 1, 48, 1, true),
      new T.MeshBasicMaterial({
        color: 0x0e4b8a,
        transparent: true,
        opacity: 0.18,
        side: T.DoubleSide,
        depthWrite: false
      })
    );
    cone.rotation.x = Math.PI;
    S.scene.add(cone);
    const coneLabel = k.label('Cone of depression\n(drawdown while pumping)', {
      pos: [WX + 4.5, STATIC - 1.5, 0.4],
      h: 0.3,
      color: '#cfeaff'
    });
    const pipeTop = -1.4,
      pumpTop = -14.6;
    k.cyl(
      0.13,
      0.13,
      pipeTop - pumpTop,
      k.mat(0xe7e7e2, { r: 0.4, m: 0 }),
      [WX, (pipeTop + pumpTop) / 2, 0.05],
      undefined,
      20
    );
    const sp = 0.95;
    const pump = k.model(lib, 'sub_pump', [WX, pumpTop - 5.1 * sp, 0.05], S.scene, sp);
    const motor = k.model(lib, 'sub_motor', [WX, pumpTop - 5.1 * sp, 0.05], S.scene, sp);
    // modelled standing up in Blender (Z up), which glTF already turned into Y up: stack motor under pump
    const pb = new T.Box3().setFromObject(pump),
      mb = new T.Box3().setFromObject(motor);
    pump.position.y += pumpTop - pb.max.y;
    pump.updateWorldMatrix(true, true);
    const pb2 = new T.Box3().setFromObject(pump);
    motor.position.y += pb2.min.y - mb.max.y;
    k.label('Submersible pump\n(stages + intake)', { pos: [WX + 3, pumpTop - 1.5, 0.4], h: 0.32 });
    k.label('3-phase motor 460 V', { pos: [WX + 3, pb2.min.y - 2, 0.4], h: 0.32 });
    const spinGlow = k.glow(0x89f5ad, 3.2, [WX, pb2.min.y - 1.8, 0.5]);
    spinGlow.visible = false;
    // drop cable down the side of the pipe
    const cableCurve = k.route(
      [
        [WX + 0.22, 0.6, 0.15],
        [WX + 0.22, pb2.min.y - 0.2, 0.15]
      ],
      0.1
    );
    k.tube(cableCurve, 0.05, k.mat(0x1b1d20, { r: 0.6 }));
    k.label('Drop pipe + 3-wire drop cable', { pos: [WX + 2.6, -6, 0.4], h: 0.28 });
    const wellCap = k.model(lib, 'well_cap', [WX, 0.15, 0], S.scene, 0.62);
    void wellCap;
    k.label('Well cap', { pos: [WX, 1.6, 0], h: 0.28 });
    const pitless = k.cyl(0.24, 0.24, 0.5, steel, [WX + 0.4, pipeTop, 0.05], undefined, 16);
    pitless.rotation.z = Math.PI / 2;
    k.label('Pitless adapter\n(below frost line)', { pos: [WX - 2.4, pipeTop, 0.4], h: 0.28 });
    // buried line to the pump house and up to the tank
    const lineCurve = k.route(
      [
        [WX, pumpTop + 0.2, 0.05],
        [WX, pipeTop, 0.05],
        [5.2, pipeTop, 0.05],
        [5.2, 0.6, 0.05],
        [5.8, 0.6, 0.05]
      ],
      0.4
    );
    k.tube(
      k.route(
        [
          [WX + 0.3, pipeTop, 0.05],
          [5.2, pipeTop, 0.05],
          [5.2, 0.6, 0.05],
          [5.8, 0.6, 0.05]
        ],
        0.4
      ),
      0.12,
      k.mat(0x2f6fbf, { r: 0.4 })
    );
    const upFlow = k.flow(lineCurve, { color: 0x8fd3ff, size: 0.11, speed: 0.25, count: 90 });

    /* ---------- pump house ---------- */
    const house = k.group([9.5, 0, -2.6]);
    k.box(9, 0.3, 6, k.mat(0x9a9a96, { r: 0.85 }), [0, 0.15, 0], house);
    k.box(9, 7.5, 0.3, k.mat(0xb7a98f, { r: 0.85 }), [0, 3.9, -3], house);
    k.box(0.3, 7.5, 6, k.mat(0xb7a98f, { r: 0.85 }), [4.5, 3.9, 0], house);
    const roof = k.box(9.8, 0.25, 6.8, k.mat(0x6b4b3a, { r: 0.7 }), [0, 7.8, 0.1], house);
    roof.rotation.x = 0.08;
    k.label('Pump house', { pos: [0, 8.6, 0], parent: house, h: 0.4 });
    const tank = k.model(lib, 'pressure_tank', [-1.6, 0.3, 0.6], house, 0.75);
    tank.rotation.y = 0.3;
    const ps = k.model(lib, 'pressure_switch', [0.6, 1.6, 1.8], house, 0.9);
    const needle = ps.getObjectByName('ps_needle');
    k.label('Pressure tank', { pos: [-1.6, 4.6, 0.6], parent: house, h: 0.32 });
    k.label('Pressure switch\n+ gauge', { pos: [0.6, 3.0, 1.8], parent: house, h: 0.3 });
    k.tube(
      k.route(
        [
          [-3.7, 0.6, 2.6],
          [-0.4, 0.6, 2.6],
          [-0.4, 0.6, 1.2],
          [0.6, 0.6, 1.8],
          [0.6, 1.0, 1.8]
        ],
        0.3
      ),
      0.12,
      k.mat(0x2f6fbf, { r: 0.4 }),
      house
    );
    // house supply line with a tap
    const outCurve = k.route(
      [
        [0.6, 0.6, 2.4],
        [3.6, 0.6, 2.4],
        [3.6, 2.4, 2.4],
        [3.9, 2.4, 2.4]
      ],
      0.3
    );
    k.tube(outCurve, 0.1, k.mat(0x2f6fbf, { r: 0.4 }), house);
    const tap = k.box(0.5, 0.25, 0.25, k.mat(0xb9c1c9, { m: 0.9, r: 0.25 }), [4.05, 2.4, 2.4], house);
    void tap;
    const outFlow = k.flow(
      k.route(
        [
          [9.5 + 0.6, 0.6, -2.6 + 2.4],
          [9.5 + 3.6, 0.6, -0.2],
          [9.5 + 3.6, 2.4, -0.2],
          [9.5 + 4.2, 2.4, -0.2],
          [9.5 + 4.3, 0.4, -0.2]
        ],
        0.3
      ),
      { color: 0x8fd3ff, size: 0.09, speed: 0.6, count: 40 }
    );
    k.label('To the house', { pos: [4.2, 3.2, 2.4], parent: house, h: 0.28 });
    // control panel on the wall, door open
    const panelG = k.group([2.2, 4.2, -2.75], house);
    const encl = k.model(lib, 'enclosure', [0, 0, 0], panelG, 0.25);
    const door = encl.getObjectByName('enc_door');
    if (door) door.rotation.y = -1.7;
    const L = PanelDesigns.LAYOUT;
    ['Q1', 'F1', 'F2', 'F3', 'PM1', 'TR1', 'K1', 'OL1', 'PR1'].forEach(id => {
      const m = k.model(lib, L[id].model, [0, 0, 0], panelG, 0.25);
      m.updateWorldMatrix(true, true);
      const b = new T.Box3().setFromObject(m);
      const wz = new T.Vector3();
      panelG.getWorldPosition(wz);
      m.position.set(L[id].pos[0] * 0.25, L[id].pos[1] * 0.25, -1.21 * 0.25 - (b.min.z - wz.z));
      m.traverse(n => n.isMesh && /led|lens|window|flag/.test(n.name) && (n.material = n.material.clone()));
    });
    const panelParts = {};
    panelG.traverse(n => {
      if (n.name === 'asset_contactor') panelParts.K1 = n;
      if (n.name === 'asset_overload') panelParts.OL1 = n;
      if (n.name === 'asset_phase_monitor') panelParts.PM1 = n;
      if (n.name === 'asset_pump_relay') panelParts.PR1 = n;
    });
    k.label('Pump control panel', { pos: [0, 2.6, 0.6], parent: panelG, h: 0.32 });
    // cable from the panel down and out to the well cap
    k.tube(
      k.route(
        [
          [9.5 + 2.2, 4.2 - 2.1, -2.6 - 2.6],
          [9.5 + 2.2, -0.5, -2.6 - 2.6],
          [WX + 0.3, -0.5, -5.2],
          [WX + 0.3, -0.5, -0.1],
          [WX + 0.25, 0.4, 0.1]
        ],
        0.4
      ),
      0.09,
      k.mat(0x1b1d20, { r: 0.6 })
    );

    /* ---------- utility pole and service ---------- */
    const pole = k.group([19, 0, -4]);
    k.cyl(0.32, 0.4, 15, k.mat(0x6b5235, { r: 0.85 }), [0, 7.5, 0], pole, 16);
    k.box(5, 0.35, 0.35, k.mat(0x6b5235, { r: 0.85 }), [0, 14, 0], pole);
    const ins = [-2, 0, 2].map(
      x => (k.cyl(0.14, 0.18, 0.5, k.mat(0xbdb5aa, { r: 0.2, m: 0.1 }), [x, 14.45, 0], pole, 12), x)
    );
    const xf = k.cyl(0.8, 0.8, 1.8, k.mat(0x8a9198, { m: 0.6, r: 0.4 }), [0.9, 11.6, 0.4], pole, 24);
    void xf;
    k.label('Utility 480 V\n3-phase service', { pos: [0, 16.2, 0], parent: pole, h: 0.36 });
    const phaseCol = [0xff5c6c, 0xffd166, 0xffac5a];
    const lineFlows = ins.map((x, i) => {
      const a = new T.Vector3(19 + x, 14.7, -4),
        b = new T.Vector3(13.9, 6.6, -5.3 + i * 0.25);
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 1.6;
      const c = new T.QuadraticBezierCurve3(a, mid, b);
      k.tube(c, 0.035, k.mat(0x2a2d31, { m: 0.6, r: 0.4 }));
      const f = k.flow(c, { color: phaseCol[i], size: 0.07, speed: 0.35, count: 24 });
      f.level = 0.5;
      return f;
    });
    k.cyl(0.08, 0.08, 2, steel, [13.9, 7.4, -5], undefined, 12);

    /* ---------- the plant model ---------- */
    const pumpFlow = (dir, level, psi) => {
      if (level < INTAKE + 0.4) return 0;
      const lift = -level * FT; // feet of lift from the water level
      const head = lift + psi * 2.31 + 15;
      const q = 22 * Math.sqrt(Math.max(0, 1 - head / 330));
      return dir < 0 ? q * 0.38 : q;
    };
    let acc = 0,
      uiT = 0,
      wasRun = false;
    const stepPlant = dt => {
      const p = ctl.panel;
      const m = p.motor().s;
      const running = !!m.run;
      const q = running ? pumpFlow(m.dir, plant.level, plant.psi) : 0;
      plant.flow = q;
      // well level: drawdown while pumping, recovery from the aquifer
      const recover = 0.18 * plant.recharge * (STATIC - plant.level);
      plant.level = clamp(plant.level + (recover - q * 0.012) * dt * 6, -25, STATIC);
      plant.dry = running && plant.level < INTAKE + 0.4;
      p.plant.dry = plant.dry;
      p.plant.load = running ? (m.dir < 0 ? 0.8 : 0.9 + 0.1 * Math.min(1, q / 18)) : 1;
      // tank: a captive-air tank holds a drawdown of water between cut-in and cut-out
      const stiff = plant.waterlogged ? 9 : 1.4;
      const leak = plant.leakyCheck && !running ? 3.2 : 0;
      plant.psi = clamp(plant.psi + (q - plant.demand - leak) * stiff * 0.06 * dt * 6, 0, 85);
      // pressure switch with hysteresis
      const ps1 = p.get('PS1').s;
      if (!ps1.closed && plant.psi <= plant.cutIn) p.set('PS1', { closed: true });
      else if (ps1.closed && plant.psi >= plant.cutOut) p.set('PS1', { closed: false });
      p.step(dt);
      if (running && !wasRun) plant.starts.push(p.time);
      wasRun = !!p.motor().s.run;
      plant.starts = plant.starts.filter(t => p.time - t < 3600);
      if (wasRun) plant.runSec += dt;
    };
    const waterH = () => {
      const lvl = plant.level;
      const bottom = -25.6;
      water.scale.y = lvl - bottom;
      water.position.set(WX, (lvl + bottom) / 2, 0.02);
      const dd = STATIC - lvl;
      cone.visible = dd > 0.15;
      coneLabel.visible = cone.visible && S.labelsOn;
      cone.scale.set(1, Math.max(0.01, dd), 1);
      cone.position.set(WX, STATIC - dd / 2, -0.05);
    };
    let fanA = 0;
    S.onFrame((dt, t) => {
      acc += dt;
      let n = 0;
      while (acc >= 0.1 && n < 10) {
        acc -= 0.1;
        n++;
        stepPlant(0.1);
      }
      const p = ctl.panel;
      const m = p.motor().s;
      upFlow.level = plant.flow > 0.2 ? 1 : 0;
      upFlow.speed = 0.12 + plant.flow / 60;
      outFlow.level = plant.demand > 0.3 && plant.psi > 3 ? 1 : 0;
      lineFlows.forEach(f => (f.level = p.utility.on ? 0.6 : 0));
      if (p.utility.lost) lineFlows[{ L1: 0, L2: 1, L3: 2 }[p.utility.lost]].level = 0;
      spinGlow.visible = !!m.run;
      fanA += (m.run ? m.dir * 8 : 0) * dt;
      spinGlow.material.rotation = fanA;
      if (needle) needle.rotation.z = -(plant.psi / 100) * 4.2 + 2.1;
      waterH();
      // panel status lamps
      const k1 = p.get('K1').s;
      if (panelParts.K1) {
        const arm = panelParts.K1.getObjectByName('k_armature');
        if (arm) arm.visible = true;
      }
      const led = (part, name, col, lit) => {
        const o = panelParts[part] && panelParts[part].getObjectByName(name);
        if (o)
          o.traverse(x => {
            if (x.isMesh && x.material.emissive) {
              x.material.emissive.setHex(col);
              x.material.emissiveIntensity = lit ? 3 : 0;
            }
          });
      };
      led('PM1', 'pm_led_ok', 0x35e07a, p.get('PM1').s.ok);
      led('PM1', 'pm_led_fault', 0xff4040, !p.get('PM1').s.ok && p.utility.on);
      led('PR1', 'pr_led_run', 0x35e07a, k1.closed);
      led('PR1', 'pr_led_dry', 0xffd23a, !p.get('PR1').s.ok);
      const flag = panelParts.OL1 && panelParts.OL1.getObjectByName('ol_tripflag');
      if (flag) flag.visible = p.get('OL1').s.tripped;
      uiT += dt;
      if (uiT > 0.15) {
        uiT = 0;
        ctl.handlers.forEach(h => h(ctl));
      }
      void t;
    });

    /* ---------- controls for the lab ---------- */
    ctl.state = () => {
      const p = ctl.panel,
        m = p.motor().s;
      return {
        psi: plant.psi,
        levelFt: -plant.level * FT,
        staticFt: -STATIC * FT,
        intakeFt: -INTAKE * FT,
        flow: plant.flow,
        demand: plant.demand,
        run: !!m.run,
        dir: m.dir,
        amps: m.amps,
        hoa: p.get('S1').s.pos,
        startsHour: plant.starts.length,
        runHours: plant.runSec / 3600,
        ol: p.get('OL1').s,
        pm: p.get('PM1').s,
        pr: p.get('PR1').s,
        q1: p.get('Q1').s,
        ps: p.get('PS1').s.closed,
        events: p.events.slice(-4)
      };
    };
    ctl.set = (what, v) => {
      const p = ctl.panel;
      if (what === 'hoa') p.set('S1', { pos: v });
      if (what === 'breaker') p.set('Q1', { on: v, tripped: false });
      if (what === 'demand') plant.demand = v;
      if (what === 'reset') {
        p.set('OL1', { tripped: false, heat: 0 });
        p.set('PR1', { ok: true, low: 0, why: '' });
        if (p.get('Q1').s.tripped) p.set('Q1', { tripped: false });
      }
    };
    const FAULTS = {
      none: { label: 'No fault: a healthy system' },
      lowyield: {
        label: 'Low-yield well (the aquifer cannot keep up)',
        apply: () => (plant.recharge = 0.07)
      },
      waterlogged: {
        label: 'Waterlogged tank (lost its air charge)',
        apply: () => (plant.waterlogged = true)
      },
      checkvalve: {
        label: 'Leaking check valve (water runs back down)',
        apply: () => (plant.leakyCheck = true)
      },
      reverse: {
        label: 'Two motor leads swapped (backwards rotation)',
        apply: () => PanelDesigns.FAULTS.find(f => f.id === 'reverse').apply(ctl.panel)
      },
      phase: { label: 'Utility lost one phase', apply: () => (ctl.panel.utility.lost = 'L3') },
      ollow: { label: 'Overload set too low', apply: () => ctl.panel.set('OL1', { set: 7 }) }
    };
    ctl.FAULTS = FAULTS;
    ctl.fault = 'none';
    ctl.setFault = id => {
      ctl.panel = newPanel();
      Object.assign(plant, {
        recharge: 1,
        waterlogged: false,
        leakyCheck: false,
        starts: [],
        level: STATIC,
        psi: 48
      });
      wasRun = false;
      ctl.fault = id;
      if (FAULTS[id].apply) FAULTS[id].apply();
      ctl.panel.solve();
    };
    ctl.focus = w => {
      const v = {
        overview: { az: 0.38, el: 0.14, r: 46, target: [4, -5, 0] },
        pump: { az: 0.25, el: 0.05, r: 12, target: [WX, -17, 0] },
        house: { az: 0.2, el: 0.2, r: 15, target: [9.5, 3, -2] },
        panel: { az: 0.1, el: 0.1, r: 6.5, target: [11.7, 4.2, -5] },
        pole: { az: 0.5, el: 0.25, r: 22, target: [16, 9, -4] }
      }[w];
      if (v) S.flyTo(v);
    };
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.well = well;
})();
