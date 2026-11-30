/* The 3D control cabinet: a Blender-modelled enclosure with a backplate, DIN rails and wire duct, the parts of a
   panel design mounted where the layout says, and every wire routed through the duct. It shows the live state
   of a PanelSim panel (contactor pulled in, overload flag, fuses, lamps, energized wires with current flowing)
   and reports clicks on terminals, parts, empty slots and wires, which the workshop labs use for building,
   metering and repairs. */
const PanelView = (() => {
  const WIRE_COLORS = {
    black: 0x202328,
    red: 0xc3262f,
    white: 0xe6e8eb,
    green: 0x2f9a4d,
    blue: 0x2868d7,
    cable: 0x3a3f47
  };
  const FLOW_COLORS = { black: 0xffd36b, red: 0xff655f, white: 0xe9e2d5, green: 0x55d98a, blue: 0x70aaff, cable: 0xffc46b };
  const PLATE_Z = -1.21; // front face of the backplate
  const DUCT_Z = -0.92;

  async function create(host, opts = {}) {
    const S = await Gfx3D.stage(host, {
      label:
        opts.label ||
        '3D control cabinet with its door open: breaker, fuses, transformer, phase monitor, contactor, overload relay and terminal strip, wired through the wire duct',
      cam: Object.assign({ az: 0.32, el: 0.1, r: 31, target: [-1, 0, 0] }, opts.cam || {}),
      min: 3,
      max: 40,
      floor: false,
      bloom: 0.45,
      bloomThreshold: 1.6,
      exposure: 0.82,
      aoRadius: 0.35,
      bgTop: '#393531',
      bgMid: '#221e1a',
      bgBottom: '#110f0e'
    });
    if (!S) return null;
    let lib;
    try {
      lib = await Gfx3D.models();
    } catch (e) {
      S.dispose();
      host.innerHTML =
        '<div class="g3d-msg" role="note"><b>3D models unavailable</b><span>' + e.message + '</span></div>';
      return null;
    }
    const T = S.THREE,
      k = S.k;
    const D = PanelDesigns;
    const ctl = {
      S,
      lib,
      mode: opts.mode || 'view',
      mounted: new Set(),
      handlers: {},
      panel: null,
      wires: []
    };
    const on = (ev, fn) => ((ctl.handlers[ev] = ctl.handlers[ev] || []).push(fn), ctl);
    const emit = (ev, ...a) => (ctl.handlers[ev] || []).forEach(f => f(...a));
    ctl.on = on;

    /* ---------- room: a wall and a floor so the cabinet sits somewhere real ---------- */
    const wallTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#5d6168';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const v = 80 + Math.random() * 40;
        g.fillStyle = `rgba(${v},${v + 3},${v + 8},.35)`;
        g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      g.strokeStyle = 'rgba(30,32,36,.5)';
      g.lineWidth = 2;
      for (let y = 0; y <= 256; y += 64) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(256, y);
        g.stroke();
      }
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(5, 4);
      return t;
    })();
    const wall = new T.Mesh(
      new T.PlaneGeometry(60, 40),
      new T.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0 })
    );
    wall.position.set(0, 2, -1.95);
    wall.receiveShadow = true;
    S.scene.add(wall);
    const floor = new T.Mesh(
      new T.PlaneGeometry(60, 30),
      new T.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.7, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -10.5, 10);
    floor.receiveShadow = true;
    S.scene.add(floor);
    S.key.position.set(6, 12, 14);
    S.key.shadow.camera.left = -14;
    S.key.shadow.camera.right = 14;
    S.key.shadow.camera.top = 14;
    S.key.shadow.camera.bottom = -14;
    S.key.shadow.camera.far = 50;
    const fill = new T.PointLight(0xfff1dd, 14, 30, 2);
    fill.position.set(-2, 3, 8);
    S.scene.add(fill);

    /* ---------- enclosure, rails, ducts ---------- */
    const cab = k.group([0, 0, 0]);
    const enc = k.model(lib, 'enclosure', [0, 0, 0], cab);
    const door = enc.getObjectByName('enc_door');
    const knob = enc.getObjectByName('hoa_knob');
    const handle = enc.getObjectByName('enc_handle');
    const lampNames = ['door_pilot_2', 'door_pilot_4', 'door_pilot_5'];
    const lamps = lampNames.map((n, i) => {
      const lens =
        enc.getObjectByName(n).getObjectByName('pilot_lens') ||
        enc.getObjectByName(n).children.find(c => c.isMesh && /lens/.test(c.name));
      const col = [0x35e07a, 0xff4d4d, 0xfff4d6][i];
      const m = new T.MeshStandardMaterial({
        color: new T.Color(col).multiplyScalar(0.35),
        emissive: col,
        emissiveIntensity: 0,
        roughness: 0.25
      });
      if (lens) lens.material = m;
      return { m, col };
    });
    const doorLabels = [
      k.label('Door: RUN · FAULT · POWER lamps\nand the HAND-OFF-AUTO selector', {
        pos: [6, -3.2, 0.4],
        parent: door,
        h: 0.3
      })
    ];
    void doorLabels;
    const place = (m, x, y) => {
      m.position.set(0, 0, 0);
      m.updateWorldMatrix(true, true);
      const b = new T.Box3().setFromObject(m);
      m.position.set(x, y, PLATE_Z - b.min.z + cab.position.z);
      return b;
    };
    D.RAILS.forEach(([y, x0, x1]) => {
      const r = k.model(lib, 'din_rail', [0, 0, 0], cab);
      r.scale.set(x1 - x0, 1, 1);
      place(r, (x0 + x1) / 2, y);
    });
    // ducts are shown without their covers so the wiring inside stays visible
    const hideCover = d => d.traverse(n => /duct_cover/.test(n.name) && (n.visible = false));
    D.DUCTS.h.forEach(([y, x0, x1]) => {
      const d = k.model(lib, 'duct', [0, 0, 0], cab);
      hideCover(d);
      d.scale.set(x1 - x0, 1, 1);
      place(d, (x0 + x1) / 2, y);
    });
    D.DUCTS.v.forEach(([x, y0, y1]) => {
      const d = k.model(lib, 'duct', [0, 0, 0], cab);
      hideCover(d);
      d.scale.set(y1 - y0, 1, 1);
      d.rotation.z = Math.PI / 2;
      place(d, x, (y0 + y1) / 2);
    });

    /* ---------- parts ---------- */
    const parts = {};
    const pickables = [];
    const partScale = id => (/^TB/.test(id) ? 2 : 1);
    const mountPart = id => {
      const L = D.LAYOUT[id];
      if (!L || parts[id]) return parts[id];
      const m = k.model(lib, L.model, [0, 0, 0], cab);
      m.scale.setScalar(partScale(id));
      const b = place(m, L.pos[0], L.pos[1]);
      const lab = k.label(/^TB/.test(id) ? id.slice(2) : id, {
        pos: [0, (b.max.y - b.min.y) / 2 / m.scale.y + 0.45, 0.3],
        parent: m,
        h: /^TB/.test(id) ? 0.25 : 0.38
      });
      m.userData.label = lab;
      // per-part copies of the animated bits' materials
      m.traverse(n => {
        if (n.isMesh && /led|lens|window|flag/.test(n.name)) n.material = n.material.clone();
      });
      S.pickable(m, { part: id });
      parts[id] = { m, model: L.model, id, terms: {} };
      ctl.mounted.add(id);
      rebuildTerminals();
      return parts[id];
    };
    const unmountPart = id => {
      const p = parts[id];
      if (!p) return;
      cab.remove(p.m);
      S.picks.splice(S.picks.indexOf(p.m), 1);
      delete parts[id];
      ctl.mounted.delete(id);
      rebuildTerminals();
    };

    /* ---------- terminals: invisible click targets with a hover ring ---------- */
    const termGeo = new T.SphereGeometry(0.15, 10, 8);
    const termMat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const termTargets = new T.Group();
    S.scene.add(termTargets);
    const termPos = {};
    const rebuildTerminals = () => {
      termTargets.children.slice().forEach(c => termTargets.remove(c));
      for (const k2 of Object.keys(termPos)) delete termPos[k2];
      Object.values(parts).forEach(p => {
        const asset = p.model;
        p.m.updateWorldMatrix(true, true);
        // Blender names each wiring point T__asset__terminal
        const pre = 'T__' + asset + '__';
        p.m.traverse(n => {
          if (!n.name.startsWith(pre)) return;
          const t = n.name.slice(pre.length);
          const pos = n.getWorldPosition(new T.Vector3());
          const term = p.id + '.' + t;
          termPos[term] = pos;
          const s = new T.Mesh(termGeo, termMat);
          s.position.copy(pos);
          s.userData = { pick: true, term };
          termTargets.add(s);
        });
      });
      S.picks = S.picks.filter(o => !o.userData.term);
      termTargets.children.forEach(c => S.picks.push(c));
      if (ctl.panel) drawWires();
    };
    ctl.termPos = term => termPos[term];
    const ringGeo = new T.TorusGeometry(0.14, 0.03, 8, 24);
    const mkRing = col => {
      const r = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: col, toneMapped: false }));
      r.visible = false;
      S.scene.add(r);
      return r;
    };
    const hoverRing = mkRing(0x89f5ad),
      selRing = mkRing(0xffb454);
    const hoverLabel = k.label('', { h: 0.3 });
    hoverLabel.visible = false;
    S.onHover(o => {
      const term = o && o.userData.term;
      hoverRing.visible = !!term;
      hoverLabel.visible = !!term && S.labelsOn;
      if (term) {
        hoverRing.position.copy(termPos[term]).add(new T.Vector3(0, 0, 0.04));
        hoverLabel.position.copy(termPos[term]).add(new T.Vector3(0, 0.38, 0.2));
        hoverLabel.setText(term.replace('.', ' · '));
      }
      S.requestRender();
    });
    ctl.select = term => {
      selRing.visible = !!term;
      if (term) selRing.position.copy(termPos[term]).add(new T.Vector3(0, 0, 0.05));
    };

    /* ---------- probes ---------- */
    const probe = col => {
      const g = new T.Group();
      const tip = new T.Mesh(new T.ConeGeometry(0.06, 0.4, 16), k.mat(0xe4e0d8, { m: 0.9, r: 0.25 }));
      tip.rotation.x = -Math.PI / 2;
      tip.position.z = 0.2;
      const body = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.9, 16), k.mat(col, { r: 0.35 }));
      body.rotation.x = Math.PI / 2;
      body.position.z = 0.85;
      g.add(tip, body);
      g.visible = false;
      S.scene.add(g);
      return g;
    };
    const probes = { red: probe(0xd12c2c), black: probe(0x17191c) };
    ctl.probe = (color, term) => {
      const p = probes[color];
      p.visible = !!term;
      if (term) {
        p.position.copy(termPos[term]);
        p.rotation.z = color === 'red' ? 0.25 : -0.25;
      }
    };

    /* ---------- slots (build mode) ---------- */
    const slots = {};
    const slotMat = new T.MeshBasicMaterial({
      color: 0x89f5ad,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      toneMapped: false
    });
    const slotEdge = new T.LineBasicMaterial({ color: 0x89f5ad, transparent: true, opacity: 0.7 });
    ctl.showSlots = (ids, active) => {
      Object.values(slots).forEach(s => (cab.remove(s), S.picks.splice(S.picks.indexOf(s), 1)));
      for (const id of Object.keys(slots)) delete slots[id];
      (ids || []).forEach(id => {
        const L = D.LAYOUT[id];
        const tmp = k.model(lib, L.model, [0, 0, 0], cab);
        tmp.updateWorldMatrix(true, true);
        const b = new T.Box3().setFromObject(tmp);
        cab.remove(tmp);
        const sz = b.getSize(new T.Vector3());
        const g = new T.Group();
        const box = new T.Mesh(new T.BoxGeometry(sz.x, sz.y, 0.05), slotMat);
        const edges = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(sz.x, sz.y, sz.z)), slotEdge);
        edges.position.z = sz.z / 2;
        g.add(box, edges);
        g.position.set(L.pos[0], L.pos[1], PLATE_Z + 0.03);
        g.userData = { pick: true, slot: id };
        const lab = k.label(id, { pos: [0, 0, sz.z + 0.2], parent: g, h: 0.38, color: '#ddd3c1' });
        void lab;
        cab.add(g);
        S.picks.push(g);
        slots[id] = g;
        g.visible = !active || active.includes(id);
      });
    };

    /* ---------- wires ---------- */
    const wireGroup = new T.Group();
    S.scene.add(wireGroup);
    const wireMats = {};
    const ferruleMetal = new T.MeshStandardMaterial({
      color: 0xb8aa91,
      metalness: 0.82,
      roughness: 0.28
    });
    const ferruleSleeves = {};
    const ferruleSleeve = col =>
      (ferruleSleeves[col] =
        ferruleSleeves[col] ||
        new T.MeshStandardMaterial({ color: WIRE_COLORS[col] || 0x888888, roughness: 0.42 }));
    const addFerrule = (pos, color, offset) => {
      // A short insulated sleeve and crimp collar make each conductor visibly
      // terminate at its device terminal instead of appearing to melt into it.
      const g = new T.Group();
      g.position.copy(pos);
      g.position.x += offset;
      g.position.z += 0.105;
      const sleeve = new T.Mesh(new T.CylinderGeometry(0.064, 0.064, 0.13, 12), ferruleSleeve(color));
      sleeve.rotation.x = Math.PI / 2;
      const collar = new T.Mesh(new T.CylinderGeometry(0.076, 0.076, 0.035, 12), ferruleMetal);
      collar.rotation.x = Math.PI / 2;
      collar.position.z = -0.055;
      g.add(sleeve, collar);
      wireGroup.add(g);
    };
    const wireMat = col =>
      (wireMats[col] =
        wireMats[col] ||
        new T.MeshPhysicalMaterial({
          color: WIRE_COLORS[col] || 0x888888,
          roughness: 0.38,
          metalness: 0,
          clearcoat: 0.6,
          clearcoatRoughness: 0.4,
          emissive: 0x000000
        }));
    const flowsByWire = [];
    const exitPoint = (term, near) => {
      const [id] = PanelSim.splitTerm(term);
      if (id === 'SUP') return new T.Vector3(near.x, 9.2, DUCT_Z);
      if (['S1', 'PL1', 'PL2'].includes(id)) return new T.Vector3(-6.3, -1, 0.9);
      return new T.Vector3(near.x, -9.2, DUCT_Z); // field cables leave through the bottom
    };
    const ductY = (a, b) => {
      const ys = D.DUCTS.h.map(d => d[0]);
      const lo = Math.min(a.y, b.y),
        hi = Math.max(a.y, b.y);
      const between = ys.filter(y => y > lo && y < hi);
      if (between.length) return between.sort((p, q) => Math.abs(p - a.y) - Math.abs(q - a.y))[0];
      return ys.sort((p, q) => Math.abs(p - (a.y + b.y) / 2) - Math.abs(q - (a.y + b.y) / 2))[0];
    };
    const drawWires = () => {
      wireGroup.children.slice().forEach(c => {
        wireGroup.remove(c);
        c.geometry && c.geometry.dispose();
      });
      S.picks = S.picks.filter(o => !o.userData.wire);
      flowsByWire.forEach(x => {
        x.f.dispose();
        x.tubeMaterial.dispose();
      });
      flowsByWire.length = 0;
      if (!ctl.panel) return;
      ctl.panel.wires.forEach((w, i) => {
        if (w.color === 'pin' || w.fault) return;
        const pa = termPos[w.a],
          pb = termPos[w.b];
        if (!pa && !pb) return;
        const A = pa || exitPoint(w.a, pb),
          B = pb || exitPoint(w.b, pa);
        const jitter = ((i * 37) % 9) / 9 - 0.5;
        const y = ductY(A, B) + jitter * 0.34;
        const z = DUCT_Z + jitter * 0.22;
        const pts = [
          [A.x, A.y, A.z],
          [A.x, A.y, A.z + 0.28],
          [A.x, A.y + (y > A.y ? 0.3 : -0.3), z],
          [A.x, y, z],
          [B.x, y, z],
          [B.x, B.y + (y > B.y ? 0.3 : -0.3), z],
          [B.x, B.y, B.z + 0.28],
          [B.x, B.y, B.z]
        ];
        // drop consecutive duplicates that confuse the rounding
        const clean = pts.filter(
          (p, j) => !j || Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1], p[2] - pts[j - 1][2]) > 0.02
        );
        const curve = k.route(clean, 0.22);
        // Each conductor gets its own material so its energized glow can follow the live
        // simulator state without changing every wire of the same color.
        const tubeMaterial = wireMat(w.open ? 'cable' : w.color || 'black').clone();
        const tube = k.tube(
          curve,
          w.color === 'cable' ? 0.07 : 0.042,
          tubeMaterial,
          wireGroup
        );
        if (pa) addFerrule(pa, w.color, jitter * 0.12);
        if (pb) addFerrule(pb, w.color, -jitter * 0.12);
        if (w.open) {
          tube.material = tube.material.clone();
          tube.material.transparent = true;
          tube.material.opacity = 0.35;
        }
        tube.userData = { pick: true, wire: i };
        if (!w.fixed || ctl.mode !== 'build') S.picks.push(tube);
        const f = k.flow(curve, {
          color: FLOW_COLORS[w.color] || 0xff8a7a,
          size: 0.05,
          speed: 0.6,
          parent: wireGroup
        });
        flowsByWire.push({ f, w, tubeMaterial });
      });
    };
    ctl.setPanel = p => {
      ctl.panel = p;
      drawWires();
      ctl.sync();
    };
    ctl.redrawWires = drawWires;

    /* ---------- click routing ---------- */
    S.onPick(o => {
      const u = o.userData || {};
      if (u.term) emit('terminal', u.term);
      else if (u.slot) emit('slot', u.slot);
      else if (u.wire !== undefined) emit('wire', u.wire, ctl.panel && ctl.panel.wires[u.wire]);
      else if (u.part) emit('part', u.part);
    });

    /* ---------- live state ---------- */
    const findIn = (id, name) => parts[id] && parts[id].m.getObjectByName(name);
    const setLed = (id, name, col, lit) => {
      const n = findIn(id, name);
      if (!n) return;
      n.traverse(m => {
        if (m.isMesh) {
          m.material.emissive && m.material.emissive.setHex(col);
          m.material.emissiveIntensity = lit ? 3.2 : 0;
        }
      });
    };
    let doorAngle = opts.door === undefined ? 1 : opts.door;
    if (door) door.rotation.y = -1.95 * doorAngle;
    ctl.door = v => (doorAngle = v);
    ctl.sync = () => {
      const p = ctl.panel;
      if (!p) return;
      const st = id => (p.comps[id] ? p.comps[id].s : null);
      const k1 = st('K1'),
        ol = st('OL1'),
        q1 = st('Q1'),
        pm = st('PM1'),
        s1 = st('S1');
      const arm = findIn('K1', 'k_armature');
      if (arm && k1)
        arm.position.y =
          arm.userData.y0 === undefined
            ? ((arm.userData.y0 = arm.position.y), arm.position.y)
            : arm.userData.y0 - (k1.closed ? 0.06 : 0);
      const flag = findIn('OL1', 'ol_tripflag');
      if (flag && ol) flag.visible = !!ol.tripped;
      const dial = findIn('OL1', 'ol_dial');
      if (dial && ol) dial.rotation.z = -((ol.set - 7) / 3) * 2.4 + 1.2;
      const tog = findIn('Q1', 'cb_toggle');
      if (tog && q1) tog.rotation.x = q1.on && !q1.tripped ? -0.45 : q1.tripped ? 0 : 0.45;
      ['F1', 'F2', 'F3'].forEach(f => {
        const w = findIn(f, 'fh_window');
        if (w && st(f)) w.material.color && w.material.color.setHex(st(f).blown ? 0x3a0d0d : 0xe9e2d5);
      });
      if (pm) {
        setLed('PM1', 'pm_led_ok', 0x35e07a, pm.ok);
        setLed('PM1', 'pm_led_fault', 0xff4040, !pm.ok && p.utility.on);
      }
      const pr = st('PR1');
      if (pr) {
        setLed('PR1', 'pr_led_run', 0x35e07a, !!(k1 && k1.closed));
        setLed('PR1', 'pr_led_dry', 0xffd23a, !pr.ok);
      }
      // door lamps: RUN, FAULT (overload or phase), POWER (control power present)
      const ctrl = p.measure('TR1.X1', 'TR1.X2', 'VAC').value > 90;
      const runLit = st('PL1') ? st('PL1').lit : false;
      const faultLit = st('PL2') ? st('PL2').lit : !!(ol && ol.tripped) || !!(pm && !pm.ok && p.utility.on);
      [runLit, faultLit, ctrl].forEach((l, i) => (lamps[i].m.emissiveIntensity = l ? 3.5 : 0));
      if (knob && s1) knob.rotation.z = s1.pos === 'H' ? 0.8 : s1.pos === 'A' ? -0.8 : 0;
      if (handle && q1) handle.rotation.y = q1.on ? 0 : Math.PI / 2;
      // Voltage and current are different states: a live conductor can be energized
      // without carrying motor current. The simulator's motor model provides actual
      // per-phase amps, so only wires on those motor phase nets animate as current flow.
      const motor = p.motor();
      const currentByNet = new Map();
      if (motor && p.sol && motor.s.amps) {
        ['T1', 'T2', 'T3'].forEach((term, i) => {
          const amps = Number(motor.s.amps[i]) || 0;
          currentByNet.set(p.sol.d.find(motor.id + '.' + term), amps);
        });
      }
      flowsByWire.forEach(({ f, w, tubeMaterial }) => {
        const live = !w.open && ['a', 'b'].some(end => {
          const term = w[end];
          const vac = p.measure(term, 'SUP.PE', 'VAC').value || 0;
          return vac > 60;
        });
        const amps = !w.open && p.sol
          ? Math.max(
              currentByNet.get(p.sol.d.find(w.a)) || 0,
              currentByNet.get(p.sol.d.find(w.b)) || 0
            )
          : 0;
        f.level = amps > 0.05 ? Math.min(1, 0.18 + amps / 20) : 0;
        f.speed = 0.45 + Math.min(1.4, amps * 0.08);
        tubeMaterial.emissive.setHex(WIRE_COLORS[w.color] || 0x888888);
        tubeMaterial.emissiveIntensity = live ? 0.22 : 0;
      });
      S.requestRender();
    };
    let acc = 0;
    S.onFrame((dt, t, rdt) => {
      if (door) door.rotation.y = S.damp(door.rotation.y, -1.95 * doorAngle, 4, rdt || 0.016);
      acc += rdt || 0.016;
      if (acc > 0.15) {
        acc = 0;
        ctl.sync();
      }
      void t;
    });

    ctl.mount = mountPart;
    ctl.unmount = unmountPart;
    ctl.parts = parts;
    ctl.focus = which => {
      const v = {
        overview: { az: 0.32, el: 0.1, r: 31, target: [-1, 0, 0] },
        top: { az: 0, el: 0.05, r: 9, target: [0, 5, -0.5] },
        middle: { az: 0, el: 0.05, r: 9, target: [-1.5, 0.4, -0.5] },
        strip: { az: 0, el: 0.06, r: 8, target: [-0.6, -4.4, -0.5] },
        door: { az: 0.9, el: 0.1, r: 16, target: [-4, -2, 4] }
      }[which];
      if (v) S.flyTo(v);
    };
    (opts.mount || []).forEach(mountPart);
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  return { create, WIRE_COLORS };
})();
