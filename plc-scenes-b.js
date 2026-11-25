/* PLC Academy 3D scenes, part B: the scan-cycle theater.
   Field inputs on the left, the PLC in the middle (input image, program, output image), field outputs on
   the right. A glowing packet carries each value through the four phases of a scan. */
(() => {
  const { HEX } = Scenes;
  const util = (Scenes.util = Scenes.util || {});

  /* ---- a compact ladder drawer for in-scene screens (canvas) ---- */
  util.drawProgram = (g, W, H, prog, st = {}) => {
    const L = 50,
      T = 78;
    g.fillStyle = '#07111d';
    g.fillRect(0, 0, W, H);
    const wd = n =>
      n.k === 'ins'
        ? 1
        : n.k === 'series'
          ? n.items.reduce((s, i) => s + wd(i), 0)
          : Math.max(...n.branches.map(wd));
    const ht = n =>
      n.k === 'ins'
        ? 1
        : n.k === 'series'
          ? Math.max(...n.items.map(ht))
          : n.branches.reduce((s, b) => s + ht(b), 0);
    const line = (x1, y1, x2, y2, on) => {
      g.strokeStyle = on ? '#4df0c6' : '#4a5d78';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    };
    const wMax = Math.max(...prog.rungs.map(r => wd(r.root)));
    const CW = Math.min(250, (W - 2 * L - 40) / wMax);
    const totalRows = prog.rungs.reduce((n, r) => n + ht(r.root), 0);
    const RH = Math.min(150, (H - T - 30 - 64 * prog.rungs.length) / totalRows);
    const Rx = L + wMax * CW + 26;
    let y = T;
    prog.rungs.forEach((r, ri) => {
      const solved = ri < (st.revealed === undefined ? 99 : st.revealed);
      const f = solved && st.flows ? st.flows[ri] : null;
      const mem = solved ? st.mem || {} : st.prev || st.mem || {};
      const on = id => !!(f && f[id] && f[id].o);
      const rows = ht(r.root);
      g.fillStyle = '#9db4d0';
      g.font = 'italic 28px "Segoe UI", sans-serif';
      g.textAlign = 'left';
      if (r.comment) g.fillText(r.comment.length > 54 ? r.comment.slice(0, 52) + '…' : r.comment, L, y - 22);
      // pad the rung so outputs sit at the right edge
      const rootItems = r.root.items;
      const draw = (n, x, yy) => {
        const mid = yy + RH / 2;
        if (n.k === 'series') {
          let xx = x;
          n.items.forEach(i => {
            draw(i, xx, yy);
            xx += wd(i) * CW;
          });
          return;
        }
        if (n.k === 'par') {
          const w = wd(n) * CW;
          let y2 = yy;
          const ms = [];
          n.branches.forEach(b => {
            ms.push(y2 + RH / 2);
            let xx = x;
            b.items.forEach(i => {
              draw(i, xx, y2);
              xx += wd(i) * CW;
            });
            if (xx < x + w) line(xx, y2 + RH / 2, x + w, y2 + RH / 2, on(b.id));
            y2 += ht(b) * RH;
          });
          line(x, ms[0], x, ms[ms.length - 1], !!(f && f[n.id] && f[n.id].i));
          line(x + w, ms[0], x + w, ms[ms.length - 1], on(n.id));
          return;
        }
        const cx = x + CW / 2,
          a = n.args[0],
          fi = f && f[n.id];
        const coil = n.op === 'OTE' || n.op === 'OTL' || n.op === 'OTU';
        const half = coil ? 22 : 15;
        line(x, mid, cx - half, mid, !!(fi && fi.i));
        line(cx + half, mid, x + CW, mid, !!(fi && fi.o));
        const bit = !!mem[a];
        const lit = n.op === 'XIO' ? !bit : bit;
        g.strokeStyle = lit ? (coil ? '#ffd166' : '#4df0c6') : '#9db4d0';
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        if (coil) {
          // "(" then ")": circle arcs whose outer edges sit at cx-18 and cx+18
          g.arc(cx + 4, mid, 22, Math.PI * 0.6, Math.PI * 1.4);
          g.moveTo(cx - 4 + Math.cos(-Math.PI * 0.4) * 22, mid + Math.sin(-Math.PI * 0.4) * 22);
          g.arc(cx - 4, mid, 22, -Math.PI * 0.4, Math.PI * 0.4);
        } else {
          g.moveTo(cx - 13, mid - 22);
          g.lineTo(cx - 13, mid + 22);
          g.moveTo(cx + 13, mid - 22);
          g.lineTo(cx + 13, mid + 22);
          if (n.op === 'XIO') {
            g.moveTo(cx - 20, mid + 20);
            g.lineTo(cx + 20, mid - 20);
          }
        }
        g.stroke();
        g.lineCap = 'butt';
        g.textAlign = 'center';
        g.fillStyle = '#eaf6ff';
        g.font = '700 32px "Segoe UI", sans-serif';
        g.fillText(a, cx, mid - 40);
        g.fillStyle = lit ? '#4df0c6' : '#8aa0bd';
        g.font = '700 28px Consolas, monospace';
        g.fillText(bit ? '1' : '0', cx, mid + 56);
      };
      // power-in stub, items, wire to right rail
      line(L - 4, y + RH / 2, L, y + RH / 2, true);
      let x = L;
      const outsFrom = rootItems.findIndex(i => PLCEngine.OUTPUT_OPS.has(i.op));
      const cut = outsFrom < 0 ? rootItems.length : outsFrom;
      rootItems.slice(0, cut).forEach(i => {
        draw(i, x, y);
        x += wd(i) * CW;
      });
      const wo = rootItems.slice(cut).reduce((s, i) => s + wd(i), 0);
      const xo = L + (wMax - wo) * CW;
      if (xo > x)
        line(
          x,
          y + RH / 2,
          xo,
          y + RH / 2,
          !!(f && cut > 0 && f[rootItems[cut - 1].id] && f[rootItems[cut - 1].id].o)
        );
      x = xo;
      rootItems.slice(cut).forEach(i => {
        draw(i, x, y);
        x += wd(i) * CW;
      });
      line(x, y + RH / 2, Rx, y + RH / 2, on(r.root.id));
      y += rows * RH + 64;
    });
    g.strokeStyle = '#cfe0f2';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(L, T - 14);
    g.lineTo(L, y - 56);
    g.moveTo(Rx, T - 14);
    g.lineTo(Rx, y - 56);
    g.stroke();
  };

  /* ================================================================== */
  /*  SCAN THEATER                                                       */
  /* ================================================================== */
  const SCAN_SRC = `// Seal-in: START latches the motor on. STOP is wired normally closed.
[XIC(START) | XIC(MOTOR)] XIC(STOP) OTE(MOTOR)
// The lamp warns when the motor runs and a box sits at the sensor.
XIC(MOTOR) XIC(SENSOR) OTE(LAMP)`;
  const PHASES = ['read', 'solve', 'write', 'house'];
  const PHASE_TEXT = {
    read: [
      '1  READ INPUTS',
      'The CPU freezes a copy of every input terminal into the input image table. Changes after this moment are not seen until the next scan.'
    ],
    solve: [
      '2  SOLVE THE PROGRAM',
      'The CPU runs the ladder logic rung by rung, top to bottom, using only the frozen copy. Results go into the output image table.'
    ],
    write: [
      '3  WRITE OUTPUTS',
      'The output image table is copied to the real output terminals. Only now does the motor or lamp change.'
    ],
    house: [
      '4  HOUSEKEEPING',
      'Communications, diagnostics and the watchdog timer. Then the whole loop starts again.'
    ]
  };

  async function scan(host) {
    const S = await Gfx3D.stage(host, {
      label:
        '3D theater of one PLC scan: field inputs on the left, input image table, ladder program and output image table in the middle, motor and lamp on the right',
      cam: { az: 0.14, el: 0.4, r: 17, target: [0, 1.8, 0.4] },
      min: 7,
      max: 32,
      floorSize: 16
    });
    if (!S) return null;
    const THREE = S.THREE,
      k = S.k;
    const prog = PLCEngine.parse(SCAN_SRC);
    const IO = { inputs: ['START', 'STOP', 'SENSOR'], outputs: ['MOTOR', 'LAMP'] };
    const rt = new PLCEngine.Runtime(prog, IO);
    const ctl = {
      S,
      prog,
      rt,
      mode: 'run',
      phase: 'house',
      scans: 0,
      dev: { START: false, STOP: false, SENSOR: false }, // pressed / blocked
      handlers: [],
      source: SCAN_SRC
    };
    const emit = () => ctl.handlers.forEach(h => h(ctl.state()));
    ctl.onState = fn => ctl.handlers.push(fn);

    /* ----- platform and plates ----- */
    k.rbox(12.6, 0.5, 6.4, 0.3, k.mat(0x273245, { m: 0.4, r: 0.45 }), [0, 0.25, 0]);
    k.rbox(12.0, 0.08, 5.8, 0.25, k.mat(0x0f1724, { m: 0.2, r: 0.5 }), [0, 0.54, 0]);
    k.label('PLC', { pos: [0, 5.6, -2.8], h: 0.7, fs: 34 });
    const plate = (x, w, color, title) => {
      const g = k.group([x, 0.58, 0]);
      k.rbox(w, 0.1, 5.2, 0.2, k.mat(color, { m: 0.3, r: 0.4, a: 0.9 }), [0, 0.05, 0], g);
      k.label(title, { pos: [0, 0.12, 3.2], parent: g, h: 0.46, fs: 24 });
      return g;
    };
    plate(-3.9, 2.8, 0x16445c, 'INPUT IMAGE');
    plate(0.1, 5.8, 0x2c2a52, 'PROGRAM');
    plate(4.2, 2.8, 0x4f3a18, 'OUTPUT IMAGE');

    /* ----- image-table cells ----- */
    const cells = {};
    const cell = (name, x, z, color) => {
      const g = k.group([x, 0.9, z]);
      k.rbox(1.8, 0.55, 1.5, 0.08, k.mat(0x1c2535, { m: 0.3, r: 0.4 }), [0, 0.12, 0], g);
      const scr = k.screen(1.6, 0.9, 256);
      scr.rotation.x = -Math.PI / 2;
      scr.position.set(0, 0.42, 0);
      g.add(scr);
      const c = { g, scr, name, color, val: false, glow: k.glow(color, 2.1, [0, 0.8, 0], g) };
      c.glow.visible = false;
      c.draw = () => {
        scr.userData.draw((ctx, w, h) => {
          ctx.fillStyle = c.val ? '#0f4a3a' : '#0c1522';
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = c.val ? '#4df0c6' : '#3b4c66';
          ctx.lineWidth = 6;
          ctx.strokeRect(3, 3, w - 6, h - 6);
          ctx.fillStyle = '#eaf6ff';
          ctx.font = `700 ${h * 0.3}px "Segoe UI", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(name, w / 2, h * 0.38);
          ctx.fillStyle = c.val ? '#4df0c6' : '#8aa0bd';
          ctx.font = `700 ${h * 0.42}px Consolas, monospace`;
          ctx.fillText(c.val ? '1' : '0', w / 2, h * 0.84);
        });
      };
      c.set = v => {
        c.val = !!v;
        c.glow.visible = c.val;
        c.draw();
      };
      c.draw();
      cells[name] = c;
      return c;
    };
    cell('START', -3.9, 1.9, HEX.green);
    cell('STOP', -3.9, 0, HEX.red);
    cell('SENSOR', -3.9, -1.9, HEX.amber);
    cell('MOTOR', 4.2, 1.2, HEX.blue);
    cell('LAMP', 4.2, -1.2, HEX.amber);

    /* ----- program screen ----- */
    const pscr = k.screen(7.2, 4.4, 1024);
    const pg = k.group([0.1, 3.5, -2.7]);
    pg.rotation.x = -0.12;
    pg.add(pscr);
    k.box(7.5, 4.7, 0.14, k.mat(0x0c1320, { m: 0.5, r: 0.3 }), [0, 0, -0.09], pg);
    k.box(0.2, 1.9, 0.2, k.mat(0x4a566b, { m: 0.6, r: 0.4 }), [0, -3.0, -0.12], pg);
    const beam = k.box(
      7.3,
      0.08,
      0.05,
      k.mat(0xffe08a, { e: 0xffd166, ei: 2.5, unique: true, m: 0, r: 0.2 }),
      [0, 1.9, 0.08],
      pg
    );
    beam.castShadow = false;
    beam.visible = false;
    const beamGlow = k.glow(0xffd166, 1.6, [0, 1.9, 0.2], pg);
    beamGlow.visible = false;

    /* ----- field devices ----- */
    const devs = {};
    const stale = {};
    const base = (g, color) => {
      k.cyl(0.62, 0.7, 0.5, k.mat(0x4a566b, { m: 0.5, r: 0.4 }), [0, 0.25, 0], g, 36);
      return k.cyl(
        0.42,
        0.44,
        0.22,
        k.mat(color, { m: 0.1, r: 0.35, e: color, ei: 0.35, unique: true }),
        [0, 0.6, 0],
        g,
        32
      );
    };
    const mkDev = (name, z, color, title) => {
      const g = k.group([-7.2, 0, z]);
      let cap = null;
      if (name === 'SENSOR') {
        k.cyl(0.62, 0.7, 0.5, k.mat(0x4a566b, { m: 0.5, r: 0.4 }), [0, 0.25, 0], g, 36);
        k.cyl(0.3, 0.3, 0.9, k.mat(0x35506b, { m: 0.6, r: 0.3 }), [0, 0.95, 0], g, 24);
        const eye = k.led(HEX.red, [0.32, 1.1, 0], g, 0.09);
        const crate = k.box(
          0.9,
          0.7,
          0.9,
          k.mat(0xb98a54, { m: 0, r: 0.8, unique: true }),
          [-1.4, 0.95, 0],
          g
        );
        crate.visible = false;
        devs[name] = { g, cap: null, eye, crate };
      } else {
        cap = base(g, color);
        devs[name] = { g, cap };
      }
      k.label(title, { pos: [0, 1.9, 0], parent: g, h: 0.5, fs: 22 });
      S.pickable(g, { dev: name });
      const st = k.label('changed!\nPLC has not\nseen it yet', {
        pos: [0, 3.1, 0],
        parent: g,
        h: 0.9,
        fs: 18,
        bg: 'rgba(90,50,8,.92)',
        border: '#ffb454',
        color: '#ffe7c2'
      });
      st.visible = false;
      stale[name] = st;
      return devs[name];
    };
    mkDev('START', 2.3, HEX.green, 'START button\n(click)');
    mkDev('STOP', 0, HEX.red, 'STOP button\n(click)');
    mkDev('SENSOR', -2.3, HEX.amber, 'Box sensor\n(click)');
    // output devices
    const motor = k.group([7.4, 0, 1.2]);
    k.cyl(0.75, 0.75, 1.6, k.mat(0x2b5f9e, { m: 0.55, r: 0.35 }), [0, 0.95, 0], motor, 40).rotation.z =
      Math.PI / 2;
    for (let i = 0; i < 9; i++) {
      const f = k.box(1.5, 0.08, 0.2, k.mat(0x24518a, { m: 0.5, r: 0.4 }), [0, 0.95, 0], motor);
      f.rotation.x = (i * Math.PI) / 9 + 0.1;
    }
    k.box(1.8, 0.2, 1.7, k.mat(0x3a475c, { m: 0.5, r: 0.5 }), [0, 0.12, 0], motor);
    const shaft = k.group([0.95, 0.95, 0], motor);
    k.cyl(0.12, 0.12, 0.7, k.mat(0xcfd6e2, { m: 0.9, r: 0.2 }), [0.25, 0, 0], shaft, 16).rotation.z =
      Math.PI / 2;
    const fan = k.group([0.75, 0, 0], shaft);
    for (let i = 0; i < 4; i++) {
      const pv = new THREE.Group();
      pv.rotation.x = (i * Math.PI) / 2;
      fan.add(pv);
      k.box(0.06, 0.8, 0.22, k.mat(0xffc94d, { m: 0.3, r: 0.4 }), [0, 0.4, 0], pv);
    }
    k.label('MOTOR', { pos: [0, 2.2, 0], parent: motor, h: 0.5, fs: 24 });
    const lamp = k.group([7.4, 0, -1.2]);
    k.cyl(0.62, 0.7, 0.5, k.mat(0x4a566b, { m: 0.5, r: 0.4 }), [0, 0.25, 0], lamp, 36);
    const bulbMat = k.mat(0xffe9a6, { m: 0, r: 0.2, e: 0xffc94d, ei: 0, unique: true });
    k.sphere(0.5, bulbMat, [0, 1.0, 0], lamp);
    const bulbGlow = k.glow(0xffc94d, 3.8, [0, 1.0, 0], lamp);
    bulbGlow.visible = false;
    const bulbLight = new THREE.PointLight(0xffc94d, 0, 10, 2);
    bulbLight.position.set(0, 1.3, 0.4);
    lamp.add(bulbLight);
    k.label('LAMP', { pos: [0, 2.0, 0], parent: lamp, h: 0.5, fs: 24 });
    const outState = { MOTOR: false, LAMP: false };

    /* ----- wires and flow ----- */
    const wires = {};
    const wire = (name, from, to, col) => {
      const c = k.route([from, [from[0] + (to[0] - from[0]) * 0.5, from[1], from[2]], to], 0.4);
      k.tube(c, 0.045, k.mat(col, { m: 0.2, r: 0.6 }));
      wires[name] = { curve: c, flow: k.flow(c, { color: 0xffe08a, size: 0.07, speed: 0.7 }) };
    };
    wire('START', [-6.55, 0.25, 2.3], [-4.8, 0.7, 1.9], HEX.green);
    wire('STOP', [-6.55, 0.25, 0], [-4.8, 0.7, 0], HEX.red);
    wire('SENSOR', [-6.55, 0.25, -2.3], [-4.8, 0.7, -1.9], HEX.amber);
    wire('MOTOR', [5.2, 0.7, 1.2], [6.6, 0.25, 1.2], HEX.blue);
    wire('LAMP', [5.2, 0.7, -1.2], [6.6, 0.25, -1.2], HEX.amber);

    /* ----- scan clock on the floor ----- */
    const clock = k.group([0, 0.02, 5.3]);
    const arcs = {};
    const cols = { read: 0x39d6b0, solve: 0xffc94d, write: 0xff8a4c, house: 0x8f9bb3 };
    // four quarters laid out clockwise from the top: read, solve, write, housekeeping
    PHASES.forEach((p, i) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(
          1.1,
          1.65,
          28,
          1,
          Math.PI / 2 - (i + 1) * (Math.PI / 2) + 0.06,
          Math.PI / 2 - 0.12
        ),
        new THREE.MeshBasicMaterial({
          color: cols[p],
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
          toneMapped: false
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      clock.add(ring);
      arcs[p] = ring;
    });
    const needlePivot = new THREE.Group();
    clock.add(needlePivot);
    k.box(
      0.08,
      0.05,
      1.7,
      k.mat(0xffffff, { e: 0xffffff, ei: 1.5, unique: true }),
      [0, 0.06, -0.85],
      needlePivot
    );
    const counterScr = k.screen(1.8, 0.7, 256);
    counterScr.rotation.x = -Math.PI / 2;
    counterScr.position.set(0, 0.03, 0);
    clock.add(counterScr);
    const lblPos = {
      read: [2.7, 0.3, -1.0],
      solve: [2.7, 0.3, 1.0],
      write: [-2.7, 0.3, 1.0],
      house: [-2.7, 0.3, -1.0]
    };
    const lblTxt = { read: '1 READ', solve: '2 SOLVE', write: '3 WRITE', house: '4 HOUSEKEEP' };
    PHASES.forEach(p =>
      k.label(lblTxt[p], {
        pos: lblPos[p],
        parent: clock,
        h: 0.36,
        fs: 22,
        color: '#' + cols[p].toString(16).padStart(6, '0')
      })
    );
    const drawCounter = () =>
      counterScr.userData.draw((g, w, h) => {
        g.fillStyle = '#06101b';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#7dffcb';
        g.font = `700 ${h * 0.5}px Consolas, monospace`;
        g.textAlign = 'center';
        g.fillText('SCAN ' + ctl.scans, w / 2, h * 0.65);
      });

    /* ----- packets ----- */
    const packets = [];
    const pktGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const sendPacket = (curve, val, dur, done, rev) => {
      const m = new THREE.Mesh(
        pktGeo,
        new THREE.MeshBasicMaterial({ color: val ? 0x4df0c6 : 0x6c7f9d, toneMapped: false })
      );
      S.scene.add(m);
      const gl = k.glow(val ? 0x4df0c6 : 0x6c7f9d, 1.1, [0, 0, 0], m);
      gl.visible = !!val;
      packets.push({ m, curve, t: 0, dur, done, rev: !!rev });
    };
    const feed = (dt, spd) => {
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        p.t += dt / p.dur;
        const u = Math.min(p.t, 1);
        p.curve.getPointAt(p.rev ? 1 - u : u, p.m.position);
        p.m.rotation.y += dt * 4;
        void spd;
        if (p.t >= 1) {
          S.scene.remove(p.m);
          p.m.material.dispose();
          packets.splice(i, 1);
          p.done && p.done();
        }
      }
    };

    /* ----- the scan state machine ----- */
    const DUR = { read: 1.7, solve: 2.4, write: 1.7, house: 1.1 };
    let t0 = 0,
      snap = { START: false, STOP: true, SENSOR: false },
      result = null,
      prevMem = {},
      revealed = 0,
      waiting = false,
      lastMotor = false;
    const term = () => ({ START: ctl.dev.START, STOP: !ctl.dev.STOP, SENSOR: ctl.dev.SENSOR });
    const redrawProgram = () =>
      pscr.userData.draw((g, w, h) => {
        util.drawProgram(g, w, h, prog, {
          flows: result && result.flows,
          mem: rt.mem,
          prev: prevMem,
          revealed
        });
      });
    redrawProgram();
    drawCounter();
    Object.values(cells).forEach(c => c.draw());

    const enter = p => {
      ctl.phase = p;
      t0 = S.time;
      waiting = false;
      if (p === 'read') {
        snap = term();
        ['START', 'STOP', 'SENSOR'].forEach(n =>
          sendPacket(wires[n].curve, snap[n], DUR.read * 0.8, () => cells[n].set(snap[n]))
        );
        revealed = 0;
        prevMem = Object.assign({}, rt.mem);
        // the previous scan's results stay on screen until this scan solves them
      } else if (p === 'solve') {
        prevMem = Object.assign({}, rt.mem);
        result = rt.scan(snap, 20);
        revealed = 0;
        redrawProgram();
        beam.visible = beamGlow.visible = true;
      } else if (p === 'write') {
        beam.visible = beamGlow.visible = false;
        ['MOTOR', 'LAMP'].forEach(n => {
          const v = !!result.outputs[n];
          sendPacket(wires[n].curve, v, DUR.write * 0.8, () => (outState[n] = v));
        });
      } else if (p === 'house') {
        ctl.scans++;
        drawCounter();
      }
      emit();
    };
    const next = () => enter(PHASES[(PHASES.indexOf(ctl.phase) + 1) % 4]);
    ctl.step = () => {
      if (waiting) next();
    };
    ctl.setMode = m => {
      ctl.mode = m;
      if (m === 'run' && waiting) next();
      emit();
    };
    ctl.setSpeed = v => (S.speed = v);
    ctl.toggle = name => {
      ctl.dev[name] = !ctl.dev[name];
      emit();
    };
    ctl.reset = () => {
      rt.reset();
      Object.keys(ctl.dev).forEach(n => (ctl.dev[n] = false));
      Object.values(cells).forEach(c => c.set(false));
      Object.keys(outState).forEach(n => (outState[n] = false));
      result = null;
      prevMem = {};
      revealed = 0;
      ctl.scans = 0;
      packets.splice(0).forEach(p => S.scene.remove(p.m));
      drawCounter();
      redrawProgram();
      enter('read');
    };
    ctl.focus = which => {
      const v = {
        overview: { az: 0.14, el: 0.4, r: 17, target: [0, 1.8, 0.4] },
        inputs: { az: 0.7, el: 0.35, r: 10, target: [-5.4, 1, 0.4] },
        program: { az: 0, el: 0.15, r: 11, target: [0.1, 3.2, -1.5] },
        outputs: { az: -0.7, el: 0.35, r: 10, target: [5.6, 1, 0] }
      }[which];
      if (v) S.flyTo(v);
    };
    ctl.state = () => ({
      phase: ctl.phase,
      phaseTitle: PHASE_TEXT[ctl.phase][0],
      phaseText: PHASE_TEXT[ctl.phase][1],
      scans: ctl.scans,
      mode: ctl.mode,
      waiting,
      dev: Object.assign({}, ctl.dev),
      terminals: term(),
      snapshot: Object.assign({}, snap),
      outputs: Object.assign({}, outState),
      stale: ['START', 'STOP', 'SENSOR'].filter(n => ctl.phase !== 'read' && term()[n] !== snap[n])
    });
    S.onPick(obj => {
      if (obj.userData.dev) ctl.toggle(obj.userData.dev);
    });

    let fanA = 0,
      fanSpd = 0,
      lastChanged = '';
    S.onFrame((dt, t) => {
      // devices follow what the learner pressed
      const d = devs;
      if (d.START.cap)
        d.START.cap.position.y = S.damp(d.START.cap.position.y, ctl.dev.START ? 0.5 : 0.6, 18, dt || 0.016);
      if (d.STOP.cap)
        d.STOP.cap.position.y = S.damp(d.STOP.cap.position.y, ctl.dev.STOP ? 0.5 : 0.6, 18, dt || 0.016);
      d.SENSOR.crate.visible = ctl.dev.SENSOR;
      d.SENSOR.eye.set(ctl.dev.SENSOR);
      // field wires glow while their terminal is on
      const tm = term();
      wires.START.flow.level = tm.START ? 1 : 0;
      wires.STOP.flow.level = tm.STOP ? 1 : 0;
      wires.SENSOR.flow.level = tm.SENSOR ? 1 : 0;
      wires.MOTOR.flow.level = outState.MOTOR ? 1 : 0;
      wires.LAMP.flow.level = outState.LAMP ? 1 : 0;
      // stale-input warnings
      const stl = ctl.state().stale;
      Object.keys(stale).forEach(n => (stale[n].visible = S.labelsOn && stl.includes(n)));
      const key = stl.join();
      if (key !== lastChanged) {
        lastChanged = key;
        emit();
      }
      // outputs
      fanSpd = S.damp(fanSpd, outState.MOTOR ? 9 : 0, 2.2, dt || 0.016);
      fanA += fanSpd * (dt || 0);
      fan.rotation.x = fanA;
      bulbMat.emissiveIntensity = S.damp(bulbMat.emissiveIntensity, outState.LAMP ? 2.6 : 0, 10, dt || 0.016);
      bulbGlow.visible = outState.LAMP;
      bulbLight.intensity = S.damp(bulbLight.intensity, outState.LAMP ? 28 : 0, 10, dt || 0.016);
      lastMotor = outState.MOTOR;
      feed(dt, 1);
      // scan state machine
      const el = S.time - t0,
        dur = DUR[ctl.phase];
      const frac = Math.min(el / dur, 1);
      Object.entries(arcs).forEach(([p, m]) => (m.material.opacity = p === ctl.phase ? 0.95 : 0.22));
      const idx = PHASES.indexOf(ctl.phase);
      needlePivot.rotation.y = -((idx + frac) * Math.PI) / 2;
      if (ctl.phase === 'solve') {
        const rows = prog.rungs.length;
        const rev = Math.min(rows, Math.floor(frac * (rows + 0.4)));
        beam.position.y = 1.95 - frac * 3.9;
        beamGlow.position.y = beam.position.y;
        if (rev !== revealed) {
          revealed = rev;
          redrawProgram();
          // output image cells update as the rungs that drive them are solved
          prog.rungs.forEach((r, i) => {
            if (i < revealed) {
              const out = r.root.items[r.root.items.length - 1];
              if (out && out.args) cells[out.args[0]].set(rt.mem[out.args[0]]);
            }
          });
        }
      }
      if (frac >= 1 && !waiting) {
        if (ctl.phase === 'solve') {
          revealed = prog.rungs.length;
          redrawProgram();
          prog.rungs.forEach(r => {
            const out = r.root.items[r.root.items.length - 1];
            cells[out.args[0]].set(rt.mem[out.args[0]]);
          });
        }
        if (ctl.mode === 'step') {
          waiting = true;
          emit();
        } else next();
      }
    });
    enter('read');
    ctl.dispose = () => S.dispose();
    return ctl;
  }
  Scenes.scan = scan;
})();
