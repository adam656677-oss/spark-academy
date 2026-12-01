/* Spark Academy 3D PLC rack (PLC Academy's hardware scene).
   Built on the shared 3D toolkit (gfx3d.js). What makes it read as real equipment:
   - an industrial-room reflection map, calm exposure, and glow only on lamps and LEDs
   - printed detail on every part: module legends, terminal numbers, wire-number sleeves, circuit boards
   - galvanized backplate, brushed DIN rail, slotted wiring duct, ferrules and screw terminals
   Motion that teaches: modules hook and snap onto the rail, terminal blocks plug in, wires draw in; a scan
   cycle that can run in slow motion (read inputs -> solve logic -> write outputs, with a pulse along the
   bus); a relay that clicks; "see inside" (x-ray) and "pull apart". Everything is generated in code, so it
   works offline and from file://.

   PLCRack3D.build(host, opts) -> Promise of a controller, or null without WebGL. The controller keeps the
   interface the labs already used for the old rack: select(id), onSelect(fn) with events
   ('select', id) / ('button', pressed) / ('scan', state), press(v), setExplode(0..1), getExplode(), parts,
   overview(), dispose(); plus setXray(v), setScanSpeed('teach' | 'real'), pulse(), replay(). */
const PLCRack3D = (() => {
  async function build(host, o = {}) {
    // Canvas text needs the bundled fonts loaded first, or the printed legends fall back to system fonts.
    await Promise.all(
      [
        '600 40px "Barlow Condensed"',
        '800 40px "Barlow Condensed"',
        '500 20px "JetBrains Mono"',
        '600 20px Barlow'
      ].map(f => document.fonts.load(f).catch(() => null))
    );

    const S = await Gfx3D.stage(host, {
      label:
        'A modular PLC on a DIN rail: power supply, CPU, digital input, relay output, analog input and Ethernet modules, wired to a START pushbutton and a RUN pilot light',
      cam: o.cam || { az: 0.26, el: 0.14, r: rackDistance(host), target: [0.9, 3.9, 1.4] },
      min: 4,
      max: 34,
      autoRotate: false,
      controls: o.controls,
      floor: false,
      exposure: 0.92,
      envIntensity: 0.85,
      bloom: 0.5,
      bloomThreshold: 1.9,
      aoRadius: 0.45,
      bgTop: '#2a2826',
      bgMid: '#191816',
      bgBottom: '#0b0a09'
    });
    if (!S) return null;
    const THREE = S.THREE,
      k = S.k,
      scene = S.scene;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
    const easeOutBack = t => {
      const c = 1.4;
      return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
    };
    const clamp01 = t => Math.max(0, Math.min(1, t));
    const rng = seed => () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const maxAniso = S.renderer.capabilities.getMaxAnisotropy();

    /** A texture painted on a canvas. color:false for data maps (roughness, alpha). */
    const ctex = (w, h, draw, o = {}) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      if (o.color !== false) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      if (o.repeat) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(...o.repeat);
      }
      return t;
    };
    const put = (mesh, parent, pos, shadow = true) => {
      if (pos) mesh.position.set(...pos);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const rboxG = (w, h, d, r) => new THREE.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2));

    /* ------------------------------------------------------------ light and reflections */
    {
      // A dark industrial room with long ceiling fixtures and a soft front window: gives metal long,
      // believable highlights instead of the generic studio room.
      const env = new THREE.Scene();
      env.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(44, 18, 44),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.048, 0.045), side: THREE.BackSide })
        )
      );
      const panel = (w, h, c, pos, rot) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
        );
        m.position.set(...pos);
        m.rotation.set(...rot);
        env.add(m);
      };
      for (const x of [-9, 0, 9])
        panel(1.1, 30, new THREE.Color(7, 6.8, 6.3), [x, 8.6, 0], [Math.PI / 2, 0, 0]);
      panel(16, 7, new THREE.Color(1.7, 1.65, 1.6), [0, 5, 21.5], [0, Math.PI, 0]);
      panel(7, 10, new THREE.Color(1.0, 0.8, 0.6), [-21.5, 4, 2], [0, Math.PI / 2, 0]);
      const pm = new THREE.PMREMGenerator(S.renderer);
      const old = scene.environment;
      scene.environment = pm.fromScene(env, 0.02).texture;
      if (old) old.dispose();
      pm.dispose();
      env.traverse(n => n.geometry && n.geometry.dispose());

      scene.traverse(n => {
        if (n.isHemisphereLight) n.intensity = 0.2;
        if (n.isDirectionalLight && n !== S.key) {
          n.intensity = 0.45;
          n.color.set(0xffe6cc);
        }
      });
      // Key light high and in front, so every part drops a soft contact shadow onto the backplate.
      S.key.intensity = 2.0;
      S.key.position.set(3.5, 12, 11);
      S.key.target.position.set(0.5, 4, 0);
      scene.add(S.key.target);
      const sc = S.key.shadow.camera;
      Object.assign(sc, { left: -10, right: 10, top: 10, bottom: -10, near: 2, far: 34 });
      sc.updateProjectionMatrix();
      S.key.shadow.bias = -0.00025;
      S.key.shadow.normalBias = 0.02;
    }

    /* ------------------------------------------------------------ surfaces */
    const noiseMap = (seed, lo, hi, repeat) =>
      ctex(
        256,
        256,
        (g, w, h) => {
          const r = rng(seed),
            id = g.createImageData(w, h);
          for (let i = 0; i < id.data.length; i += 4) {
            const v = lo + r() * (hi - lo);
            id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
            id.data[i + 3] = 255;
          }
          g.putImageData(id, 0, 0);
        },
        { color: false, repeat }
      );
    // Hot-dip galvanized steel: big crystalline "spangles" in slightly different greys.
    const spangle = (seed, data) =>
      ctex(
        1024,
        1024,
        (g, w, h) => {
          const r = rng(seed);
          g.fillStyle = data ? '#8c8c8c' : '#b5b8b5';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 360; i++) {
            const cx = r() * w,
              cy = r() * h,
              rad = 22 + r() * 95,
              n = 6 + ((r() * 4) | 0),
              l = data ? 120 + r() * 60 : 172 + r() * 26;
            g.fillStyle = `rgba(${l | 0},${l | 0},${(l + (data ? 0 : 2)) | 0},0.4)`;
            g.beginPath();
            for (let j = 0; j < n; j++) {
              const a = (j / n) * Math.PI * 2 + r() * 0.5,
                rr = rad * (0.6 + r() * 0.5);
              g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
            }
            g.closePath();
            g.fill();
          }
          const id = g.getImageData(0, 0, w, h);
          for (let i = 0; i < id.data.length; i += 4) {
            const d = (r() - 0.5) * 14;
            id.data[i] += d;
            id.data[i + 1] += d;
            id.data[i + 2] += d;
          }
          g.putImageData(id, 0, 0);
        },
        { color: !data }
      );
    // Brushed zinc: fine streaks along the rail.
    const brushed = (seed, data) =>
      ctex(
        1024,
        64,
        (g, w, h) => {
          const r = rng(seed);
          g.fillStyle = data ? '#707070' : '#c8cbc8';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 700; i++) {
            const y = r() * h,
              l = data ? 70 + r() * 80 : 175 + r() * 60;
            g.strokeStyle = `rgba(${l | 0},${l | 0},${l | 0},0.35)`;
            g.lineWidth = 0.6 + r();
            g.beginPath();
            g.moveTo(r() * w - 200, y);
            g.lineTo(r() * w + 200, y);
            g.stroke();
          }
        },
        { color: !data, repeat: [3, 1] }
      );

    const housingRough = noiseMap(7, 140, 175, [4, 4]);
    const M = {
      backplate: new THREE.MeshPhysicalMaterial({
        map: spangle(11),
        roughnessMap: spangle(11, true),
        metalness: 0.7,
        roughness: 0.68
      }),
      housing: new THREE.MeshPhysicalMaterial({
        color: 0x2e2d2b,
        roughness: 1,
        roughnessMap: housingRough,
        metalness: 0,
        clearcoat: 0.12,
        clearcoatRoughness: 0.5
      }),
      termBody: new THREE.MeshStandardMaterial({
        color: 0x45433f,
        roughness: 0.55,
        roughnessMap: housingRough
      }),
      screw: new THREE.MeshStandardMaterial({ color: 0xdcd6c8, metalness: 1, roughness: 0.26 }),
      hole: new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.9 }),
      duct: new THREE.MeshStandardMaterial({ color: 0x8f908b, roughness: 0.7 }),
      enclosure: new THREE.MeshPhysicalMaterial({
        color: 0xcfccc4,
        roughness: 0.42,
        clearcoat: 0.45,
        clearcoatRoughness: 0.35
      }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xe8e8e6, metalness: 1, roughness: 0.14 }),
      copper: new THREE.MeshStandardMaterial({ color: 0xc27a43, metalness: 1, roughness: 0.32 }),
      alu: new THREE.MeshStandardMaterial({ color: 0xb9bbb8, metalness: 1, roughness: 0.35 }),
      chip: new THREE.MeshStandardMaterial({ color: 0x161514, roughness: 0.5 }),
      cap: new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.4 }),
      relay: new THREE.MeshPhysicalMaterial({
        color: 0xe8dfc8,
        roughness: 0.55,
        transparent: true,
        opacity: 0.78
      }),
      cover: new THREE.MeshPhysicalMaterial({
        color: 0x1a1918,
        roughness: 0.12,
        metalness: 0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      }),
      port: new THREE.MeshStandardMaterial({ color: 0x0e0d0c, roughness: 0.6 }),
      portMetal: new THREE.MeshStandardMaterial({ color: 0xbfc2c0, metalness: 1, roughness: 0.3 })
    };
    const railMap = brushed(5),
      railRough = brushed(5, true);
    const slotAlpha = ctex(
      256,
      64,
      (g, w, h) => {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#000';
        const sw = w * 0.58,
          sh = h * 0.24;
        g.beginPath();
        g.roundRect((w - sw) / 2, (h - sh) / 2, sw, sh, sh / 2);
        g.fill();
      },
      { color: false, repeat: [11.2, 1] }
    );
    M.railCrown = new THREE.MeshStandardMaterial({
      map: railMap,
      roughnessMap: railRough,
      metalness: 1,
      roughness: 0.62,
      alphaMap: slotAlpha,
      alphaTest: 0.5,
      side: THREE.DoubleSide
    });
    M.rail = new THREE.MeshStandardMaterial({
      map: railMap,
      roughnessMap: railRough,
      metalness: 1,
      roughness: 0.62
    });
    const pcbMap = ctex(512, 512, (g, w, h) => {
      const r = rng(23);
      g.fillStyle = '#1c4a2e';
      g.fillRect(0, 0, w, h);
      g.lineCap = 'round';
      for (let i = 0; i < 160; i++) {
        let x = r() * w,
          y = r() * h;
        g.strokeStyle = `rgba(205,168,82,${0.35 + r() * 0.35})`;
        g.lineWidth = 1.5 + r() * 2.5;
        g.beginPath();
        g.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          if (r() < 0.5) x += (r() - 0.5) * 220;
          else y += (r() - 0.5) * 220;
          g.lineTo(x, y);
        }
        g.stroke();
        g.fillStyle = '#d9b45e';
        g.beginPath();
        g.arc(x, y, 3.5, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(240,240,230,.85)';
      g.font = '600 22px "JetBrains Mono"';
      g.fillText('SPK-MB REV C', 24, h - 26);
    });
    M.pcb = new THREE.MeshStandardMaterial({ map: pcbMap, roughness: 0.45, metalness: 0.1 });

    /* ------------------------------------------------------------ backplate, rail, wiring duct */
    const world = new THREE.Group();
    scene.add(world);
    put(new THREE.Mesh(boxG(18.0, 9.8, 0.08), M.backplate), world, [0.6, 4.1, -0.04]);

    const RAIL_Y = 4.0,
      RAIL_LEN = 11.2;
    {
      const rail = new THREE.Group();
      rail.position.set(0, RAIL_Y, 0);
      world.add(rail);
      const crown = put(new THREE.Mesh(boxG(RAIL_LEN, 1.08, 0.035), M.railCrown), rail, [0, 0, 0.28]);
      crown.material.alphaMap.repeat.set(RAIL_LEN, 1);
      for (const s of [-1, 1]) {
        put(new THREE.Mesh(boxG(RAIL_LEN, 0.035, 0.28), M.rail), rail, [0, s * 0.54, 0.14]);
        put(new THREE.Mesh(boxG(RAIL_LEN, 0.2, 0.035), M.rail), rail, [0, s * 0.62, 0.02]);
      }
      // the rail's fixing screws
      for (const x of [-5, -1.5, 2, 5]) {
        const sc = put(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20), M.screw), rail, [
          x,
          0,
          0.32
        ]);
        sc.rotation.x = Math.PI / 2;
      }
    }

    // Slotted PVC wiring duct with snap-on cover. fingersUp: the slotted wall is the top one.
    const DUCT_LEN = 17.2,
      DUCT_X = 0.6,
      DUCT_D = 2.6;
    const duct = (y0, fingersUp) => {
      const g = new THREE.Group();
      world.add(g);
      put(new THREE.Mesh(boxG(DUCT_LEN, 1.2, 0.05), M.duct), g, [DUCT_X, y0 + 0.6, 0.05]);
      put(new THREE.Mesh(boxG(DUCT_LEN, 0.05, DUCT_D), M.duct), g, [
        DUCT_X,
        fingersUp ? y0 + 0.025 : y0 + 1.175,
        DUCT_D / 2
      ]);
      const n = Math.floor(DUCT_LEN / 0.34);
      const fingers = new THREE.InstancedMesh(boxG(0.2, 0.05, DUCT_D), M.duct, n);
      const d = new THREE.Object3D();
      for (let i = 0; i < n; i++) {
        d.position.set(
          DUCT_X - DUCT_LEN / 2 + 0.17 + i * 0.34,
          fingersUp ? y0 + 1.175 : y0 + 0.025,
          DUCT_D / 2
        );
        d.updateMatrix();
        fingers.setMatrixAt(i, d.matrix);
      }
      fingers.castShadow = fingers.receiveShadow = true;
      g.add(fingers);
      put(new THREE.Mesh(rboxG(DUCT_LEN + 0.04, 1.3, 0.07, 0.03), M.duct), g, [
        DUCT_X,
        y0 + 0.6,
        DUCT_D + 0.04
      ]);
      return g;
    };
    duct(0, true);
    duct(7.0, false);

    /* ------------------------------------------------------------ modules */
    const G = 0x46f08a,
      AMB = 0xffb21f,
      RED = 0xff4b3a;
    const MODS = [
      {
        id: 'psu',
        short: 'PSU',
        name: 'Power supply',
        w: 1.8,
        code: 'PS 24V 2.5A',
        part: 'SPK-PS24-25',
        stripe: '#ff5a4a',
        leds: [['DC OK', G]],
        terms: ['L', 'N', 'PE', '+24', '0V'],
        info: 'Turns the 120 V AC supply into the 24 V DC that powers the CPU, the input circuits and the relay coils. The green DC OK lamp means the output is healthy.'
      },
      {
        id: 'cpu',
        short: 'CPU',
        name: 'CPU',
        w: 2.4,
        code: 'CPU C14',
        part: 'SPK-C14-DC',
        stripe: '#ff6b1a',
        leds: [
          ['RUN', G],
          ['STOP', AMB],
          ['ERROR', RED],
          ['MAINT', AMB]
        ],
        terms: ['+24', '0V', 'PE'],
        info: 'Runs the program in an endless loop called the scan: read every input into memory, solve the logic, then write the outputs. RUN is lit while the program executes.'
      },
      {
        id: 'di',
        short: 'DI',
        name: 'Digital input',
        w: 1.4,
        code: 'DI 8×24VDC',
        part: 'SPK-DI8-24',
        stripe: '#46f08a',
        chan: 8,
        terms: ['0', '1', '2', '3', '4', '5', '6', '7', 'M'],
        info: 'Eight on/off inputs. Each LED lights the instant 24 V reaches its terminal, which is before the CPU reads it. Press START and watch the CPU catch up on the next scan.'
      },
      {
        id: 'do',
        short: 'DQ',
        name: 'Relay output',
        w: 1.4,
        code: 'DQ 8×RELAY',
        part: 'SPK-RO8',
        stripe: '#ffcc00',
        chan: 8,
        terms: ['1L', '0', '1', '2', '3', '4', '5', '6', '7'],
        info: 'Eight relay outputs. The CPU energizes a small relay coil; the relay contact then switches the field device, here the RUN pilot light. Use “See inside” to watch the relay click.'
      },
      {
        id: 'ai',
        short: 'AI',
        name: 'Analog input',
        w: 1.4,
        code: 'AI 4×4-20mA',
        part: 'SPK-AI4-I',
        stripe: '#f4efe7',
        leds: [
          ['CH0', G],
          ['CH1', G],
          ['CH2', G],
          ['CH3', G]
        ],
        terms: ['0+', '0-', '1+', '1-', '2+', '2-', '3+', '3-'],
        info: 'Four analog channels that measure a 4–20 mA signal from a sensor such as a pressure or level transmitter, and turn it into a number the program can use.'
      },
      {
        id: 'com',
        short: 'COM',
        name: 'Ethernet module',
        w: 1.4,
        code: 'CM ETH 2P',
        part: 'SPK-EN2',
        stripe: '#a39d95',
        leds: [
          ['LINK1', G],
          ['ACT1', AMB],
          ['LINK2', G],
          ['ACT2', AMB]
        ],
        ports: 2,
        info: 'Two Ethernet ports that link the PLC to an HMI touchscreen, a laptop for programming, or other PLCs on the plant network.'
      }
    ];
    const GAP = 0.05;
    {
      const total = MODS.reduce((a, m) => a + m.w, 0) + GAP * (MODS.length - 1);
      let x = -total / 2 - 0.4;
      MODS.forEach(m => {
        m.x0 = x + m.w / 2;
        x += m.w + GAP;
      });
    }
    const BODY_H = 4.0,
      FRONT_Z = 3.3,
      PRINT_TOP = 5.93,
      PRINT_H = 2.46,
      PX = 220; // canvas pixels per unit for printed legends
    const ledLayout = m => {
      // positions (relative to the module centre line) of each status LED and its legend
      const L = [];
      const left = -m.w / 2 + 0.28;
      if (m.chan) {
        for (let c = 0; c < m.chan; c++)
          L.push({ x: left + (c < 4 ? 0 : 0.5), y: 4.92 - (c % 4) * 0.25, text: String(c), color: G, ch: c });
      } else m.leds.forEach(([text, color], i) => L.push({ x: left, y: 4.92 - i * 0.25, text, color }));
      return L;
    };

    const printFront = m => {
      const pw = m.w - 0.16;
      const t = ctex(Math.round(pw * PX), Math.round(PRINT_H * PX), (g, w, h) => {
        const X = x => (x + pw / 2) * PX,
          Y = y => (PRINT_TOP - y) * PX;
        g.fillStyle = '#2b2a28';
        g.fillRect(0, 0, w, h);
        g.fillStyle = m.stripe;
        g.fillRect(0, 0, w, 10);
        g.fillStyle = '#8f8a82';
        g.font = '800 24px "Barlow Condensed"';
        g.fillText('SPARK', 16, 44);
        g.fillStyle = '#ece8e0';
        g.font = `600 ${m.w > 1.6 ? 46 : 40}px "Barlow Condensed"`;
        g.fillText(m.code, 16, 92);
        g.fillStyle = '#8f8a82';
        g.font = '500 17px "JetBrains Mono"';
        g.fillText(m.part, 16, 118);
        // LED legends and the small windows the LEDs sit in
        g.font = '600 20px "Barlow Condensed"';
        ledLayout(m).forEach(l => {
          g.fillStyle = '#121110';
          g.beginPath();
          g.roundRect(X(l.x) - 18, Y(l.y) - 12, 36, 24, 5);
          g.fill();
          g.fillStyle = '#c9c4bb';
          g.fillText(l.text, X(l.x) + 26, Y(l.y) + 7);
        });
        // a data-matrix label, like the serial-number code on real modules
        const r = rng(m.part.length * 31 + m.w * 100);
        const qs = 6,
          qx = w - 16 - 12 * qs,
          qy = h - 16 - 12 * qs;
        g.fillStyle = '#e9e5dc';
        g.fillRect(qx - 6, qy - 6, 12 * qs + 12, 12 * qs + 12);
        g.fillStyle = '#161514';
        for (let i = 0; i < 12; i++)
          for (let j = 0; j < 12; j++)
            if (i === 0 || j === 11 || (i === 11 && j % 2 === 0) || (j === 0 && i % 2) || r() < 0.45)
              g.fillRect(qx + i * qs, qy + j * qs, qs, qs);
        g.fillStyle = '#6e6861';
        g.font = '500 14px "JetBrains Mono"';
        g.fillText('24 V DC', 16, h - 22);
      });
      return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.7, clearcoat: 0.1, transparent: false });
    };
    const ventMat = new THREE.MeshStandardMaterial({
      color: 0x0b0a09,
      roughness: 0.9,
      transparent: true,
      alphaMap: ctex(
        128,
        256,
        (g, w, h) => {
          g.fillStyle = '#000';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#fff';
          for (let y = 18; y < h - 18; y += 22) {
            g.beginPath();
            g.roundRect(18, y, w - 36, 9, 4);
            g.fill();
          }
        },
        { color: false }
      )
    });

    const markerTex = new Map();
    const markerMat = text => {
      if (!markerTex.has(text))
        markerTex.set(
          text,
          new THREE.MeshStandardMaterial({
            roughness: 0.6,
            map: ctex(128, 32, (g, w, h) => {
              g.fillStyle = '#f1eee6';
              g.fillRect(0, 0, w, h);
              g.fillStyle = '#151413';
              g.font = '700 19px "JetBrains Mono"';
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.fillText(text, w / 4, h / 2 + 1);
              g.fillText(text, (w * 3) / 4, h / 2 + 1);
            })
          })
        );
      return markerTex.get(text);
    };

    const housingMats = [M.housing, ventMat]; // faded together by "See inside"
    const ledObjs = {};
    const MOD = {};

    MODS.forEach((m, i) => {
      // root -> pivot (the rail's top hook) -> body, so a module can tilt onto the rail like a real one
      const root = new THREE.Group();
      root.position.x = m.x0;
      world.add(root);
      const pivot = new THREE.Group();
      pivot.position.set(0, RAIL_Y + 0.7, 0.3);
      root.add(pivot);
      const body = new THREE.Group();
      body.position.set(0, -(RAIL_Y + 0.7), -0.3);
      pivot.add(body);

      const shell = put(new THREE.Mesh(rboxG(m.w - 0.03, BODY_H, 3.0, 0.08), M.housing), body, [
        0,
        RAIL_Y,
        1.8
      ]);
      const printMat = printFront(m);
      housingMats.push(printMat);
      put(
        new THREE.Mesh(new THREE.PlaneGeometry(m.w - 0.16, PRINT_H), printMat),
        body,
        [0, PRINT_TOP - PRINT_H / 2, FRONT_Z + 0.002],
        false
      );
      const vents = put(
        new THREE.Mesh(new THREE.PlaneGeometry(m.w - 0.24, 2.5), ventMat),
        body,
        [0, RAIL_Y + BODY_H / 2 + 0.002, 1.8],
        false
      );
      vents.rotation.x = -Math.PI / 2;
      // recess the terminal block plugs into
      put(new THREE.Mesh(boxG(m.w - 0.14, 1.18, 0.02), M.hole), body, [0, 2.86, FRONT_Z + 0.005], false);

      // status LEDs
      ledObjs[m.id] = ledLayout(m).map(l => {
        const on = new THREE.MeshStandardMaterial({
          color: l.color,
          emissive: l.color,
          emissiveIntensity: 4.2,
          roughness: 0.3,
          toneMapped: false
        });
        const off = new THREE.MeshStandardMaterial({
          color: new THREE.Color(l.color).multiplyScalar(0.12),
          roughness: 0.25
        });
        const lens = put(
          new THREE.Mesh(rboxG(0.13, 0.08, 0.03, 0.012), off),
          body,
          [l.x, l.y, FRONT_Z + 0.012],
          false
        );
        return {
          lens,
          on: false,
          set(v) {
            v = !!v;
            if (v === this.on) return;
            this.on = v;
            lens.material = v ? on : off;
            S.requestRender();
          }
        };
      });

      const mod = (MOD[m.id] = {
        m,
        i,
        root,
        pivot,
        body,
        shell,
        tb: null,
        cover: null,
        terms: [],
        label: null,
        internals: new THREE.Group()
      });
      body.add(mod.internals);
      mod.internals.visible = false;

      // CPU: mode switch, memory-card slot, programming port
      if (m.id === 'cpu') {
        put(new THREE.Mesh(rboxG(0.5, 0.3, 0.04, 0.03), M.hole), body, [0.62, 4.6, FRONT_Z + 0.01], false);
        const lever = put(new THREE.Mesh(rboxG(0.12, 0.22, 0.12, 0.03), M.chrome), body, [
          0.48,
          4.6,
          FRONT_Z + 0.06
        ]);
        lever.rotation.z = -0.3;
        put(new THREE.Mesh(boxG(0.7, 0.05, 0.02), M.hole), body, [0.5, 4.15, FRONT_Z + 0.01], false);
        addPort(body, 0.55, 3.75);
      }
      if (m.ports) {
        addPort(body, 0, 3.05);
        addPort(body, 0, 2.5);
      }

      // removable screw-terminal block with a hinged smoked cover
      if (m.terms) {
        const tb = new THREE.Group();
        tb.position.set(0, 2.86, FRONT_Z);
        body.add(tb);
        const bw = m.w - 0.2,
          n = m.terms.length,
          pitch = (bw - 0.12) / n;
        put(new THREE.Mesh(rboxG(bw, 1.0, 0.45, 0.04), M.termBody), tb, [0, 0, 0.225]);
        const tp = ctex(Math.round(bw * PX), Math.round(1.0 * PX), (g, w, h) => {
          g.fillStyle = '#45433f';
          g.fillRect(0, 0, w, h);
          g.textAlign = 'center';
          m.terms.forEach((t, j) => {
            const cx = (0.06 + pitch * (j + 0.5)) * PX;
            g.fillStyle = '#1b1a18';
            g.beginPath();
            g.roundRect(cx - pitch * PX * 0.42, h * 0.38, pitch * PX * 0.84, h * 0.36, 6);
            g.fill();
            g.fillStyle = '#ece8e0';
            g.font = `700 ${t.length > 2 ? 17 : 22}px "Barlow Condensed"`;
            g.fillText(t, cx, h * 0.27);
          });
        });
        put(
          new THREE.Mesh(
            new THREE.PlaneGeometry(bw - 0.08, 0.96),
            new THREE.MeshStandardMaterial({ map: tp, roughness: 0.6 })
          ),
          tb,
          [0, 0, 0.452],
          false
        );
        const r = rng(m.x0 * 1000 + 7);
        m.terms.forEach((t, j) => {
          const x = -bw / 2 + 0.06 + pitch * (j + 0.5);
          const head = put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), M.screw), tb, [
            x,
            -0.06,
            0.47
          ]);
          head.rotation.x = Math.PI / 2;
          const slot = put(new THREE.Mesh(boxG(0.08, 0.014, 0.012), M.hole), tb, [x, -0.06, 0.492], false);
          slot.rotation.z = r() * Math.PI;
          put(new THREE.Mesh(boxG(pitch * 0.6, 0.02, 0.1), M.hole), tb, [x, -0.505, 0.3], false);
          mod.terms.push({ name: t, x });
        });
        const cover = new THREE.Group();
        cover.position.set(0, 3.43, FRONT_Z + 0.5);
        body.add(cover);
        put(new THREE.Mesh(boxG(m.w - 0.16, 1.14, 0.03), M.cover), cover, [0, -0.57, 0], false);
        mod.tb = tb;
        mod.cover = cover;
      }

      // what "See inside" reveals: the circuit board and the parts that matter for this module
      buildInternals(mod);

      // hover/selection label
      const d = document.createElement('div');
      d.className = 'g3d-label md';
      d.textContent = m.name;
      const label = new THREE.CSS2DObject(d);
      label.position.set(0, RAIL_Y + BODY_H / 2 + 0.45, 2.6);
      body.add(label);
      label.visible = false;
      S.labelList.push(label);
      mod.label = label;

      S.pickable(shell, { id: m.id });
    });

    function addPort(parent, x, y) {
      put(new THREE.Mesh(rboxG(0.5, 0.42, 0.1, 0.03), M.portMetal), parent, [x, y, FRONT_Z + 0.03]);
      put(new THREE.Mesh(boxG(0.36, 0.3, 0.06), M.port), parent, [x, y - 0.02, FRONT_Z + 0.06], false);
      const led = (c, dx) =>
        put(
          new THREE.Mesh(
            boxG(0.06, 0.04, 0.02),
            new THREE.MeshStandardMaterial({
              color: c,
              emissive: c,
              emissiveIntensity: 2.5,
              toneMapped: false
            })
          ),
          parent,
          [x + dx, y + 0.17, FRONT_Z + 0.085],
          false
        );
      led(G, -0.18);
      led(AMB, 0.18);
    }

    function buildInternals(mod) {
      const g = mod.internals,
        m = mod.m;
      const board = (x, h = 3.5) => put(new THREE.Mesh(boxG(0.04, h, 2.6), M.pcb), g, [x, RAIL_Y, 1.75]);
      const chip = (x, y, z, s = 0.36) => put(new THREE.Mesh(boxG(0.06, s, s), M.chip), g, [x, y, z]);
      board(-m.w / 2 + 0.3);
      const bx = -m.w / 2 + 0.36;
      if (m.id === 'psu') {
        put(new THREE.Mesh(boxG(0.6, 0.7, 0.7), M.alu), g, [bx + 0.35, 4.9, 1.4]);
        const coil = put(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 24), M.copper), g, [
          bx + 0.35,
          4.9,
          1.4
        ]);
        coil.rotation.z = Math.PI / 2;
        for (let i = 0; i < 3; i++)
          put(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.55, 20), M.cap), g, [
            bx + 0.3,
            3.3,
            0.9 + i * 0.45
          ]).rotation.z = Math.PI / 2;
        for (let i = 0; i < 6; i++)
          put(new THREE.Mesh(boxG(0.5, 0.9, 0.03), M.alu), g, [bx + 0.3, 3.9, 2.0 + i * 0.12]);
      } else if (m.id === 'cpu') {
        board(m.w / 2 - 0.35);
        chip(bx + 0.04, 4.6, 1.8, 0.7);
        chip(bx + 0.04, 3.6, 1.2, 0.4);
        chip(bx + 0.04, 3.6, 2.2, 0.4);
        put(new THREE.Mesh(boxG(0.1, 0.12, 0.3), M.alu), g, [bx + 0.06, 5.3, 1.0]);
      } else if (m.id === 'do') {
        mod.relays = [];
        for (let i = 0; i < 4; i++) {
          const rel = new THREE.Group();
          rel.position.set(bx + 0.32, 5.25 - i * 0.55, 1.9);
          g.add(rel);
          put(new THREE.Mesh(rboxG(0.5, 0.46, 0.9, 0.04), M.relay), rel, [0, 0, 0]);
          put(
            new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 16), M.copper),
            rel,
            [0, 0, -0.2]
          ).rotation.x = Math.PI / 2;
          const arm = put(new THREE.Mesh(boxG(0.32, 0.04, 0.4), M.alu), rel, [0, 0.16, 0.12]);
          rel.userData.arm = arm;
          mod.relays.push(rel);
        }
      } else {
        for (let i = 0; i < 4; i++) chip(bx + 0.04, 5.1 - i * 0.6, 1.4, 0.3);
        chip(bx + 0.04, 3.6, 2.3, 0.5);
      }
    }

    /* ------------------------------------------------------------ START / RUN test station */
    const STATION_X = 7.35;
    const station = new THREE.Group();
    station.position.x = STATION_X;
    world.add(station);
    const stBody = put(new THREE.Mesh(rboxG(1.6, 2.9, 1.4, 0.14), M.enclosure), station, [0, 4.3, 0.72]);
    const plate = (text, y) => {
      const t = ctex(256, 64, (g, w, h) => {
        g.fillStyle = '#151413';
        g.beginPath();
        g.roundRect(0, 0, w, h, 10);
        g.fill();
        g.fillStyle = '#f1eee6';
        g.font = '700 38px "Barlow Condensed"';
        g.textAlign = 'center';
        g.fillText(text, w / 2, 46);
      });
      put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(0.92, 0.23),
          new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0 })
        ),
        station,
        [0, y, 1.425],
        false
      );
    };
    const bezel = y => {
      const b = put(new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.055, 14, 40), M.chrome), station, [
        0,
        y,
        1.45
      ]);
      put(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 40), M.chrome), station, [
        0,
        y,
        1.43
      ]).rotation.x = Math.PI / 2;
      return b;
    };
    bezel(5.0);
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0x1c9a4c,
      roughness: 0.32,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2
    });
    const startCap = put(
      new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.16, 36), capMat),
      station,
      [0, 5.0, 1.5]
    );
    startCap.rotation.x = Math.PI / 2;
    plate('START', 4.5);
    bezel(3.72);
    const lensOff = new THREE.MeshPhysicalMaterial({
      color: 0x7a4300,
      roughness: 0.18,
      clearcoat: 1,
      transmission: 0
    });
    const lensOn = new THREE.MeshStandardMaterial({
      color: 0xffb02a,
      emissive: 0xffa21a,
      emissiveIntensity: 3.2,
      roughness: 0.2,
      toneMapped: false
    });
    const lens = put(
      new THREE.Mesh(new THREE.SphereGeometry(0.255, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lensOff),
      station,
      [0, 3.72, 1.45],
      false
    );
    lens.rotation.x = Math.PI / 2;
    lens.scale.set(1, 0.55, 1);
    const lampGlow = k.glow(0xffa21a, 1.9, [0, 3.72, 1.6], station);
    lampGlow.visible = false;
    const lampLight = new THREE.PointLight(0xffa21a, 0, 7, 2);
    lampLight.position.set(0, 3.72, 2.1);
    station.add(lampLight);
    plate('RUN', 3.22);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 20), M.port), station, [0, 2.82, 0.72]);
    S.pickable(startCap, { id: 'start' });
    S.pickable(stBody, { id: 'station' });
    const stLabelDiv = document.createElement('div');
    stLabelDiv.className = 'g3d-label md';
    stLabelDiv.textContent = 'Test station';
    const stLabel = new THREE.CSS2DObject(stLabelDiv);
    stLabel.position.set(0, 6.1, 0.7);
    station.add(stLabel);
    stLabel.visible = false;
    S.labelList.push(stLabel);

    /* ------------------------------------------------------------ wiring */
    const wireMat = {};
    const WMAT = c =>
      (wireMat[c] =
        wireMat[c] || new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.25 }));
    const wires = [];
    const termWorld = (id, name) => {
      const mod = MOD[id],
        t = mod.terms.find(t => t.name === name);
      return { x: mod.m.x0 + t.x, y: 2.33, z: FRONT_Z + 0.3 };
    };
    const addWire = (pts, color, marker, o = {}) => {
      const curve = o.smooth
        ? new THREE.CatmullRomCurve3(
            pts.map(p => V(...p)),
            false,
            'catmullrom',
            0.5
          )
        : k.route(pts, o.radius || 0.32);
      const tube = k.tube(curve, o.r || 0.032, WMAT(color), world);
      tube.userData.full = tube.geometry.index.count;
      const w = { curve, tube, parts: [] };
      if (marker) {
        // a printed sleeve, aligned with the wire just below the terminal
        const u = o.markerAt || 0.07,
          p = curve.getPointAt(u),
          tan = curve.getTangentAt(u);
        const sl = put(
          new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 16, 1, true), markerMat(marker)),
          world,
          [p.x, p.y, p.z],
          false
        );
        sl.quaternion.setFromUnitVectors(V(0, 1, 0), tan.normalize());
        w.parts.push(sl);
      }
      if (!o.noFerrule) {
        const p0 = curve.getPointAt(0);
        const fe = put(
          new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.1, 14), WMAT(o.ferrule || 0xd9d6cf)),
          world,
          [p0.x, p0.y - 0.04, p0.z],
          false
        );
        w.parts.push(fe);
      }
      wires.push(w);
      return w;
    };
    const drop = (id, name, color, marker, j = 0) => {
      const t = termWorld(id, name);
      return addWire(
        [
          [t.x, t.y, t.z],
          [t.x, 1.95, t.z + 0.03],
          [t.x + j * 0.3, 1.5, t.z - 0.45],
          [t.x + j, 1.18, 2.1],
          [t.x + j * 1.3, 0.55, 1.7]
        ],
        color,
        marker,
        { smooth: true }
      );
    };
    // supply side
    drop('psu', 'L', 0x1c1b1a, 'L1', -0.3);
    drop('psu', 'N', 0xe9e6de, 'N', -0.25);
    drop('psu', 'PE', 0x2f8f3c, 'PE', -0.2);
    {
      const a = termWorld('psu', '+24'),
        b = termWorld('cpu', '+24'),
        c = termWorld('psu', '0V'),
        d = termWorld('cpu', '0V');
      addWire(
        [
          [a.x, a.y, a.z],
          [a.x, 1.92, a.z + 0.05],
          [b.x, 1.92, b.z + 0.05],
          [b.x, b.y, b.z]
        ],
        0xd2342b,
        '+24',
        { radius: 0.2, markerAt: 0.12 }
      );
      addWire(
        [
          [c.x, c.y, c.z],
          [c.x, 1.8, c.z + 0.12],
          [d.x, 1.8, d.z + 0.12],
          [d.x, d.y, d.z]
        ],
        0x2a2826,
        '0V',
        { radius: 0.2, markerAt: 0.12 }
      );
    }
    drop('cpu', 'PE', 0x2f8f3c, 'PE', 0.15);
    drop('di', 'M', 0x2a2826, '0V', 0.2);
    drop('do', '1L', 0xd2342b, '+24', 0.15);
    ['1', '2', '3'].forEach((n, j) => drop('di', n, 0xe9e6de, 'I0.' + n, 0.12 + j * 0.05));
    ['1', '2'].forEach((n, j) => drop('do', n, 0xe9e6de, 'Q0.' + n, 0.1 + j * 0.05));
    ['0+', '0-'].forEach((n, j) => drop('ai', n, j ? 0x2a2826 : 0xe9e6de, 'AI' + n, 0.15));
    // the two circuits this prototype animates: START -> I0.0 and Q0.0 -> RUN lamp
    const runTo = (id, name, marker, dx) => {
      const t = termWorld(id, name);
      return addWire(
        [
          [t.x, t.y, t.z],
          [t.x, 1.9, t.z],
          [t.x, 0.6, 2.0],
          [STATION_X + dx, 0.6, 2.0],
          [STATION_X + dx, 0.6, 0.75],
          [STATION_X + dx, 2.85, 0.75]
        ],
        0xe9e6de,
        marker,
        { radius: 0.4, markerAt: 0.05 }
      );
    };
    const wireI = runTo('di', '0', 'I0.0', -0.08);
    const wireQ = runTo('do', '0', 'Q0.0', 0.08);
    // Ethernet patch cable from the COM module down into the duct
    {
      const x = MOD.com.m.x0;
      // the plug belongs to the module, so it travels with it when the rack is pulled apart
      put(
        new THREE.Mesh(
          rboxG(0.34, 0.3, 0.42, 0.04),
          new THREE.MeshPhysicalMaterial({ color: 0x2f8a4a, roughness: 0.4, clearcoat: 0.3 })
        ),
        MOD.com.body,
        [0, 3.0, FRONT_Z + 0.27]
      );
      addWire(
        [
          [x, 2.9, FRONT_Z + 0.45],
          [x, 2.2, FRONT_Z + 0.5],
          [x + 0.2, 1.3, 2.4],
          [x + 0.6, 0.55, 1.8]
        ],
        0x2f8a4a,
        null,
        { smooth: true, r: 0.06, noFerrule: true }
      );
    }
    const flowI = k.flow(wireI.curve, { color: 0x8affb4, size: 0.05, speed: 0.55 });
    const flowQ = k.flow(wireQ.curve, { color: 0xffc46b, size: 0.05, speed: 0.55 });
    flowQ.dir = -1;

    // backplane-bus pulse used to show the scan
    const pulse = k.glow(0xff8a3a, 1.1, [0, 5.75, FRONT_Z + 0.12], world);
    pulse.visible = false;
    // "solving logic": a thin lit frame around the CPU's front instead of a glow blob
    const cpuFrameMat = new THREE.MeshBasicMaterial({
      color: 0xff8a3a,
      transparent: true,
      opacity: 0,
      toneMapped: false
    });
    const cpuFrame = new THREE.Group();
    {
      const w = MOD.cpu.m.w - 0.02,
        h = BODY_H - 0.02,
        t = 0.035;
      [
        [w, t, 0, h / 2],
        [w, t, 0, -h / 2],
        [t, h, -w / 2, 0],
        [t, h, w / 2, 0]
      ].forEach(([bw, bh, x, y]) =>
        cpuFrame
          .add(new THREE.Mesh(boxG(bw, bh, 0.02), cpuFrameMat))
          .children.at(-1)
          .position.set(x, y, 0)
      );
      cpuFrame.position.set(0, RAIL_Y, FRONT_Z + 0.03);
      MOD.cpu.body.add(cpuFrame);
    }

    /* ------------------------------------------------------------ state + controller */
    const st = {
      pressed: false,
      pressUntil: 0,
      iImg: false,
      qImg: false,
      qOut: false,
      lamp: false,
      lampAt: 0,
      speed: o.speed === 'real' ? 'real' : 'teach',
      scanT: 0,
      scans: 0,
      phase: 'in',
      xray: false,
      xr: 0,
      exTo: 0,
      ex: 0,
      intro: S.reduced || o.intro === false ? 99 : 0,
      selected: null,
      hovered: null
    };
    const PERIOD = 1.8,
      PH = [
        ['in', 0, 0.5],
        ['logic', 0.5, 1.0],
        ['out', 1.0, 1.5],
        ['idle', 1.5, PERIOD]
      ];
    const INFO = {
      station: {
        name: 'Test station',
        info: 'A START pushbutton wired to input I0.0 and a RUN pilot light wired to relay output Q0.0. Hold START: the input LED lights at once, but the lamp waits for the CPU to finish a scan.'
      }
    };
    MODS.forEach(m => (INFO[m.id] = m));

    const handlers = [];
    const emit = (...a) => handlers.forEach(h => h(...a));
    const ctl = { S, st, parts: MODS.map(m => m.id), modules: MODS, info: id => INFO[id] };
    Object.defineProperty(ctl, 'pressed', { get: () => st.pressed });
    ctl.onSelect = fn => handlers.push(fn);
    const setPressed = v => {
      if (st.pressed === v) return;
      st.pressed = v;
      emit('button', v);
      S.requestRender();
    };
    /** Hold (true), release (false) or toggle (no argument) the START pushbutton. */
    ctl.press = v => {
      st.pressUntil = 0;
      setPressed(v === undefined ? !st.pressed : !!v);
    };
    /** A momentary press, long enough to survive one slow-motion scan. */
    ctl.pulse = secs => {
      setPressed(true);
      st.pressUntil = S.time + (secs ?? (st.speed === 'teach' ? 2.2 : 0.6));
    };
    ctl.setExplode = v => (st.exTo = clamp01(+v || 0));
    ctl.getExplode = () => st.exTo;
    ctl.setXray = v => (st.xray = !!v);
    ctl.getXray = () => st.xray;
    ctl.setScanSpeed = v => (st.speed = v === 'real' ? 'real' : 'teach');
    ctl.getScanSpeed = () => st.speed;
    ctl.replay = () => {
      st.intro = S.reduced ? 99 : 0;
      st.exTo = 0;
    };
    ctl.skipIntro = () => (st.intro = 99);
    ctl.select = id => {
      st.selected = INFO[id] ? id : null;
      if (st.selected) {
        const x = id === 'station' ? STATION_X : MOD[id].root.position.x;
        S.flyTo(
          {
            az: id === 'station' ? -0.25 : 0.22,
            el: 0.16,
            r: id === 'cpu' || id === 'psu' ? 8.5 : 7.5,
            target: [x, 3.9, 2.4]
          },
          950
        );
      }
      emit('select', st.selected);
    };
    ctl.overview = () => {
      ctl.select(null);
      S.resetView();
    };
    ctl.dispose = () => S.dispose();

    S.onPick(obj => {
      const id = obj && obj.userData.id;
      if (!id) return;
      if (id === 'start') return ctl.pulse();
      ctl.select(id);
    });
    S.onHover && S.onHover(obj => (st.hovered = obj ? obj.userData.id : null));

    // the toolkit's Labels button starts "on"; here labels follow hover/selection unless switched on
    S.labelsOn = false;
    {
      const lb = [...host.querySelectorAll('.g3d-bar button')].find(b => b.textContent === 'Labels');
      if (lb) lb.setAttribute('aria-pressed', 'false');
    }

    /* ------------------------------------------------------------ animation */
    const setOpacity = (mat, a) => {
      const tr = a < 0.999;
      if (mat.transparent !== tr || mat.depthWrite !== !tr) {
        mat.transparent = tr || mat === ventMat;
        mat.depthWrite = !tr;
        mat.needsUpdate = true;
      }
      mat.opacity = a;
    };
    let lastScanKey = '';

    S.onFrame((dt, t) => {
      /* --- assembly intro: modules hook onto the rail and snap down, blocks plug in, wires draw in --- */
      st.intro += dt;
      const I = st.intro;
      MODS.forEach((m, i) => {
        const mod = MOD[m.id];
        const u = clamp01((I - i * 0.24) / 0.95);
        const a = ease(clamp01(u / 0.42)),
          b = clamp01((u - 0.42) / 0.58);
        mod.root.position.y = 0.55 * (1 - a);
        mod.root.position.z = 2.6 * (1 - a);
        mod.pivot.rotation.x = -0.42 * (1 - (b > 0 ? easeOutBack(b) : 0));
        if (mod.tb) {
          const tu = ease(clamp01((I - 2.3 - i * 0.1) / 0.45));
          mod.tb.position.z = FRONT_Z + 1.1 * (1 - tu) + st.ex * 0.75;
        }
      });
      const wireU = clamp01((I - 3.1) / 1.1);
      wires.forEach((w, i) => {
        const u = clamp01(wireU * 1.6 - (i / wires.length) * 0.6);
        const vis = u > 0 && st.ex < 0.02;
        w.tube.visible = vis;
        w.tube.geometry.setDrawRange(0, Math.floor((w.tube.userData.full * ease(u)) / 6) * 6);
        w.parts.forEach(p => (p.visible = vis && u > 0.3));
      });

      /* --- pull apart and see inside --- */
      st.ex = S.damp(st.ex, st.exTo, 5, dt);
      st.xr = S.damp(st.xr, st.xray ? 1 : 0, 6, dt);
      MODS.forEach((m, i) => {
        const mod = MOD[m.id];
        mod.root.position.x = m.x0 + (i - 2.5) * st.ex * 0.6;
        if (mod.cover) mod.cover.rotation.x = -1.95 * Math.max(st.ex, st.xr * 0.6);
        mod.internals.visible = st.xr > 0.02;
      });
      const a = 1 - 0.86 * st.xr;
      housingMats.forEach(mt => setOpacity(mt, a));

      /* --- inputs --- */
      if (st.pressUntil && S.time > st.pressUntil) {
        st.pressUntil = 0;
        setPressed(false);
      }
      startCap.position.z = S.damp(startCap.position.z, st.pressed ? 1.43 : 1.5, 30, dt);
      capMat.emissive.setHex(st.pressed ? 0x0b3a1c : 0x000000);
      ledObjs.di[0].set(st.pressed); // the input LED is hardware: it follows the terminal, not the scan

      /* --- the scan cycle --- */
      const ready = I > 4.2;
      let phase = 'idle';
      if (ready && st.speed === 'teach') {
        const prev = st.phase;
        st.scanT += dt;
        if (st.scanT >= PERIOD) {
          st.scanT -= PERIOD;
          st.scans++;
        }
        phase = PH.find(p => st.scanT >= p[1] && st.scanT < p[2])[0];
        if (prev !== phase) {
          if (prev === 'in') st.iImg = st.pressed;
          if (prev === 'logic') st.qImg = st.iImg;
          if (prev === 'out') st.qOut = st.qImg;
        }
        st.phase = phase;
        const pIn = PH[0],
          pOut = PH[2];
        const xDI = MOD.di.root.position.x,
          xCPU = MOD.cpu.root.position.x,
          xDO = MOD.do.root.position.x;
        if (phase === 'in' || phase === 'out') {
          const u = ease((st.scanT - (phase === 'in' ? pIn[1] : pOut[1])) / 0.5);
          pulse.visible = true;
          pulse.position.x = phase === 'in' ? xDI + (xCPU - xDI) * u : xCPU + (xDO - xCPU) * u;
          const s = 1.1 * Math.sin(Math.PI * u);
          pulse.scale.set(s, s, 1);
        } else pulse.visible = false;
        cpuFrameMat.opacity =
          phase === 'logic' ? 0.25 + 0.75 * Math.sin(((st.scanT - 0.5) / 0.5) * Math.PI) : 0;
      } else if (ready) {
        // real time: a few milliseconds per scan, far too fast to see
        st.iImg = st.pressed;
        st.qImg = st.iImg;
        st.qOut = st.qImg;
        st.scans += Math.round(dt / 0.004);
        pulse.visible = false;
        cpuFrameMat.opacity = 0;
      }

      /* --- outputs: relay pulls in, then its contact lights the lamp a moment later --- */
      ledObjs.do[0].set(st.qOut);
      if (MOD.do.relays) {
        const arm = MOD.do.relays[0].userData.arm;
        arm.rotation.x = S.damp(arm.rotation.x, st.qOut ? -0.22 : 0, 40, dt);
      }
      if (st.qOut !== st.lamp) {
        if (!st.lampAt) st.lampAt = S.time + 0.05;
        if (S.time >= st.lampAt) {
          st.lamp = st.qOut;
          st.lampAt = 0;
          lens.material = st.lamp ? lensOn : lensOff;
          lampGlow.visible = st.lamp;
        }
      }
      lampLight.intensity = S.damp(lampLight.intensity, st.lamp ? 5 : 0, 18, dt);
      flowI.level = st.pressed && st.ex < 0.02 && wireU >= 1 ? 1 : 0;
      flowQ.level = st.lamp && st.ex < 0.02 && wireU >= 1 ? 1 : 0;

      /* --- always-on status lamps --- */
      const on = I > 1.8;
      ledObjs.psu[0].set(on);
      ledObjs.cpu[0].set(ready);
      ledObjs.cpu[1].set(on && !ready);
      ledObjs.com[0].set(ready);
      ledObjs.com[2].set(ready);
      ledObjs.com[1].set(ready && Math.sin(t * 17) + Math.sin(t * 5.3) > 0.9);
      ledObjs.ai[0].set(ready);

      /* --- labels: hovered or selected part, or all when the Labels button is on --- */
      MODS.forEach(
        m => (MOD[m.id].label.visible = S.labelsOn || st.hovered === m.id || st.selected === m.id)
      );
      stLabel.visible =
        S.labelsOn || st.hovered === 'station' || st.hovered === 'start' || st.selected === 'station';

      /* --- tell the page what the scan is doing (only when something changed) --- */
      const snap = {
        ready,
        speed: st.speed,
        phase: st.speed === 'teach' ? phase : ready ? 'all' : 'idle',
        scans: st.speed === 'teach' ? st.scans : 0,
        pressed: st.pressed,
        iImg: st.iImg,
        qImg: st.qImg,
        lamp: st.lamp
      };
      const key = JSON.stringify(snap);
      if (key !== lastScanKey) {
        lastScanKey = key;
        emit('scan', snap);
      }
      S.requestRender();
    });

    return ctl;
  }

  /** Pull the camera back on narrow or square views so the whole rack and the test station fit. */
  function rackDistance(host) {
    const a = (host.clientWidth || 800) / (host.clientHeight || 500);
    return a < 1.05 ? 30 : a < 1.35 ? 26 : a < 1.65 ? 23 : 21;
  }

  return { build };
})();
if (typeof module !== 'undefined') module.exports = { PLCRack3D };
