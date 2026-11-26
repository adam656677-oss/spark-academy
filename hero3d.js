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
      shadows: false,
      fallbackText:
        "Three-phase power sends three AC waves, one third of a cycle apart, so a motor's magnetic field spins."
    });
    if (!S) return null;
    const T = S.THREE,
      k = S.k;
    const col = [0xff5c6c, 0xffd166, 0xffac5a];
    // stator ring, coils, rotor
    const M = new T.Group();
    M.position.set(-4.4, 0, 0);
    S.scene.add(M);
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
      a += dt * 2.4;
      r += dt * 2.4 * 0.92;
      map.forEach(b => {
        const s = Math.sin(a - b.p * ((2 * Math.PI) / 3)) * b.s;
        b.mat.emissiveIntensity = Math.max(0, s) * 2.8;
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
          const x = X0 + ((i / 26 + ((t * 0.05) % 1)) % 1) * (X1 - X0);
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
