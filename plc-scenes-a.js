/* PLC Academy 3D scenes, part A: the rack (hardware), the scan-cycle theater, and the conveyor plant.
   Every scene is `Scenes.name(host, opts)` -> Promise of a controller (or null when 3D is unavailable).
   The controllers expose plain methods so the lab panels (plc-labs.js) can drive them. */
const Scenes = (() => {
  const T = () => window.THREE;
  const HEX = {
    steel: 0xb4aba0,
    dark: 0x292420,
    plastic: 0x393632,
    panel: 0x191614,
    green: 0x3ecf8e,
    blue: 0xffa64c,
    amber: 0xffc94d,
    orange: 0xff8a4c,
    purple: 0xffe88c,
    cyan: 0x4fe380,
    red: 0xff5c6c,
    copper: 0xc8793a
  };

  /* ================================================================== */
  /*  RACK: the hardware, exploded view, clickable parts                */
  /* ================================================================== */
  const RACK_MODULES = [
    { id: 'psu', name: 'Power supply', short: 'PSU', color: HEX.green },
    { id: 'cpu', name: 'CPU', short: 'CPU', color: HEX.blue },
    { id: 'di', name: 'Digital inputs', short: 'DI', color: HEX.amber },
    { id: 'do', name: 'Digital outputs', short: 'DO', color: HEX.orange },
    { id: 'ai', name: 'Analog inputs', short: 'AI', color: HEX.purple },
    { id: 'com', name: 'Communications', short: 'COM', color: HEX.cyan }
  ];

  async function rack(host, o = {}) {
    const S = await Gfx3D.stage(host, {
      label:
        'Exploded 3D view of a modular PLC: power supply, CPU, digital input, digital output, analog input and communication modules on a DIN rail',
      cam: { az: 0.42, el: 0.3, r: 15.5, target: [0, 1.7, 0.6] },
      min: 5,
      max: 30,
      floorSize: 14,
      autoRotate: false
    });
    if (!S) return null;
    const THREE = S.THREE,
      k = S.k;
    const ctl = { S, selected: null, handlers: [], pressed: false };
    const emit = (...a) => ctl.handlers.forEach(h => h(...a));
    ctl.onSelect = fn => ctl.handlers.push(fn);

    // back panel and DIN rail
    k.rbox(15.4, 5.6, 0.2, 0.15, k.mat(0x3e3a35, { m: 0.35, r: 0.5 }), [0, 2.3, -0.9]);
    k.box(15, 0.34, 0.14, k.mat(0xdcd4c7, { m: 0.95, r: 0.25 }), [0, 1.9, -0.78]);

    const mods = {};
    const bodyDark = c => k.mat(c, { m: 0.15, r: 0.5, unique: true });
    RACK_MODULES.forEach((m, i) => {
      const g = k.group([0, 0, 0]);
      const body = k.rbox(1.5, 3.6, 1.5, 0.1, bodyDark(0x413d39), [0, 1.9, 0], g);
      k.box(1.52, 0.28, 1.52, k.mat(m.color, { m: 0.1, r: 0.45 }), [0, 3.62, 0], g);
      // dark front window
      k.box(1.26, 1.9, 0.05, k.mat(HEX.panel, { m: 0.3, r: 0.25 }), [0, 2.35, 0.76], g);
      // terminal block (lifts forward when exploded)
      const tb = k.group([0, 0.62, 0.78], g);
      k.rbox(1.34, 0.78, 0.42, 0.05, k.mat(0xc0b8ae, { m: 0.3, r: 0.5 }), [0, 0, 0], tb);
      const screws = [];
      for (let j = 0; j < 4; j++)
        for (let r = 0; r < 2; r++) {
          const sc = k.cyl(
            0.09,
            0.09,
            0.06,
            k.mat(0x6c7787, { m: 0.9, r: 0.3 }),
            [-0.44 + j * 0.3, 0.2 - r * 0.38, 0.22],
            tb,
            16
          );
          sc.rotation.x = Math.PI / 2;
          screws.push(sc);
        }
      const leds = [];
      const lab = k.label(m.short, { pos: [0, 4.25, 0], parent: g, h: 0.46, fs: 30 });
      const info = { id: m.id, g, body, tb, leds, def: m, x: 0 };
      // module-specific front detail
      if (m.id === 'psu') {
        leds.push(k.led(HEX.green, [-0.45, 3.05, 0.8], g));
        k.label('24 V OK', { pos: [0.25, 3.05, 0.9], parent: g, h: 0.22, fs: 20 });
        k.cyl(0.2, 0.2, 0.08, k.mat(0x55606f, { m: 0.8, r: 0.3 }), [0.35, 2.3, 0.82], g).rotation.x =
          Math.PI / 2;
        k.label('24 V DC', { pos: [0, 2.3, 0.95], parent: g, h: 0.22, fs: 20 });
        leds[0].set(true);
      } else if (m.id === 'cpu') {
        leds.push(
          k.led(HEX.green, [-0.45, 3.1, 0.8], g),
          k.led(HEX.amber, [-0.45, 2.85, 0.8], g),
          k.led(HEX.red, [-0.45, 2.6, 0.8], g)
        );
        k.label('RUN\nSTOP\nERR', { pos: [0.1, 2.85, 0.9], parent: g, h: 0.6, fs: 17 });
        const scr = k.screen(0.95, 0.5, 192);
        scr.position.set(0.1, 2.0, 0.8);
        g.add(scr);
        info.screen = scr;
        const port = k.box(0.5, 0.3, 0.1, k.mat(0x12100f, { m: 0.2, r: 0.4 }), [0.3, 1.45, 0.8], g);
        info.link = k.led(HEX.green, [0.18, 1.62, 0.86], g, 0.03);
        info.link.set(true);
        k.cyl(0.14, 0.14, 0.1, k.mat(0x768196, { m: 0.8, r: 0.3 }), [-0.4, 1.6, 0.82], g).rotation.x =
          Math.PI / 2;
        k.label('MODE', { pos: [-0.4, 1.3, 0.9], parent: g, h: 0.2, fs: 18 });
        leds[0].set(true);
        void port;
      } else if (m.id === 'di' || m.id === 'do') {
        for (let a = 0; a < 8; a++)
          leds.push(
            k.led(
              m.id === 'di' ? HEX.amber : HEX.orange,
              [-0.3 + (a % 2) * 0.6, 3.05 - Math.floor(a / 2) * 0.28, 0.8],
              g,
              0.045
            )
          );
        k.label(m.id === 'di' ? 'I0 … I7' : 'Q0 … Q7', { pos: [0, 1.65, 0.95], parent: g, h: 0.24, fs: 20 });
        k.label(m.id === 'di' ? '24 V DC' : 'relay', { pos: [0, 1.38, 0.95], parent: g, h: 0.2, fs: 17 });
      } else if (m.id === 'ai') {
        for (let a = 0; a < 4; a++)
          leds.push(k.led(HEX.purple, [-0.3 + (a % 2) * 0.6, 3.05 - Math.floor(a / 2) * 0.3, 0.8], g, 0.045));
        k.label('AI0 … AI3', { pos: [0, 1.65, 0.95], parent: g, h: 0.24, fs: 20 });
        k.label('4–20 mA', { pos: [0, 1.38, 0.95], parent: g, h: 0.2, fs: 17 });
        leds.forEach(l => l.set(true));
      } else {
        for (let a = 0; a < 2; a++) {
          k.box(0.5, 0.36, 0.14, k.mat(0x12100f, { m: 0.2, r: 0.4 }), [0, 2.9 - a * 0.7, 0.8], g);
          k.led(HEX.green, [0.18, 3.1 - a * 0.7, 0.88], g, 0.03).set(true);
        }
        k.label('ETH 1\nETH 2', { pos: [0, 1.6, 0.95], parent: g, h: 0.45, fs: 18 });
        info.activity = k.led(HEX.cyan, [-0.4, 2.2, 0.82], g, 0.04);
      }
      g.traverse(n => {
        n.userData.module = m.id;
      });
      S.pickable(g, { id: m.id });
      mods[m.id] = info;
    });

    // backplane data bus
    let busFlow = null,
      busMesh = null;
    const buildBus = x0 => {
      const xs = RACK_MODULES.map((_, i) => mods[RACK_MODULES[i].id].x);
      const curve = k.route(
        [
          [xs[0], 0.4, 0.2],
          [xs[xs.length - 1], 0.4, 0.2]
        ],
        0.1
      );
      if (busMesh) {
        S.scene.remove(busMesh);
        busMesh.geometry.dispose();
      }
      busMesh = k.tube(curve, 0.05, k.mat(0x78f4a1, { m: 0.3, r: 0.3, e: 0x2abf5c, ei: 0.5 }));
      if (!busFlow) busFlow = k.flow(curve, { color: 0xddd2bf, size: 0.08, speed: 0.7, count: 26 });
      busFlow.curve = curve;
      void x0;
    };

    // field devices: pushbutton -> DI0, lamp <- DO0
    const btn = k.group([-3.6, 0, 4.6]);
    k.cyl(0.55, 0.62, 0.5, k.mat(0x56627a, { m: 0.5, r: 0.4 }), [0, 0.25, 0], btn, 36);
    const cap = k.cyl(
      0.36,
      0.38,
      0.2,
      k.mat(HEX.green, { m: 0.1, r: 0.35, e: 0x0d6b43, ei: 0.6, unique: true }),
      [0, 0.6, 0],
      btn,
      32
    );
    k.label('Pushbutton\n(click me)', { pos: [0, 1.5, 0], parent: btn, h: 0.55, fs: 20 });
    S.pickable(btn, { id: 'button' });
    const lamp = k.group([3.6, 0, 4.6]);
    k.cyl(0.55, 0.62, 0.5, k.mat(0x56627a, { m: 0.5, r: 0.4 }), [0, 0.25, 0], lamp, 36);
    const bulbMat = k.mat(0xffe9a6, { m: 0, r: 0.2, e: 0xffc94d, ei: 0, unique: true });
    k.sphere(0.46, bulbMat, [0, 0.95, 0], lamp);
    const bulbGlow = k.glow(0xffc94d, 3.4, [0, 0.95, 0], lamp);
    bulbGlow.visible = false;
    const bulbLight = new THREE.PointLight(0xffc94d, 0, 9, 2);
    bulbLight.position.set(0, 1.2, 0.3);
    lamp.add(bulbLight);
    k.label('Lamp', { pos: [0, 1.85, 0], parent: lamp, h: 0.4, fs: 22 });

    const cableMat = c => k.mat(c, { m: 0.2, r: 0.6 });
    let cabA = null,
      cabB = null,
      flowA = null,
      flowB = null;
    const buildCables = () => {
      const di = mods.di,
        dd = mods.do;
      const tz = 1.05 + ex.v * 0.6;
      const pa = [
        [-3.6, 0.55, 4.6],
        [-3.6, 0.22, 3.6],
        [di.x - 0.4, 0.22, 3.6],
        [di.x - 0.4, 0.82, tz + 0.35]
      ];
      const pb = [
        [dd.x - 0.4, 0.82, tz + 0.35],
        [dd.x - 0.4, 0.22, 3.2],
        [3.6, 0.22, 3.2],
        [3.6, 0.45, 4.6]
      ];
      const ca = k.route(pa, 0.5),
        cb = k.route(pb, 0.5);
      [cabA, cabB].forEach(m => {
        if (m) {
          S.scene.remove(m);
          m.geometry.dispose();
        }
      });
      cabA = k.tube(ca, 0.045, cableMat(HEX.amber));
      cabB = k.tube(cb, 0.045, cableMat(HEX.orange));
      if (!flowA) {
        flowA = k.flow(ca, { color: 0xffe08a, size: 0.07, speed: 0.6 });
        flowB = k.flow(cb, { color: 0xffb27a, size: 0.07, speed: 0.6 });
      }
      flowA.curve = ca;
      flowB.curve = cb;
      flowB.dir = -1;
    };

    // exploded-view position control
    const ex = k.smooth(0, 4);
    ctl.setExplode = v => (ex.to = Math.max(0, Math.min(1, v)));
    ctl.getExplode = () => ex.to;
    let lastEx = -1;
    const layout = () => {
      const sp = 1.62 + ex.v * 1.18;
      RACK_MODULES.forEach((m, i) => {
        const md = mods[m.id];
        md.x = (i - 2.5) * sp;
        md.g.position.x = md.x;
        md.g.position.z = ex.v * 0.0;
        md.tb.position.z = 0.78 + ex.v * 0.55;
        md.tb.position.y = 0.62 - ex.v * 0.1;
        md.body.position.y = 1.9 + ex.v * 0.0;
      });
      buildBus();
      buildCables();
    };
    layout();

    // behavior: button -> DI0 -> (scan) -> DO0 -> lamp
    let sinceScan = 0,
      scanFlash = 0,
      outOn = false,
      pendingIn = false;
    ctl.press = v => {
      ctl.pressed = v === undefined ? !ctl.pressed : !!v;
      emit('button', ctl.pressed);
    };
    const cpu = mods.cpu;
    S.onPick((obj, pt) => {
      void pt;
      const id = obj.userData.id;
      if (id === 'button') {
        ctl.press();
        return;
      }
      ctl.select(id);
    });
    S.onHover(() => {});
    ctl.select = id => {
      ctl.selected = id;
      Object.values(mods).forEach(m => {
        const on = m.id === id;
        m.body.material.emissive.setHex(on ? m.def.color : 0x000000);
        m.body.material.emissiveIntensity = on ? 0.22 : 0;
      });
      if (id && mods[id]) S.flyTo({ az: 0.2, el: 0.22, r: 8.2, target: [mods[id].x, 2.1, 0.5] }, 1000);
      emit('select', id);
    };
    ctl.parts = RACK_MODULES.map(m => m.id);
    ctl.overview = () => {
      ctl.select(null);
      S.resetView();
    };
    S.onFrame((dt, t) => {
      if (Math.abs(ex.v - lastEx) > 0.004) {
        layout();
        lastEx = ex.v;
      }
      sinceScan += dt;
      if (sinceScan > 0.35) {
        sinceScan = 0;
        scanFlash = 1;
        // the "scan": copy the physical input in, then the output out
        outOn = pendingIn;
        pendingIn = ctl.pressed;
      }
      scanFlash = Math.max(0, scanFlash - dt * 3);
      mods.di.leds[0].set(pendingIn);
      mods.do.leds[0].set(outOn);
      const lampLevel = outOn ? 1 : 0;
      bulbMat.emissiveIntensity = S.damp(bulbMat.emissiveIntensity, lampLevel * 2.4, 10, dt || 0.016);
      bulbGlow.visible = outOn;
      bulbLight.intensity = S.damp(bulbLight.intensity, lampLevel * 24, 10, dt || 0.016);
      cap.position.y = S.damp(cap.position.y, ctl.pressed ? 0.5 : 0.6, 18, dt || 0.016);
      flowA.level = ctl.pressed ? 1 : 0;
      flowB.level = outOn ? 1 : 0;
      busFlow.level = 0.35 + (scanFlash > 0 ? 0.65 : 0);
      cpu.leds[0].set(true);
      cpu.leds[1].set(false);
      if (cpu.screen)
        cpu.screen.userData.draw((g, w, h) => {
          g.fillStyle = '#201d1a';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#7dffcb';
          g.font = `700 ${h * 0.34}px Consolas, monospace`;
          g.fillText('RUN', 10, h * 0.42);
          g.fillStyle = '#e6c29e';
          g.font = `${h * 0.22}px Consolas, monospace`;
          g.fillText('scan ' + (Math.floor(t / 0.35) % 1000), 10, h * 0.8);
        });
      if (mods.com.activity) mods.com.activity.set(scanFlash > 0.4);
    });
    ctl.dispose = () => S.dispose();
    return ctl;
  }

  return { rack, RACK_MODULES, HEX };
})();
if (typeof window !== 'undefined') window.Scenes = Scenes;
