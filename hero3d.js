/* The 3D "see electricity move" scene on the home page: a three-phase motor cutaway whose six coils light in
   turn (the rotating magnetic field) with the three phase voltages flowing out as glowing waves.
   Loads three.js only when the visitor presses Start, so the home page stays light. */
const Hero3D = (() => {
  const mount = async host => {
    const S = await Gfx3D.stage(host, {
      label:
        '3D animation of a three-phase motor: six coils light in turn to make a rotating magnetic field, while three phase voltage waves, red, yellow and blue, flow past',
      cam: { az: 0.38, el: 0.2, r: 17, target: [1.5, 0.4, 0] },
      min: 7,
      max: 30,
      floor: false,
      autoRotate: false,
      shadows: true,
      exposure: 1.08,
      envIntensity: 0.68,
      bloom: 0.82,
      bloomThreshold: 0.95,
      ao: true,
      bgTop: '#25313b',
      bgMid: '#111923',
      bgBottom: '#05080c',
      fallbackText:
        "Three-phase power sends three AC waves, one third of a cycle apart, so a motor's magnetic field spins."
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    // A cool industrial rim and a warm copper key light give the metal real depth.
    const coolRim = new T.PointLight(0x6ba9ff, 34, 22, 2);
    coolRim.position.set(-7, 4, -4);
    S.scene.add(coolRim);
    const warmKey = new T.PointLight(0xffa45b, 26, 18, 2);
    warmKey.position.set(-2, 3, 7);
    S.scene.add(warmKey);
    const topStrip = new T.DirectionalLight(0xdceaff, 1.15);
    topStrip.position.set(1, 8, 3);
    S.scene.add(topStrip);
    S.scene.fog = new T.FogExp2(0x080d13, 0.009);
    const col = [0xff5c6c, 0xffd166, 0x54a8ff];
    // stator ring, coils, rotor
    const M = new T.Group();
    M.position.set(-4.4, 0, 0);
    S.scene.add(M);

    // Cinematic industrial motor shell: machined end rings, cooling ribs, mounting feet,
    // terminal enclosure and fasteners. The front is deliberately open so the lesson
    // remains an explorable cutaway rather than an opaque product render.
    const iron = new T.MeshStandardMaterial({ color: 0x343b42, metalness: 0.88, roughness: 0.28 });
    const edgeSteel = new T.MeshStandardMaterial({ color: 0x9aa4ad, metalness: 0.92, roughness: 0.22 });
    const darkSteel = new T.MeshStandardMaterial({ color: 0x171d23, metalness: 0.78, roughness: 0.38 });
    const copper = new T.MeshStandardMaterial({ color: 0xb96c36, metalness: 0.88, roughness: 0.25 });
    const rubber = new T.MeshStandardMaterial({ color: 0x171513, roughness: 0.86 });
    const housingRings = [-1.32, 1.32].map(z => {
      const ring = new T.Mesh(new T.TorusGeometry(2.55, 0.13, 12, 96), edgeSteel);
      ring.position.z = z;
      M.add(ring);
      return ring;
    });
    // Long cooling ribs follow the cylindrical housing, leaving the front quadrant open.
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI * 2) / 28;
      const rib = new T.Mesh(new T.BoxGeometry(0.16, 0.24, 2.45), iron);
      rib.position.set(Math.cos(a) * 2.48, Math.sin(a) * 2.48, 0);
      rib.rotation.z = a;
      M.add(rib);
    }
    // Flange bolts around the near end bell.
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const bolt = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.075, 12), edgeSteel);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(a) * 2.55, Math.sin(a) * 2.55, 1.42);
      M.add(bolt);
      const slot = new T.Mesh(new T.BoxGeometry(0.075, 0.012, 0.012), darkSteel);
      slot.position.set(bolt.position.x, bolt.position.y, 1.465);
      slot.rotation.z = a;
      M.add(slot);
    }
    // Two cast mounting feet and a dark vibration-isolating base.
    const isolationPad = new T.Mesh(new T.BoxGeometry(3.9, 0.12, 2.9), rubber);
    isolationPad.position.set(0, -2.79, 0);
    M.add(isolationPad);
    const base = new T.Mesh(new T.BoxGeometry(3.8, 0.22, 2.8), darkSteel);
    base.position.set(0, -2.63, 0);
    M.add(base);
    [-1.35, 1.35].forEach(x => {
      const foot = new T.Mesh(new T.BoxGeometry(0.72, 0.42, 2.05), iron);
      foot.position.set(x, -2.38, 0);
      M.add(foot);
      [-0.65, 0.65].forEach(z => {
        const washer = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.055, 16), edgeSteel);
        washer.position.set(x, -2.15, z);
        M.add(washer);
      });
    });
    // Terminal box with a removable-looking lid and four bright captive screws.
    const terminal = new T.Group();
    terminal.position.set(0.35, 2.65, -0.25);
    M.add(terminal);
    const tb = new T.Mesh(new T.BoxGeometry(1.45, 0.72, 1.0), iron);
    terminal.add(tb);
    const lid = new T.Mesh(new T.BoxGeometry(1.52, 0.12, 1.06), edgeSteel);
    lid.position.y = 0.42;
    terminal.add(lid);
    for (let x of [-0.58, 0.58]) for (let z of [-0.38, 0.38]) {
      const screw = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.035, 12), darkSteel);
      screw.position.set(x, 0.49, z);
      terminal.add(screw);
    }
    const nameplate = new T.Mesh(new T.BoxGeometry(0.9, 0.32, 0.035),
      new T.MeshStandardMaterial({ color: 0xb9c2c8, metalness: 0.72, roughness: 0.34 }));
    nameplate.position.set(0, -0.04, 0.52);
    terminal.add(nameplate);
    const nameLine = new T.Mesh(new T.BoxGeometry(0.55, 0.025, 0.012),
      new T.MeshBasicMaterial({ color: 0x222b32 }));
    nameLine.position.set(0, -0.04, 0.545);
    terminal.add(nameLine);

    const shape = new T.Shape();
    shape.absarc(0, 0, 2.3, 0, Math.PI * 2, false);
    const hole = new T.Path();
    hole.absarc(0, 0, 1.25, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = new T.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: false, curveSegments: 48 });
    geo.translate(0, 0, -1.2);
    const ringMat = new T.MeshStandardMaterial({
      color: 0x55504a,
      metalness: 0.6,
      roughness: 0.4,
      transparent: true,
      opacity: 0.35,
      depthWrite: false
    });
    const ring = new T.Mesh(geo, ringMat);
    ring.renderOrder = 3;
    M.add(ring);
    const windings = [];
    const map = [
      { a: 0, p: 0, s: 1 },
      { a: 60, p: 2, s: -1 },
      { a: 120, p: 1, s: 1 },
      { a: 180, p: 0, s: -1 },
      { a: 240, p: 2, s: 1 },
      { a: 300, p: 1, s: -1 }
    ].map(b => {
      const mat = new T.MeshStandardMaterial({
        color: col[b.p],
        emissive: col[b.p],
        emissiveIntensity: 0,
        metalness: 0.3,
        roughness: 0.4
      });
      const g = new T.Group();
      g.rotation.z = (b.a * Math.PI) / 180;
      M.add(g);
      const m = new T.Mesh(new T.BoxGeometry(0.6, 0.9, 2.3), mat);
      m.position.x = 1.75;
      g.add(m);
      // Copper end turns make each energized coil read as wound copper, not a flat block.
      for (let j = 0; j < 3; j++) {
        const windingMat = copper.clone();
        windingMat.emissive = new T.Color(0x7a2d08);
        windingMat.emissiveIntensity = 0.08;
        const turn = new T.Mesh(new T.TorusGeometry(0.27 + j * 0.055, 0.045, 8, 28), windingMat);
        turn.position.set(1.75, 0, 1.08 - j * 0.16);
        turn.rotation.x = Math.PI / 2;
        g.add(turn);
        windings.push({ mat: windingMat, phase: b.p });
      }
      return Object.assign(b, { mat });
    });
    const rotor = new T.Group();
    M.add(rotor);
    const core = new T.Mesh(
      new T.CylinderGeometry(0.95, 0.95, 2.6, 32),
      new T.MeshStandardMaterial({ color: 0x6c7a90, metalness: 0.85, roughness: 0.35 })
    );
    core.rotation.x = Math.PI / 2;
    rotor.add(core);
    // Precision shaft and front bearing, with a turned steel shoulder.
    const shaftMat = new T.MeshStandardMaterial({ color: 0xc5cbd0, metalness: 0.96, roughness: 0.18 });
    const rotorShaft = new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 1.05, 32), shaftMat);
    rotorShaft.rotation.x = Math.PI / 2;
    rotorShaft.position.z = 1.65;
    rotor.add(rotorShaft);
    const bearing = new T.Mesh(new T.TorusGeometry(0.42, 0.12, 12, 48), edgeSteel);
    bearing.position.z = 1.32;
    rotor.add(bearing);
    const barMat = new T.MeshStandardMaterial({ color: 0xd9a05b, metalness: 0.9, roughness: 0.3 });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const b = new T.Mesh(new T.BoxGeometry(0.14, 0.14, 2.65), barMat);
      b.position.set(Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0);
      rotor.add(b);
    }
    const mark = new T.Mesh(new T.BoxGeometry(0.3, 1.0, 0.1), new T.MeshBasicMaterial({ color: 0xffffff }));
    mark.position.set(0, 0.5, 1.33);
    rotor.add(mark);
    const arrow = new T.Group();
    M.add(arrow);
    const am = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const shaft = new T.Mesh(new T.BoxGeometry(1.0, 0.12, 0.12), am);
    shaft.position.set(0.5, 0, 1.4);
    const head = new T.Mesh(new T.ConeGeometry(0.24, 0.5, 16), am);
    head.rotation.z = -Math.PI / 2;
    head.position.set(1.15, 0, 1.4);
    arrow.add(shaft, head);
    M.traverse(o => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    k.label('Rotating magnetic field', { pos: [-4.4, 3.5, 0], h: 0.5, fs: 24 });

    // three phase waves
    const N = 140,
      X0 = -1.2,
      X1 = 9.5;
    const waves = col.map((c, p) => {
      const pos = new Float32Array(N * 3);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      const line = new T.Line(g, new T.LineBasicMaterial({ color: c, transparent: true, opacity: 0.9 }));
      S.scene.add(line);
      const beads = new T.InstancedMesh(
        new T.SphereGeometry(0.11, 12, 8),
        new T.MeshBasicMaterial({ color: c, toneMapped: false }),
        26
      );
      beads.frustumCulled = false;
      S.scene.add(beads);
      return { pos, g, beads, p, c };
    });
    const labelsY = [2.2, 0, -2.2];
    ['L1', 'L2', 'L3'].forEach((t, i) =>
      k.label(t, {
        pos: [X1 + 0.9, labelsY[i] * 0.0 + (i - 1) * -0.9, 0],
        h: 0.4,
        fs: 24,
        color: '#' + col[i].toString(16).padStart(6, '0')
      })
    );
    const dummy = new T.Object3D();
    // a gentle camera sway until the visitor touches the view
    let touched = false;
    ['pointerdown', 'keydown', 'wheel'].forEach(e => S.canvas.addEventListener(e, () => (touched = true)));
    let a = 0,
      r = 0;
    S.onFrame((dt, t) => {
      if (!touched && !S.reduced) S.setView({ az: 0.38 + Math.sin(t * 0.3) * 0.3 });
      const motionDt = S.reduced ? 0 : dt;
      a += motionDt * 2.4;
      r += motionDt * 2.4 * 0.92;
      map.forEach(b => {
        const s = Math.sin(a - b.p * ((2 * Math.PI) / 3)) * b.s;
        b.mat.emissiveIntensity = Math.max(0, s) * 2.8;
      });
      windings.forEach(w => {
        w.mat.emissiveIntensity = 0.08 + Math.max(0, Math.sin(a - w.phase * ((2 * Math.PI) / 3))) * 1.2;
      });
      arrow.rotation.z = a - Math.PI / 2;
      rotor.rotation.z = r;
      waves.forEach(w => {
        for (let i = 0; i < N; i++) {
          const x = X0 + (i / (N - 1)) * (X1 - X0);
          const y = 1.7 * Math.sin(1.35 * x - a - w.p * ((2 * Math.PI) / 3));
          w.pos[i * 3] = x;
          w.pos[i * 3 + 1] = y;
          w.pos[i * 3 + 2] = (w.p - 1) * 0.55;
        }
        w.g.attributes.position.needsUpdate = true;
        for (let i = 0; i < 26; i++) {
          const beadTime = S.reduced ? 0 : t;
          const x = X0 + ((i / 26 + ((beadTime * 0.05) % 1)) % 1) * (X1 - X0);
          dummy.position.set(x, 1.7 * Math.sin(1.35 * x - a - w.p * ((2 * Math.PI) / 3)), (w.p - 1) * 0.55);
          dummy.updateMatrix();
          w.beads.setMatrixAt(i, dummy.matrix);
        }
        w.beads.instanceMatrix.needsUpdate = true;
      });
    });
    return S;
  };
  /** Show a play button; the 3D scene (and three.js) loads only when the visitor asks for it. */
  const lazy = host => {
    host.classList.add('hero3d-poster');
    const box = document.createElement('div');
    box.className = 'hero3d-play';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'primary big';
    b.textContent = 'Start the 3D animation';
    const p = document.createElement('p');
    p.textContent = 'A motor cutaway with its rotating magnetic field. Drag to look around.';
    box.append(b, p);
    host.append(box);
    b.addEventListener('click', () => {
      host.classList.remove('hero3d-poster');
      host.innerHTML = '';
      mount(host);
    });
  };
  return { mount, lazy };
})();
if (typeof document !== 'undefined' && document.getElementById('hero3d'))
  Hero3D.lazy(document.getElementById('hero3d'));
