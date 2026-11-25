/* PLC Academy 3D scenes, part C: the conveyor-and-carton plant and the water-tank (analog) plant.
   Both are driven by the same PLC engine the ladder labs use, so what you see move is exactly what the
   ladder logic on screen decided. */
(() => {
  const { HEX } = Scenes;
  const THREE = () => window.THREE;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ================================================================== */
  /*  CONVEYOR + CARTON PACKER                                           */
  /* ================================================================== */
  const convSrc = pre => `// Start/stop seal-in for the whole line
[XIC(START) | XIC(RUN)] XIC(STOP) OTE(RUN)
// The belt runs while RUN is on, except while a full carton is swapped out
XIC(RUN) XIO(C1.DN) OTE(BELT)
// Count each box that falls through the photo-eye beam
XIC(EYE) ONS(S1) CTU(C1,${pre})
// Carton full: swap cartons for 2 s, then clear the count
XIC(C1.DN) TON(T1,2s)
XIC(C1.DN) OTE(SWAP)
XIC(T1.DN) RES(C1)`;

  async function conveyor(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D conveyor line: boxes ride a belt past a photo-eye and fall into a carton; a PLC counts them and swaps the full carton',
      cam: { az: 0.55, el: 0.33, r: 16, target: [0.6, 1.1, 0] },
      min: 6,
      max: 32,
      floorSize: 18
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    const IO = { inputs: ['START', 'STOP', 'EYE'], outputs: ['RUN', 'BELT', 'SWAP'] };
    const ctl = {
      S,
      io: IO,
      preset: 3,
      dev: { START: false, STOP: false },
      fault: null,
      spawn: true,
      handlers: [],
      scans: 0
    };
    const build = () => {
      ctl.source = convSrc(ctl.preset);
      ctl.prog = PLCEngine.parse(ctl.source);
      ctl.rt = new PLCEngine.Runtime(ctl.prog, IO);
    };
    build();
    ctl.onScan = fn => ctl.handlers.push(fn);

    /* ----- structure ----- */
    const steel = k.mat(0x59667d, { m: 0.7, r: 0.35 });
    k.rbox(10.2, 0.5, 2.3, 0.2, k.mat(0x2a3446, { m: 0.5, r: 0.4 }), [-1.4, 0.95, 0]);
    [-5.9, 3.0].forEach(x => [-0.9, 0.9].forEach(z => k.box(0.22, 0.75, 0.22, steel, [x, 0.38, z])));
    const beltTex = (() => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#20262f';
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#313a48';
      for (let i = 0; i < 2; i++) g.fillRect(i * 64, 0, 28, 64);
      g.fillStyle = '#3d495b';
      g.fillRect(0, 0, 128, 4);
      g.fillRect(0, 60, 128, 4);
      const t = new T.CanvasTexture(c);
      t.wrapS = T.RepeatWrapping;
      t.colorSpace = T.SRGBColorSpace;
      t.repeat.set(9.3 / 0.8, 1);
      t.anisotropy = 4;
      return t;
    })();
    const belt = new T.Mesh(
      new T.PlaneGeometry(9.3, 1.9),
      new T.MeshStandardMaterial({ map: beltTex, roughness: 0.8, metalness: 0.1 })
    );
    belt.rotation.x = -Math.PI / 2;
    belt.position.set(-1.55, 1.22, 0);
    belt.receiveShadow = true;
    S.scene.add(belt);
    const rollers = [-6.2, 3.1].map(x => {
      const r = k.cyl(0.28, 0.28, 2.0, k.mat(0x8c98ad, { m: 0.85, r: 0.3 }), [x, 0.95, 0], undefined, 24);
      r.rotation.x = Math.PI / 2;
      r.position.y = 0.95;
      return r;
    });
    void rollers;
    // motor on the belt
    const mot = k.group([-6.7, 0.95, 0]);
    k.cyl(0.5, 0.5, 1.1, k.mat(0x2b5f9e, { m: 0.55, r: 0.35 }), [0, 0, 0], mot, 32).rotation.z = Math.PI / 2;
    const mshaft = k.cyl(0.08, 0.08, 0.5, k.mat(0xcfd6e2, { m: 0.9, r: 0.2 }), [0.7, 0, 0], mot, 12);
    mshaft.rotation.z = Math.PI / 2;
    const mfan = k.box(0.05, 0.7, 0.16, k.mat(0xffc94d, { m: 0.3, r: 0.4 }), [0.98, 0, 0], mot);
    k.label('Belt motor', { pos: [0, 1.0, 0], parent: mot, h: 0.34, fs: 20 });

    /* ----- photo-eye ----- */
    const EYE_X = 3.6,
      EYE_Y = 1.05;
    [1.9, -1.9].forEach(z => {
      k.box(0.2, 1.4, 0.2, steel, [EYE_X, 0.7, z]);
      k.cyl(
        0.14,
        0.14,
        0.3,
        k.mat(0x3b5a7a, { m: 0.6, r: 0.3 }),
        [EYE_X, EYE_Y, z - Math.sign(z) * 0.2],
        undefined,
        16
      ).rotation.x = Math.PI / 2;
    });
    const beamMat = k.mat(0xff4a5a, { e: 0xff2a3a, ei: 2.2, unique: true, m: 0, r: 0.4 });
    const beam = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 3.4, 8), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(EYE_X, EYE_Y, 0);
    S.scene.add(beam);
    const eyeLed = k.led(HEX.green, [EYE_X, 1.45, -1.9], S.scene, 0.08);
    k.label('Photo-eye beam', { pos: [EYE_X, 2.2, 1.9], h: 0.34, fs: 20 });

    /* ----- operator pedestal ----- */
    const ped = k.group([-4.2, 0, 3.0]);
    k.rbox(1.6, 1.2, 0.8, 0.1, k.mat(0x3a475c, { m: 0.5, r: 0.45 }), [0, 0.6, 0], ped);
    const bStart = k.cyl(
      0.26,
      0.28,
      0.18,
      k.mat(HEX.green, { m: 0.1, r: 0.35, e: 0x0d6b43, ei: 0.6, unique: true }),
      [-0.4, 1.3, 0],
      ped,
      28
    );
    const bStop = k.cyl(
      0.26,
      0.28,
      0.18,
      k.mat(HEX.red, { m: 0.1, r: 0.35, e: 0x7a1020, ei: 0.5, unique: true }),
      [0.4, 1.3, 0],
      ped,
      28
    );
    k.label('START', { pos: [-0.4, 1.8, 0], parent: ped, h: 0.34, fs: 20 });
    k.label('STOP', { pos: [0.4, 1.8, 0], parent: ped, h: 0.34, fs: 20 });
    const hitS = k.cyl(0.45, 0.45, 0.6, k.mat(0, { a: 0.0001 }), [-0.4, 1.3, 0], ped, 12);
    const hitT = k.cyl(0.45, 0.45, 0.6, k.mat(0, { a: 0.0001 }), [0.4, 1.3, 0], ped, 12);
    S.pickable(hitS, { dev: 'START' });
    S.pickable(hitT, { dev: 'STOP' });
    S.onPick(o => {
      if (o.userData.dev) ctl.toggle(o.userData.dev);
    });

    /* ----- tower light + PLC cabinet + count screen ----- */
    const tower = k.group([-5.5, 0, 2.6]);
    k.cyl(0.07, 0.07, 1.7, steel, [0, 0.85, 0], tower, 12);
    const lampMats = [HEX.green, HEX.amber].map((c, i) => {
      const m = k.mat(new T.Color(c).multiplyScalar(0.3).getHex(), {
        m: 0,
        r: 0.3,
        e: c,
        ei: 0,
        unique: true
      });
      k.cyl(0.26, 0.26, 0.3, m, [0, 1.85 + i * 0.34, 0], tower, 24);
      return m;
    });
    k.label('Run (green)\nSwap (amber)', { pos: [0, 2.9, 0], parent: tower, h: 0.5, fs: 18 });
    const cab = k.group([-3.2, 0, -3.8]);
    k.rbox(3.0, 3.2, 1.2, 0.1, k.mat(0x39465c, { m: 0.5, r: 0.45 }), [0, 1.6, 0], cab);
    const cabScr = k.screen(2.5, 1.4, 512);
    cabScr.position.set(0, 1.9, 0.63);
    cab.add(cabScr);
    k.label('PLC', { pos: [0, 3.7, 0], parent: cab, h: 0.5, fs: 26 });

    /* ----- cartons ----- */
    const cartonMat = k.mat(0xc9a06a, { m: 0, r: 0.85 });
    const mkCarton = z => {
      const g = k.group([4.5, 0.55, z]);
      k.box(2.5, 0.1, 3.5, cartonMat, [0, 0, 0], g);
      k.box(2.5, 0.9, 0.08, cartonMat, [0, 0.45, 1.7], g);
      k.box(2.5, 0.9, 0.08, cartonMat, [0, 0.45, -1.7], g);
      k.box(0.08, 0.9, 3.5, cartonMat, [1.2, 0.45, 0], g);
      k.box(0.08, 0.9, 3.5, cartonMat, [-1.2, 0.45, 0], g);
      return { g, z, boxes: 0 };
    };
    k.rbox(3.4, 0.35, 15.5, 0.1, k.mat(0x2a3446, { m: 0.5, r: 0.4 }), [4.5, 0.18, 0]);
    let cartons = [mkCarton(0)];
    let active = cartons[0];
    let entering = null,
      swapping = false;

    /* ----- boxes ----- */
    const boxGeo = new T.BoxGeometry(0.8, 0.6, 0.8);
    const tapeGeo = new T.BoxGeometry(0.82, 0.62, 0.18);
    const boxMat = k.mat(0xd8b07a, { m: 0, r: 0.8 });
    const tapeMat = k.mat(0xf1dfb5, { m: 0, r: 0.6 });
    let boxes = [];
    const spawnBox = () => {
      const m = new T.Mesh(boxGeo, boxMat);
      m.castShadow = true;
      m.receiveShadow = true;
      const tape = new T.Mesh(tapeGeo, tapeMat);
      m.add(tape);
      m.position.set(-6.1, 1.8, 0);
      S.scene.add(m);
      boxes.push({ m, state: 'belt', vy: 0, x: -6.1, y: 1.52, slot: null });
    };
    let sinceSpawn = 99;

    /* ----- the sim loop ----- */
    const SCAN = 0.02;
    let acc = 0,
      uiT = 0,
      swapT = 0,
      beltSpeed = 0;
    const beltS = k.smooth(0, 5);
    const eyeBlocked = () =>
      boxes.some(b => b.state === 'fall' && Math.abs(b.x - EYE_X) < 0.5 && Math.abs(b.y - EYE_Y) < 0.42);
    const slotPos = i => ({ x: Math.floor(i / 3) % 2 ? 0.6 : -0.6, z: ((i % 3) - 1) * 1.05 });
    const doScan = () => {
      const eye = ctl.fault === 'stuck' ? true : ctl.fault === 'dead' ? false : eyeBlocked();
      ctl.rt.scan({ START: ctl.dev.START, STOP: !ctl.dev.STOP, EYE: eye }, SCAN * 1000);
      ctl.scans++;
    };
    const drawScreen = () =>
      cabScr.userData.draw((g, w, h) => {
        const m = ctl.rt.mem,
          o = ctl.rt.physOut;
        g.fillStyle = '#071423';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#9db4d0';
        g.font = `600 ${h * 0.14}px "Segoe UI", sans-serif`;
        g.textAlign = 'left';
        g.fillText('BOX COUNT  (C1)', 18, h * 0.2);
        g.fillStyle = '#7dffcb';
        g.font = `700 ${h * 0.46}px Consolas, monospace`;
        g.fillText(`${m['C1.ACC'] || 0} / ${ctl.preset}`, 18, h * 0.64);
        g.font = `700 ${h * 0.12}px Consolas, monospace`;
        g.fillStyle = o.RUN ? '#4df0c6' : '#8aa0bd';
        g.fillText(o.RUN ? 'RUN' : 'STOP', 14, h * 0.92);
        g.fillStyle = o.BELT ? '#4df0c6' : '#8aa0bd';
        g.fillText('BELT ' + (o.BELT ? 'ON' : 'off'), w * 0.3, h * 0.92);
        g.fillStyle = o.SWAP ? '#ffc94d' : '#8aa0bd';
        g.fillText('SWAP ' + (o.SWAP ? 'ON' : 'off'), w * 0.65, h * 0.92);
      });
    let mA = 0,
      rollA = 0;
    S.onFrame((dt, t) => {
      acc += dt;
      let n = 0;
      while (acc >= SCAN && n < 8) {
        acc -= SCAN;
        n++;
        doScan();
      }
      const out = ctl.rt.physOut;
      beltS.to = out.BELT ? 1 : 0;
      beltSpeed = 1.5 * beltS.v;
      // belt visuals
      beltTex.offset.x -= (beltSpeed * dt) / 0.8;
      rollA += (beltSpeed * dt) / 0.28;
      mA += beltSpeed * dt * 6;
      mfan.rotation.x = mA;
      // spawn feeder
      sinceSpawn += dt;
      if (out.BELT && ctl.spawn && sinceSpawn > 1.7 && !boxes.some(b => b.state === 'belt' && b.x < -4.7)) {
        spawnBox();
        sinceSpawn = 0;
      }
      // boxes
      for (let i = boxes.length - 1; i >= 0; i--) {
        const b = boxes[i];
        if (b.state === 'belt') {
          b.x += beltSpeed * dt;
          b.m.position.set(b.x, b.y, 0);
          if (b.x > 3.1) {
            b.state = 'fall';
            b.vy = 0;
          }
        } else if (b.state === 'fall') {
          const sp = slotPos(active.boxes);
          b.vy -= 16 * dt;
          b.y += b.vy * dt;
          b.x = lerp(b.x, active.g.position.x + sp.x, Math.min(1, dt * 5));
          const floorY = 0.55 + 0.05 + 0.3;
          b.m.position.set(b.x, b.y, lerp(b.m.position.z, active.z + sp.z, Math.min(1, dt * 6)));
          b.m.rotation.z = lerp(b.m.rotation.z, 0, Math.min(1, dt * 6));
          if (b.y <= floorY && b.vy < 0) {
            b.state = 'packed';
            const slot = active.boxes++;
            b.carton = active;
            const q = slotPos(slot);
            active.g.add(b.m);
            b.m.position.set(q.x, 0.05 + 0.3, q.z);
            b.m.rotation.set(0, 0, 0);
          }
        }
      }
      // carton swap: only once no box is still in the air
      const air = boxes.some(b => b.state === 'fall');
      if (out.SWAP && !air) {
        if (!swapping) {
          swapping = true;
          swapT = 0;
          entering = mkCarton(7);
          cartons.push(entering);
        }
        swapT += dt;
        cartons.forEach(c => {
          if (c !== entering || c.z > 0) c.z -= 3.2 * dt;
        });
        if (entering && entering.z < 0) entering.z = 0;
      } else if (!out.SWAP && swapping) {
        swapping = false;
        if (entering) {
          active.leaving = true;
          active = entering;
          entering = null;
        }
      }
      cartons.forEach(c => {
        const target = c === active && !swapping ? 0 : c.z;
        if (c === active && !swapping) c.z = S.damp(c.z, target, 8, dt || 0.016);
        c.g.position.z = c.z;
        if (c.leaving && c.z > -7.5) c.z -= 3.2 * dt;
      });
      for (let i = cartons.length - 1; i >= 0; i--) {
        const c = cartons[i];
        if (c !== active && c !== entering && c.z <= -7.4) {
          S.scene.remove(c.g);
          c.g.traverse(n => {
            if (n.isMesh && n.geometry !== boxGeo && n.geometry !== tapeGeo) n.geometry.dispose();
          });
          boxes = boxes.filter(b => b.carton !== c);
          cartons.splice(i, 1);
        }
      }
      // sensors, lamps, controls
      const blocked = eyeBlocked();
      const eyeOn = ctl.fault === 'stuck' ? true : ctl.fault === 'dead' ? false : blocked;
      beamMat.emissiveIntensity = eyeOn ? 0.2 : 2.2;
      beamMat.color.setHex(eyeOn ? 0x553344 : 0xff4a5a);
      eyeLed.set(true);
      eyeLed.lens.material.color.setHex(eyeOn ? 0xff3355 : 0x59ffa6);
      lampMats[0].emissiveIntensity = S.damp(lampMats[0].emissiveIntensity, out.RUN ? 3 : 0, 10, dt || 0.016);
      lampMats[1].emissiveIntensity = S.damp(
        lampMats[1].emissiveIntensity,
        out.SWAP ? 3 : 0,
        10,
        dt || 0.016
      );
      bStart.position.y = S.damp(bStart.position.y, ctl.dev.START ? 1.2 : 1.3, 18, dt || 0.016);
      bStop.position.y = S.damp(bStop.position.y, ctl.dev.STOP ? 1.2 : 1.3, 18, dt || 0.016);
      uiT += dt;
      if (uiT > 0.08) {
        uiT = 0;
        drawScreen();
        ctl.handlers.forEach(h => h(ctl));
      }
      void t;
    });

    /* ----- controls ----- */
    ctl.toggle = name => {
      ctl.dev[name] = !ctl.dev[name];
      ctl.handlers.forEach(h => h(ctl));
    };
    ctl.setSpawn = v => (ctl.spawn = !!v);
    ctl.setFault = f => (ctl.fault = f || null);
    ctl.clearScene = () => {
      boxes.forEach(b => S.scene.remove(b.m));
      boxes = [];
      cartons.forEach(c => S.scene.remove(c.g));
      cartons = [mkCarton(0)];
      active = cartons[0];
      entering = null;
      swapping = false;
    };
    ctl.setPreset = n => {
      ctl.preset = n;
      build();
      ctl.clearScene();
      ctl.handlers.forEach(h => h(ctl, true));
    };
    ctl.reset = () => {
      ctl.dev.START = ctl.dev.STOP = false;
      ctl.fault = null;
      build();
      ctl.clearScene();
      ctl.handlers.forEach(h => h(ctl, true));
    };
    ctl.focus = w => {
      const v = {
        overview: { az: 0.55, el: 0.33, r: 16, target: [0.6, 1.1, 0] },
        eye: { az: 0.9, el: 0.2, r: 7.5, target: [3.9, 1.1, 0] },
        carton: { az: 0.5, el: 0.5, r: 8.5, target: [4.5, 0.9, 0] },
        panel: { az: -0.2, el: 0.25, r: 9, target: [-4, 1.4, 1] }
      }[w];
      if (v) S.flyTo(v);
    };
    drawScreen();
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.conveyor = conveyor;
})();
