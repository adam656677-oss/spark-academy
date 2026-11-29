/* Well station panel simulator: a reduced-voltage autotransformer (Korndorfer, closed transition) starter
   for a large three-phase well motor, with the control circuit, timers, phase monitor, overload, and the
   chemical feed pumps that may only run while the well runs.

   Sequence (as in the cabinet it is modelled on):
     call -> 1S closes (joins the three autotransformer winding ends: the star point)
          -> a 1S auxiliary contact closes 2S (line to the autotransformer: the motor gets the tap voltage)
          -> the transition timer (TR-2) times out at about 85-90 % speed
          -> 1S opens (the autotransformer now acts as a series reactor: the motor is never disconnected)
          -> RUN closes (full voltage), and a RUN auxiliary contact drops 2S.
   Line current on the tap is tap^2 x locked-rotor current; motor current is tap x LRA; torque is tap^2.
   A backspin timer (TR-1) blocks a restart while the water column runs back down and spins the pump
   backwards. The chlorinator timer (TR-3) starts the chemical pumps only after the well has run a while.

   Everything here is a teaching model. Numbers are typical, not taken from any one nameplate. */
const StationSim = (() => {
  const FLA = 240; // motor full-load amps (about 200 hp at 460 V)
  const LRA = 6; // locked-rotor current, per unit of FLA
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const DEFAULTS = () => ({
    t: 0,
    tap: 0.65,
    util: { on: true, lost: -1, volts: 480 },
    q0: { on: true, tripped: false, locked: false }, // 400 A main breaker (door-operated)
    q1: { on: true, tripped: false }, // motor circuit breaker
    fuse: { F1: false, F2: false, F3: false }, // true = blown. F1/F2 CPT primary, F3 secondary
    hoa: 'A',
    remote: true, // the call from telemetry (pressure or reservoir level)
    clock: { ok: true, window: true }, // 7-day clock enables AUTO
    pm: { ok: true, why: '', delay: 0, contact: true }, // phase monitor
    tr1: { set: 180, remain: 0, failed: false }, // backspin lockout, seconds
    tr2: { set: 8, el: 0, failed: false }, // transition timer
    tr3: { set: 30, el: 0 }, // chlorinator / chemical feed delay after the well is proven running
    k: { S1: false, S2: false, RN: false },
    cmd: { S1: false, S2: false, RN: false },
    coilOpen: { S1: false, S2: false, RN: false },
    ol: { heat: 0, tripped: false, set: FLA },
    at: { temp: 0, thermo: false },
    motor: { speed: 0, vpu: 0, ipu: 0, amps: [0, 0, 0], insulation: 500, wasRunning: false },
    line: { amps: [0, 0, 0] },
    lugB: false, // loose lug on phase B (RN load side): heat and current unbalance
    lugTemp: 0,
    chem: { jumper: false, mmpTripped: false, stalled: false, fl: false, cl: false, mcb1: true, mcb2: true },
    seq: 'Stopped',
    events: [],
    fault: null
  });

  class Station {
    constructor() {
      Object.assign(this, DEFAULTS());
    }
    log(msg) {
      this.events.push({ t: this.t, msg });
      if (this.events.length > 60) this.events.shift();
    }
    /* ---------------- power ---------------- */
    phases() {
      // phase present on the line side of Q0
      return [0, 1, 2].map(i => this.util.on && this.util.lost !== i);
    }
    q0Closed() {
      return this.q0.on && !this.q0.tripped;
    }
    q1Closed() {
      return this.q0Closed() && this.q1.on && !this.q1.tripped;
    }
    bus() {
      // phases present after Q0
      const p = this.phases();
      return this.q0Closed() ? p : [false, false, false];
    }
    motorBus() {
      const p = this.bus();
      return this.q1.on && !this.q1.tripped ? p : [false, false, false];
    }
    cptPrimary() {
      const b = this.bus();
      return b[0] && b[1] && !this.fuse.F1 && !this.fuse.F2;
    }
    control() {
      return this.cptPrimary() && !this.fuse.F3; // 120 V control power after F3
    }
    clockOut() {
      return this.control() && this.clock.ok && this.clock.window;
    }
    request() {
      if (this.hoa === 'H') return true;
      if (this.hoa === 'A') return this.remote && this.clockOut();
      return false;
    }
    /* the series permissive chain, in wiring order, for the meter and the status card */
    chain() {
      const c = this.control();
      return [
        ['F3', 'control fuse F3', !this.fuse.F3 && this.cptPrimary()],
        ['HOA', 'HOA switch / call', this.request()],
        ['PM', 'phase monitor contact', this.pm.contact],
        ['OL', 'motor overload 95-96', !this.ol.tripped],
        ['ATT', 'autotransformer thermal switch', !this.at.thermo],
        ['TR1', 'backspin timer contact', this.tr1.remain <= 0 && !this.tr1.failed],
        ['Q1', 'Q1 auxiliary (breaker closed)', this.q1Closed()]
      ].map(([id, name, ok]) => ({ id, name, ok, live: c }));
    }
    permissive() {
      return this.control() && this.chain().every(x => x.ok);
    }
    /* ---------------- one step ---------------- */
    step(dt) {
      this.t += dt;
      const b = this.bus();
      const ctl = this.control();
      // phase monitor: loss, voltage (±10 %), reversal; contact closes 2 s after healthy
      let why = '';
      if (!b[0] || !b[1] || !b[2]) why = 'phase loss';
      else if (this.util.volts < 432 || this.util.volts > 528) why = 'voltage out of range';
      else if (this.util.reversed) why = 'phase reversal';
      if (!this.q0Closed()) why = 'no power';
      this.pm.ok = !why && ctl;
      this.pm.why = why;
      if (this.pm.ok) this.pm.delay = Math.min(2, this.pm.delay + dt);
      else this.pm.delay = 0;
      const pmWas = this.pm.contact;
      this.pm.contact = this.pm.ok && this.pm.delay >= 2;
      if (pmWas && !this.pm.contact && why) this.log('Phase monitor opened: ' + why);

      // backspin lockout counts down only with control power (the timer needs it)
      if (this.tr1.remain > 0 && ctl) this.tr1.remain = Math.max(0, this.tr1.remain - dt);

      const go = this.permissive();
      const running = this.k.S2 || this.k.RN;
      // command logic (what the control circuit asks each coil to do)
      if (!go) {
        this.cmd = { S1: false, S2: false, RN: false };
        this.tr2.el = 0;
      } else {
        const done = !this.tr2.failed && this.tr2.el >= this.tr2.set;
        const S1 = !done && !this.k.RN && !this.cmd.RN;
        const S2 = (this.k.S1 || this.k.S2) && !this.k.RN;
        const RN = (done && !this.k.S1) || this.k.RN;
        this.cmd = { S1, S2, RN };
        if (this.k.S2 && !this.k.RN) this.tr2.el += dt;
      }
      // contactors follow their coils unless the coil is open-circuit
      ['S1', 'S2', 'RN'].forEach(id => {
        const want = this.cmd[id] && ctl && !this.coilOpen[id];
        if (want !== this.k[id]) {
          this.k[id] = want;
          if (want) this.log((id === 'S1' ? '1S' : id === 'S2' ? '2S' : 'RUN') + ' closed');
        }
      });
      if (running && !this.k.S2 && !this.k.RN) {
        // just stopped: start the backspin lockout
        this.tr1.remain = this.tr1.set;
        this.log('Motor stopped: backspin timer started (' + this.tr1.set + ' s)');
      }

      // motor terminal voltage (per unit) and connection
      const mb = this.motorBus();
      const nPh = mb.filter(Boolean).length;
      let v = 0;
      let conn = 'off';
      if (this.k.RN) ((v = 1), (conn = 'run'));
      else if (this.k.S2 && this.k.S1) ((v = this.tap), (conn = 'tap'));
      else if (this.k.S2) ((v = 0.72), (conn = 'reactor'));
      if (nPh < 3) v = nPh === 2 && conn !== 'off' ? v * 0.5 : 0; // single-phasing: no rotating field to start
      if (!this.q1Closed()) v = 0;
      // ground fault: Q1 trips the moment the motor circuit is energized
      if (v > 0 && this.motor.insulation < 1) {
        this.q1.tripped = true;
        this.log('Q1 tripped: ground fault in the motor circuit');
        v = 0;
      }
      this.motor.vpu = v;
      this.conn = conn;

      // mechanics: Kloss torque curve, pump load ~ speed^2, water column backspin after stopping
      const s = this.motor.speed;
      const slip = clamp(1 - s, 0.001, 2);
      const sk = 0.12,
        tmax = 2.4;
      let torque = v > 0 ? ((v * v * 2 * tmax) / (sk / slip + slip / sk)) * (nPh === 3 ? 1 : 0.4) : 0;
      let load = s >= 0 ? 0.05 + 0.75 * s * s : 0;
      if (v === 0) {
        // coasting, then the water column drains back through the bowls and spins the pump backwards
        if (this.motor.wasRunning && !this.stopT) this.stopT = this.t;
        const since = this.stopT ? this.t - this.stopT : 1e9;
        const target = since < 6 ? 0 : since < 45 ? -0.3 : 0;
        this.motor.speed += (target - s) * Math.min(1, dt * (since < 6 ? 0.7 : 0.12));
        if (since >= 45 && Math.abs(this.motor.speed) < 0.005) {
          this.motor.speed = 0;
          this.motor.wasRunning = false;
          this.stopT = 0;
        }
      } else {
        this.stopT = 0;
        this.motor.speed = clamp(s + ((torque - load) / 1.2) * dt, -0.3, 0.995);
        if (s > 0.5) this.motor.wasRunning = true;
      }
      // current: simple equivalent circuit (R2 = 0.02, X = 0.16 per unit, 0.3 magnetizing)
      const sl = clamp(1 - this.motor.speed, 0.005, 1.4);
      const z = Math.hypot(0.02 / sl + 0.02, 0.16);
      let ipu = v > 0 ? v * Math.hypot(1 / z, 0.3) : 0;
      ipu = Math.min(ipu, v * LRA * 1.02);
      if (nPh < 3 && v > 0) ipu *= 1.6;
      this.motor.ipu = ipu;
      const unb = this.lugB ? [1.045, 0.905, 1.05] : [1.008, 0.995, 0.997];
      this.motor.amps = unb.map((f, i) => (mb[i] && v > 0 ? ipu * FLA * f : 0));
      // line current: tap^2 of what the motor would take at full voltage (tap x the motor current)
      const lineF = conn === 'tap' ? this.tap : 1;
      this.line.amps = this.motor.amps.map(a => a * lineF + (conn === 'tap' ? 6 : 0) * (a > 0));

      // overload (Class 10 style) on motor current
      const m = ipu * (FLA / this.ol.set);
      this.ol.heat = Math.max(0, this.ol.heat + (m * m - 1.15 * 1.15) * dt);
      if (!this.ol.tripped && this.ol.heat > 190) {
        this.ol.tripped = true;
        this.log('Motor overload tripped');
      }
      // autotransformer heating while it carries current (short-time rated)
      const atI = conn === 'tap' || conn === 'reactor' ? ipu : 0;
      this.at.temp = Math.max(0, this.at.temp + (atI * atI * 1.3 - this.at.temp * 0.012) * dt);
      if (!this.at.thermo && this.at.temp > 150) {
        this.at.thermo = true;
        this.log('Autotransformer thermal switch opened (overheated)');
      }
      if (this.at.thermo && this.at.temp < 60) this.at.thermo = false;
      // loose lug heats up with current
      const lugHeat = this.lugB ? (this.motor.amps[1] / FLA) ** 2 * 4 : 0;
      this.lugTemp = Math.max(0, this.lugTemp + (lugHeat - this.lugTemp * 0.02) * dt);

      // chemical feed: only after RUN is proven (RUN aux) and the chlorinator delay
      const proven = this.k.RN && this.motor.speed > 0.8;
      if (proven) this.tr3.el = Math.min(this.tr3.set + 1, this.tr3.el + dt);
      else this.tr3.el = 0;
      const feed = ctl && (this.chem.jumper || (proven && this.tr3.el >= this.tr3.set));
      const busOK = b[0] && b[1] && b[2];
      if (this.chem.stalled && feed && this.chem.mcb1 && !this.chem.mmpTripped && busOK) {
        this.chem.mmpTripped = true;
        this.log('Fluoride pump motor protector tripped (pump stalled)');
      }
      this.chem.fl = feed && busOK && this.chem.mcb1 && !this.chem.mmpTripped;
      this.chem.cl = feed && busOK && this.chem.mcb2;
      this.chem.cmdF = feed;
      this.seq = !ctl
        ? 'No control power'
        : conn === 'tap'
          ? 'Starting on the ' + Math.round(this.tap * 100) + ' % tap'
          : conn === 'reactor'
            ? 'Transition (closed): autotransformer as a reactor'
            : conn === 'run'
              ? 'Running at full voltage'
              : this.tr1.remain > 0
                ? 'Backspin lockout: ' + Math.ceil(this.tr1.remain) + ' s'
                : go
                  ? 'Starting…'
                  : 'Stopped';
    }
    /** The reset buttons: motor overload, Q1 trip, and the fluoride motor protector. */
    resetTrips() {
      if (this.ol.tripped) this.log('Overload reset');
      this.ol.tripped = false;
      this.ol.heat = Math.min(this.ol.heat, 60);
      if (this.q1.tripped) this.log('Q1 reset');
      this.q1.tripped = false;
      this.chem.mmpTripped = false;
    }
    run(sec, dt = 0.05) {
      for (let i = 0; i < sec / dt; i++) this.step(dt);
      return this;
    }
    /* ---------------- meter ---------------- */
    dead() {
      return !this.q0Closed();
    }
    read(id, mode) {
      const tp = TP[id];
      if (!tp) return { text: '—' };
      if (!tp.modes.includes(mode))
        return { text: '—', note: 'This meter function is not used on this test point.' };
      if ((mode === 'OHM' || mode === 'MEG') && !this.dead())
        return {
          text: 'LIVE',
          note: 'The panel is energized. Open Q0, lock it out and prove it dead before measuring resistance or insulation.'
        };
      const v = tp.get(this, mode);
      return typeof v === 'object' ? v : { value: v, text: fmt(v, mode) };
    }
  }

  const fmt = (v, mode) => {
    if (v === Infinity) return mode === 'MEG' ? '>2000 MΩ' : 'OL';
    if (mode === 'VAC') return v.toFixed(0) + ' V~';
    if (mode === 'OHM') return (v < 10 ? v.toFixed(2) : v.toFixed(1)) + ' Ω';
    if (mode === 'MEG') return (v < 10 ? v.toFixed(2) : v.toFixed(0)) + ' MΩ';
    if (mode === 'AMP') return v.toFixed(v < 10 ? 2 : 0) + ' A';
    return String(v);
  };

  /* Test points: where the probes go (component id + terminals for the 3D view) and what you read. */
  const ll = (s, i, j, where) => {
    const p = where === 'line' ? s.phases() : where === 'bus' ? s.bus() : s.motorBus();
    const V = s.util.volts;
    if (p[i] && p[j]) return V;
    // a running motor regenerates the missing phase
    if ((p[i] || p[j]) && s.motor.speed > 0.4 && (s.k.RN || s.k.S2) && where !== 'line') return V * 0.82;
    return 0;
  };
  const across = (s, ok, upstream) => (s.control() && upstream && !ok ? 120 : 0);
  const coilV = (s, id) => (s.control() && s.cmd[id] ? 120 : 0);
  const TP = {
    'q0-line-ab': {
      label: 'Q0 line side L1–L2',
      at: ['Q0', 'L1', 'L2'],
      modes: ['VAC'],
      get: s => ll(s, 0, 1, 'line')
    },
    'q0-line-bc': {
      label: 'Q0 line side L2–L3',
      at: ['Q0', 'L2', 'L3'],
      modes: ['VAC'],
      get: s => ll(s, 1, 2, 'line')
    },
    'q0-line-ca': {
      label: 'Q0 line side L3–L1',
      at: ['Q0', 'L3', 'L1'],
      modes: ['VAC'],
      get: s => ll(s, 2, 0, 'line')
    },
    'q1-load-ab': {
      label: 'Q1 load side T1–T2',
      at: ['Q1', 'T1', 'T2'],
      modes: ['VAC'],
      get: s => ll(s, 0, 1, 'motor')
    },
    'q1-load-bc': {
      label: 'Q1 load side T2–T3',
      at: ['Q1', 'T2', 'T3'],
      modes: ['VAC'],
      get: s => ll(s, 1, 2, 'motor')
    },
    'q1-load-ca': {
      label: 'Q1 load side T3–T1',
      at: ['Q1', 'T3', 'T1'],
      modes: ['VAC'],
      get: s => ll(s, 2, 0, 'motor')
    },
    'cpt-h': {
      label: 'CPT primary H1–H4 (after F1, F2)',
      at: ['CPT', 'H1', 'H2'],
      modes: ['VAC'],
      get: s => (s.cptPrimary() ? s.util.volts : 0)
    },
    'cpt-x': {
      label: 'CPT secondary X1–X2',
      at: ['CPT', 'X1', 'X2'],
      modes: ['VAC'],
      get: s => (s.cptPrimary() ? 120 : 0)
    },
    'f3-load': {
      label: 'After fuse F3 to X2 (control power)',
      at: ['CPT', 'X1', 'X2'],
      modes: ['VAC'],
      get: s => (s.control() ? 120 : 0)
    },
    'f3-ohm': {
      label: 'Fuse F3 (end to end)',
      at: ['CPT', 'X1', 'X1'],
      modes: ['OHM'],
      get: s => (s.fuse.F3 ? Infinity : 0.04)
    },
    'clock-out': {
      label: 'Time clock output O1 to N',
      at: ['CLK', 'O1', 'N'],
      modes: ['VAC'],
      get: s => (s.clockOut() ? 120 : 0)
    },
    'pm-contact': {
      label: 'Across the phase monitor contact 11–14',
      at: ['PM', 'L1', 'L2'],
      modes: ['VAC'],
      get: s => across(s, s.pm.contact, s.request())
    },
    'tr1-contact': {
      label: 'Across the backspin timer contact (TR-1 15–18)',
      at: ['TR1', '15', '18'],
      modes: ['VAC'],
      get: s =>
        across(
          s,
          s.tr1.remain <= 0 && !s.tr1.failed,
          s.request() && s.pm.contact && !s.ol.tripped && !s.at.thermo
        )
    },
    'ol-contact': {
      label: 'Across the motor overload contact 95–96',
      at: ['OL', '95', '96'],
      modes: ['VAC', 'OHM'],
      get: (s, m) =>
        m === 'OHM' ? (s.ol.tripped ? Infinity : 0.05) : across(s, !s.ol.tripped, s.request() && s.pm.contact)
    },
    's1-coil': {
      label: '1S coil A1–A2',
      at: ['K1S', 'A1', 'A2'],
      modes: ['VAC', 'OHM'],
      get: (s, m) => (m === 'OHM' ? (s.coilOpen.S1 ? Infinity : 11.5) : coilV(s, 'S1'))
    },
    's2-coil': {
      label: '2S coil A1–A2',
      at: ['K2S', 'A1', 'A2'],
      modes: ['VAC', 'OHM'],
      get: (s, m) => (m === 'OHM' ? (s.coilOpen.S2 ? Infinity : 11.5) : coilV(s, 'S2'))
    },
    'rn-coil': {
      label: 'RUN coil A1–A2',
      at: ['KRN', 'A1', 'A2'],
      modes: ['VAC', 'OHM'],
      get: (s, m) => (m === 'OHM' ? (s.coilOpen.RN ? Infinity : 11.5) : coilV(s, 'RN'))
    },
    'mf-coil': {
      label: 'Fluoride pump starter coil A1–A2',
      at: ['MF', 'A1', 'A2'],
      modes: ['VAC'],
      get: s => (s.control() && s.chem.cmdF ? 120 : 0)
    },
    'mc-coil': {
      label: 'Chlorine pump starter coil A1–A2',
      at: ['MC', 'A1', 'A2'],
      modes: ['VAC'],
      get: s => (s.control() && s.chem.cmdF ? 120 : 0)
    },
    'mmp-load': {
      label: 'Fluoride motor protector load side T1–T2',
      at: ['MMP', 'T1', 'T2'],
      modes: ['VAC'],
      get: s => (s.bus()[0] && s.bus()[1] && !s.chem.mmpTripped ? s.util.volts : 0)
    },
    'motor-tt': {
      label: 'Motor leads T1–T2 (at the overload)',
      at: ['OL', 'T1', 'T2'],
      modes: ['VAC', 'OHM'],
      get: (s, m) =>
        m === 'OHM' ? 0.11 : s.motor.vpu > 0 && s.conn !== 'off' ? s.util.volts * s.motor.vpu : 0
    },
    'motor-meg': {
      label: 'Motor lead T1 to ground (insulation, 1000 V)',
      at: ['OL', 'T1', 'T1'],
      modes: ['MEG'],
      get: s => (s.k.RN || s.k.S2 ? { text: '—', note: 'Open the contactors first.' } : s.motor.insulation)
    },
    'clamp-m1': {
      label: 'Clamp: motor lead T1',
      at: ['OL', 'T1', 'T1'],
      modes: ['AMP'],
      get: s => s.motor.amps[0]
    },
    'clamp-m2': {
      label: 'Clamp: motor lead T2',
      at: ['OL', 'T2', 'T2'],
      modes: ['AMP'],
      get: s => s.motor.amps[1]
    },
    'clamp-m3': {
      label: 'Clamp: motor lead T3',
      at: ['OL', 'T3', 'T3'],
      modes: ['AMP'],
      get: s => s.motor.amps[2]
    },
    'clamp-line': {
      label: 'Clamp: line L1 (Q1 load side)',
      at: ['Q1', 'T1', 'T1'],
      modes: ['AMP'],
      get: s => s.line.amps[0]
    },
    'clamp-fl': {
      label: 'Clamp: fluoride pump lead',
      at: ['MMP', 'T1', 'T1'],
      modes: ['AMP'],
      get: s => (s.chem.fl ? 1.6 : 0)
    }
  };

  /* Faults: each makes one realistic problem. Diagnose from what you can see and measure, then repair. */
  const FAULTS = [
    {
      id: 'cpt-fuse',
      title: 'Dead quiet',
      report:
        'The operator says the well stopped overnight. Nothing in the panel is lit, but the breakers are on.',
      apply: s => (s.fuse.F3 = true),
      options: [
        'The control fuse F3 on the transformer secondary is open',
        'The utility has lost a phase',
        'The motor is grounded',
        'The time clock is off'
      ],
      correct: 0,
      fix: {
        label: 'Find what blew it (a chafed control wire), repair it, replace F3',
        loto: true,
        do: s => (s.fuse.F3 = false)
      },
      explain:
        'With Q0 on and 480 V on the CPT primary, the secondary read 120 V before F3 and 0 V after it. A blown control fuse is a message: look for the short (a chafed wire, a shorted coil) before you replace it.'
    },
    {
      id: 'phase-loss',
      title: 'Phase monitor fault',
      report: 'The well will not start in HAND or AUTO. The phase monitor fault light is on.',
      apply: s => (s.util.lost = 2),
      options: [
        'Incoming phase L3 is missing (utility side)',
        'The phase monitor is faulty and should be bypassed',
        'The backspin timer is stuck',
        'The RUN coil is open'
      ],
      correct: 0,
      fix: {
        label: 'Report it to the utility; they replace a blown line fuse on the pole',
        loto: false,
        do: s => (s.util.lost = -1)
      },
      explain:
        'L1–L2 read 480 V but L2–L3 and L3–L1 read 0 V on the line side of Q0, so the problem is upstream of the panel. The phase monitor did its job: never jumper it out. A three-phase motor started on two phases cannot turn and burns.'
    },
    {
      id: 'backspin',
      title: 'Never restarts',
      report:
        'The well stopped normally an hour ago and has not restarted, although telemetry is calling for water.',
      apply: s => {
        s.tr1.failed = true;
      },
      options: [
        'The backspin timer TR-1 has failed with its contact open',
        'The overload is tripped',
        'The pump is still spinning backwards',
        'The autotransformer is too hot'
      ],
      correct: 0,
      fix: {
        label: 'Replace TR-1 and set it for the column to drain (here 3 minutes)',
        loto: true,
        do: s => (s.tr1.failed = false)
      },
      explain:
        'Every contact in the chain read 0 V across it except the backspin timer, which read 120 V across an open contact long after its 3-minute setting. A backspin delay is normal after every stop; a delay that never ends is a failed timer.'
    },
    {
      id: 'transition',
      title: 'Starts, growls, drops out',
      report:
        'The motor starts, sounds strained and slow, and after half a minute everything drops out. The bottom of the panel smells hot.',
      apply: s => (s.tr2.failed = true),
      options: [
        'The transition timer TR-2 never times out, so the starter stays on the autotransformer',
        'The motor bearings are failing',
        'The phase monitor trips on low voltage',
        '1S has a burnt coil'
      ],
      correct: 0,
      fix: {
        label: 'Let the autotransformer cool, replace TR-2, and check the windings for damage',
        loto: true,
        do: s => ((s.tr2.failed = false), (s.at.temp = 30), (s.at.thermo = false))
      },
      explain:
        'The motor stayed on the 65 % tap: 1S and 2S stayed in, RUN never closed, the current stayed high and the autotransformer heated until its thermal switch opened. Autotransformers are rated for short starting duty only; a starter that never transfers is a classic way to burn one.'
    },
    {
      id: 's1-coil',
      title: 'Nothing pulls in',
      report: 'The call is there, all the lights look normal, but none of the big contactors close.',
      apply: s => (s.coilOpen.S1 = true),
      options: [
        'The 1S coil is open, and 2S cannot close without 1S',
        'The main breaker is off',
        'The CPT is overloaded',
        'The RUN contactor is welded shut'
      ],
      correct: 0,
      fix: { label: 'Replace the 1S coil', loto: true, do: s => (s.coilOpen.S1 = false) },
      explain:
        '120 V across 1S A1–A2 but no pull-in. With the power locked out, the coil read OL instead of about 12 Ω. 2S is interlocked through a 1S auxiliary contact, so the whole start sequence waits on 1S.'
    },
    {
      id: 'rn-coil',
      title: 'Drops out after every start',
      report:
        'The motor starts normally, but about half a minute later it drops out, every time. The overload or the autotransformer thermal switch is found tripped.',
      apply: s => (s.coilOpen.RN = true),
      options: [
        'The RUN coil is open, so the motor keeps running through the autotransformer',
        'The overload is set too high',
        'The pump is pumping too much water',
        'The time clock switches it off'
      ],
      correct: 0,
      fix: { label: 'Replace the RUN coil', loto: true, do: s => (s.coilOpen.RN = false) },
      explain:
        'At the transition 1S opened, but RUN never closed even with 120 V across its coil. The motor stayed on 2S through the autotransformer winding acting as a reactor, at reduced voltage and high current, until the autotransformer thermal switch or the overload opened. Locked out, the RUN coil read OL.'
    },
    {
      id: 'hot-lug',
      title: 'Unbalanced currents',
      report:
        'The well runs, but the telemetry shows the phase currents creeping apart, and a lug has discoloured.',
      apply: s => (s.lugB = true),
      options: [
        'A loose lug on phase B is overheating',
        'The utility voltage is high',
        'The chlorine pump is overloaded',
        'The phase monitor is set wrong'
      ],
      correct: 0,
      fix: {
        label: 'Lock out, clean or replace the lug and torque it to the label value',
        loto: true,
        do: s => ((s.lugB = false), (s.lugTemp = 0))
      },
      explain:
        "Phase B read about 14 % below the other two (unbalance over 5 %), and its lug ran hot. A loose connection has resistance: it heats, oxidises and gets worse. Torque to the manufacturer's value; a thermal camera or an infrared thermometer finds these before they fail."
    },
    {
      id: 'clock',
      title: 'Runs in HAND, not in AUTO',
      report:
        'After a power outage last week the well only runs in HAND. In AUTO it never starts, even with a call.',
      apply: s => (s.clock.ok = false),
      options: [
        'The time clock lost its program and its output stays off',
        'The HOA switch is broken in HAND',
        'The backspin timer is too long',
        'Phase L3 is missing'
      ],
      correct: 0,
      fix: {
        label: 'Replace the clock battery, set the time and re-enter the program',
        loto: false,
        do: s => (s.clock.ok = true)
      },
      explain:
        'HAND bypasses the call and the clock, so the starter itself is fine. In AUTO the clock output O1 read 0 V. A dead backup battery lets the program reset after an outage.'
    },
    {
      id: 'jumper',
      title: 'Chemical pumps run with the well off',
      report:
        'During a check the chlorine and fluoride pumps are running, but the well is stopped. Someone was here last month.',
      apply: s => (s.chem.jumper = true),
      options: [
        'A jumper bypasses the RUN interlock to the chemical pump starters',
        'The chlorinator timer is set to zero',
        'The chemical pump starters are welded',
        'This is normal: they flush the line'
      ],
      correct: 0,
      fix: {
        label: 'Remove the jumper, restore the RUN interlock, and report the overfeed',
        loto: true,
        do: s => (s.chem.jumper = false)
      },
      explain:
        'The chemical starter coils had 120 V with RUN open. Feeding chlorine or fluoride with no water flowing puts concentrated chemical in the line: a serious overfeed hazard. Chemical feed must be interlocked to proven flow (the RUN auxiliary contact, or better, a flow switch).'
    },
    {
      id: 'fluoride',
      title: 'No fluoride feed',
      report: 'The well runs normally but the fluoride residual is falling. The fluoride pump is silent.',
      apply: s => (s.chem.stalled = true),
      options: [
        'The fluoride pump stalled and tripped its motor protector',
        'The fluoride pump starter coil is open',
        'The chlorinator timer is too long',
        'The well is running backwards'
      ],
      correct: 0,
      fix: {
        label: 'Clear and rebuild the pump head, then reset the motor protector',
        loto: true,
        do: s => ((s.chem.stalled = false), (s.chem.mmpTripped = false))
      },
      explain:
        'The starter coil had 120 V and the starter closed, but there was 0 V after the motor protector: it was tripped. A reset alone trips again while the pump is jammed. Fix the cause first.'
    },
    {
      id: 'ground',
      title: 'Breaker trips on start',
      report: 'After a thunderstorm, Q1 trips the instant the well tries to start.',
      apply: s => (s.motor.insulation = 0.3),
      options: [
        'The motor or drop cable insulation has failed to ground',
        'Q1 is set too low for the starting current',
        'The transition timer is too short',
        'The CPT is shorted'
      ],
      correct: 0,
      fix: {
        label: 'Pull the pump; repair or replace the motor and cable',
        loto: true,
        do: s => (s.motor.insulation = 500)
      },
      explain:
        'Locked out, with the motor leads isolated, the megohmmeter read 0.3 MΩ from T1 to ground (a healthy motor and cable read hundreds of MΩ). Do not reset into a ground fault: each reset puts more energy into the fault.'
    }
  ];

  return { Station, TP, FAULTS, FLA };
})();
if (typeof module !== 'undefined') module.exports = StationSim;
