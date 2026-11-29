/* Well panel simulator, second site: a solid-state soft starter with an isolation ("MAIN") contactor and a
   bypass contactor, for a large three-phase well motor.

   Sequence:
     call -> MAIN contactor KM closes (it isolates the soft starter from the line when stopped)
          -> the soft starter ramps the motor voltage up from an initial voltage, holding the current at or below
             its current limit (for example 3.5 x the motor FLA setting)
          -> at full speed the starter's end-of-start relay closes the BYPASS contactor KB; the thyristors (SCRs)
             stop carrying current and stay cool
     stop -> KB opens, the starter ramps the voltage down (soft stop: less water hammer), then KM opens
          -> the backspin timer TR-1 blocks a restart while the water column drains back through the pump.
   The soft starter also protects the motor: phase loss, motor thermal overload (from its FLA setting In),
   a start that takes too long (stall), shorted thyristors, and its own overheating. Teaching model only. */
const SoftStartSim = (() => {
  const FLA = 180; // motor full-load amps (about 150 hp at 460 V)
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  class SoftStation {
    constructor() {
      Object.assign(this, {
        t: 0,
        util: { on: true, lost: -1, volts: 480 },
        q0: { on: true, tripped: false }, // 400 A main breaker (door-operated)
        xfmr: { on: true }, // breaker feeding the control/lighting transformer
        cb1: { on: true, tripped: false }, // panelboard circuit 1: 120 V control power
        hoa: 'A',
        remote: true,
        clock: { ok: true, window: true },
        pm: { ok: true, why: '', delay: 0, contact: true },
        tr1: { set: 180, remain: 0, failed: false },
        k: { KM: false, KB: false },
        cmd: { KM: false, KB: false, RUN: false },
        coilOpen: { KM: false, KB: false },
        ss: {
          state: 'ready', // ready | starting | bypassed | stopping | fault
          v: 0,
          fault: '',
          In: FLA, // motor FLA setting
          ilim: 3.5, // current limit, x In
          v0: 0.3, // initial voltage
          tAcc: 10, // acceleration ramp, s
          tDec: 10, // soft stop ramp, s
          tMax: 30, // maximum start time before a stall fault
          el: 0,
          heat: 0, // thyristor / heatsink heat (0..150 trips)
          therm: 0, // motor thermal model (0..190 trips)
          scrShort: -1
        },
        motor: { speed: 0, vpu: 0, ipu: 0, amps: [0, 0, 0], insulation: 500, wasRunning: false },
        line: { amps: [0, 0, 0] },
        lugB: false,
        lugTemp: 0,
        conn: 'off',
        seq: 'Stopped',
        events: [],
        stopT: 0
      });
    }
    log(msg) {
      this.events.push({ t: this.t, msg });
      if (this.events.length > 60) this.events.shift();
    }
    phases() {
      return [0, 1, 2].map(i => this.util.on && this.util.lost !== i);
    }
    q0Closed() {
      return this.q0.on && !this.q0.tripped;
    }
    bus() {
      const p = this.phases();
      return this.q0Closed() ? p : [false, false, false];
    }
    control() {
      // 120 V from the panelboard, fed by the XFMR breaker through a dry-type transformer (L1-L2)
      const b = this.bus();
      return b[0] && b[1] && this.xfmr.on && this.cb1.on && !this.cb1.tripped;
    }
    clockOut() {
      return this.control() && this.clock.ok && this.clock.window;
    }
    request() {
      if (this.hoa === 'H') return true;
      if (this.hoa === 'A') return this.remote && this.clockOut();
      return false;
    }
    chain() {
      const c = this.control();
      return [
        ['CB1', 'control breaker (panelboard circuit 1)', c],
        ['HOA', 'HOA switch / call', this.request()],
        ['PM', 'phase monitor contact', this.pm.contact],
        ['SS', 'soft starter healthy (no fault)', this.ss.state !== 'fault'],
        ['TR1', 'backspin timer contact', this.tr1.remain <= 0 && !this.tr1.failed]
      ].map(([id, name, ok]) => ({ id, name, ok, live: c }));
    }
    permissive() {
      return this.control() && this.chain().every(x => x.ok);
    }
    trip(why) {
      if (this.ss.state === 'fault') return;
      this.ss.state = 'fault';
      this.ss.fault = why;
      this.log('Soft starter fault: ' + why);
    }
    step(dt) {
      this.t += dt;
      const b = this.bus();
      const ctl = this.control();
      const ss = this.ss;
      // phase monitor
      let why = '';
      if (!this.q0Closed()) why = 'no power';
      else if (!b[0] || !b[1] || !b[2]) why = 'phase loss';
      else if (this.util.volts < 432 || this.util.volts > 528) why = 'voltage out of range';
      this.pm.ok = !why && ctl;
      this.pm.why = why;
      this.pm.delay = this.pm.ok ? Math.min(2, this.pm.delay + dt) : 0;
      this.pm.contact = this.pm.ok && this.pm.delay >= 2;
      if (this.tr1.remain > 0 && ctl) this.tr1.remain = Math.max(0, this.tr1.remain - dt);

      const go = this.permissive();
      const wasRunning = this.k.KM;
      // --- control: KM follows the run command (and stays in during the soft stop); KB follows the starter
      if (!ctl) {
        this.cmd = { KM: false, KB: false, RUN: false };
        if (ss.state !== 'fault') ss.state = 'ready';
      } else if (go) {
        this.cmd.RUN = true;
        this.cmd.KM = true;
      } else if (this.cmd.RUN) {
        this.cmd.RUN = false;
        if (ss.state === 'bypassed' || ss.state === 'starting') {
          ss.state = ss.state === 'fault' ? 'fault' : 'stopping';
          ss.el = 0;
          this.log('Stop: soft stop ramp');
        }
      }
      if (ss.state === 'fault') {
        this.cmd.KM = false;
        this.cmd.KB = false;
        this.cmd.RUN = false;
      }
      // soft starter state machine
      const lineIn = this.k.KM ? b : [false, false, false];
      const nIn = lineIn.filter(Boolean).length;
      // told to run but the MAIN contactor never brought line voltage to the input
      if (ss.state === 'ready' && this.cmd.RUN && !this.k.KM) {
        ss.wait = (ss.wait || 0) + dt;
        if (ss.wait > 1) this.trip('no line voltage at the starter input');
      } else ss.wait = 0;
      if (ss.state === 'ready' && this.cmd.RUN && this.k.KM) {
        if (ss.scrShort >= 0) this.trip('shorted thyristor (phase ' + (ss.scrShort + 1) + ')');
        else if (nIn < 3) this.trip(nIn ? 'input phase loss' : 'no line voltage at the starter input');
        else {
          ss.state = 'starting';
          ss.el = 0;
          ss.v = ss.v0;
          this.log('Soft start: ramp');
        }
      }
      if ((ss.state === 'starting' || ss.state === 'bypassed') && nIn < 3) this.trip('input phase loss');
      if (ss.state === 'starting') {
        ss.el += dt;
        if (ss.el > ss.tMax) this.trip('start too long (motor stalled)');
      }
      if (ss.state === 'stopping') {
        ss.el += dt;
        if (ss.el >= ss.tDec || this.motor.speed < 0.2) {
          ss.state = 'ready';
          ss.v = 0;
          this.cmd.KM = false;
        }
      }
      this.cmd.KB = ss.state === 'bypassed';
      if (!ctl) this.cmd.KM = this.cmd.KB = false;
      ['KM', 'KB'].forEach(id => {
        const want = this.cmd[id] && ctl && !this.coilOpen[id];
        if (want !== this.k[id]) {
          this.k[id] = want;
          if (want) this.log((id === 'KM' ? 'MAIN' : 'BYPASS') + ' contactor closed');
        }
      });
      if (wasRunning && !this.k.KM && (this.motor.speed > 0.3 || this.motor.wasRunning)) {
        this.tr1.remain = this.tr1.set;
        this.log('Motor stopped: backspin timer started (' + this.tr1.set + ' s)');
      }

      // --- motor voltage
      const s0 = this.motor.speed;
      const slip = clamp(1 - s0, 0.005, 1.4);
      const z = Math.hypot(0.02 / slip + 0.02, 0.16);
      const i1 = Math.hypot(1 / z, 0.3); // per-unit current at full voltage, this speed
      let v = 0;
      let conn = 'off';
      if (this.k.KM && nIn === 3) {
        if (this.k.KB) ((v = 1), (conn = 'bypass'));
        else if (ss.state === 'starting') {
          const ramp = ss.v0 + ((1 - ss.v0) * ss.el) / ss.tAcc;
          const vlim = (ss.ilim * ss.In) / FLA / i1;
          ss.v = Math.min(1, ramp, vlim);
          v = ss.v;
          conn = 'scr';
          // end of start: near full voltage and current back near normal
          if (ss.v >= 0.98 && s0 > 0.95) {
            ss.state = 'bypassed';
            this.log('End of start: bypass');
          }
        } else if (ss.state === 'stopping') {
          ss.v = Math.max(0.25, 1 - (0.75 * ss.el) / ss.tDec);
          v = ss.v;
          conn = 'scr';
        } else if (ss.state === 'bypassed') {
          // bypass commanded but its contactor did not close: the thyristors keep carrying the motor
          v = 1;
          conn = 'scr';
        }
      }
      if (v > 0 && this.motor.insulation < 1) {
        this.q0.tripped = true;
        this.log('MAIN breaker tripped: ground fault in the motor circuit');
        v = 0;
        conn = 'off';
      }
      this.motor.vpu = v;
      this.conn = conn;
      // --- mechanics (same motor and pump curves as the autotransformer panel)
      const sk = 0.12,
        tmax = 2.4;
      const torque = v > 0 ? (v * v * 2 * tmax) / (sk / slip + slip / sk) : 0;
      const load = s0 >= 0 ? 0.05 + 0.75 * s0 * s0 : 0;
      if (v === 0) {
        if (this.motor.wasRunning && !this.stopT) this.stopT = this.t;
        const since = this.stopT ? this.t - this.stopT : 1e9;
        const target = since < 6 ? 0 : since < 45 ? -0.3 : 0;
        this.motor.speed += (target - s0) * Math.min(1, dt * (since < 6 ? 0.7 : 0.12));
        if (since >= 45 && Math.abs(this.motor.speed) < 0.005) {
          this.motor.speed = 0;
          this.motor.wasRunning = false;
          this.stopT = 0;
        }
      } else {
        this.stopT = 0;
        this.motor.speed = clamp(s0 + ((torque - load) / 1.2) * dt, -0.3, 0.995);
        if (s0 > 0.5) this.motor.wasRunning = true;
      }
      const ipu = v > 0 ? v * i1 : 0;
      this.motor.ipu = ipu;
      const unb = this.lugB ? [1.045, 0.905, 1.05] : [1.008, 0.995, 0.997];
      this.motor.amps = unb.map(f => (v > 0 ? ipu * FLA * f : 0));
      this.line.amps = this.motor.amps.slice();

      // --- protection
      const m = (ipu * FLA) / ss.In;
      ss.therm = Math.max(0, ss.therm + (m * m - 1.15 * 1.15) * dt);
      if (ss.therm > 190) this.trip('motor thermal overload');
      const scrI = conn === 'scr' ? ipu : 0;
      ss.heat = Math.max(0, ss.heat + (scrI * scrI * 1.0 - ss.heat * 0.004) * dt);
      if (ss.heat > 150) this.trip('starter overheated');
      const lugHeat = this.lugB ? (this.motor.amps[1] / FLA) ** 2 * 4 : 0;
      this.lugTemp = Math.max(0, this.lugTemp + (lugHeat - this.lugTemp * 0.02) * dt);

      this.seq = !ctl
        ? 'No control power'
        : ss.state === 'fault'
          ? 'FAULT: ' + ss.fault
          : ss.state === 'starting'
            ? 'Soft start: ramping (' + Math.round(ss.v * 100) + ' % voltage)'
            : ss.state === 'bypassed'
              ? this.k.KB
                ? 'Running on the bypass contactor'
                : 'Running on the thyristors (bypass open!)'
              : ss.state === 'stopping'
                ? 'Soft stop: ramping down'
                : this.tr1.remain > 0
                  ? 'Backspin lockout: ' + Math.ceil(this.tr1.remain) + ' s'
                  : go
                    ? 'Starting…'
                    : 'Stopped';
    }
    /** Reset buttons: the soft starter fault (only clears once the cause is gone) and the main breaker. */
    resetTrips() {
      if (this.ss.state === 'fault') this.log('Soft starter reset');
      if (this.ss.state === 'fault') {
        this.ss.state = 'ready';
        this.ss.fault = '';
        this.ss.therm = Math.min(this.ss.therm, 60);
      }
      this.q0.tripped = false;
      this.cb1.tripped = false;
    }
    run(sec, dt = 0.05) {
      for (let i = 0; i < sec / dt; i++) this.step(dt);
      return this;
    }
    running() {
      return this.k.KM && this.k.KB && this.motor.speed > 0.9;
    }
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
          note: 'The panel is energized. Open the MAIN breaker, lock it out and prove it dead before measuring resistance or insulation.'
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
  const ll = (s, i, j, p) => (p[i] && p[j] ? s.util.volts : 0);
  const across = (s, ok, upstream) => (s.control() && upstream && !ok ? 120 : 0);
  const ssIn = s => (s.k.KM ? s.bus() : [false, false, false]);
  const TP = {
    'q0-line-ab': {
      label: 'MAIN breaker line side A–B',
      at: ['Q0', 'L1', 'L2'],
      modes: ['VAC'],
      get: s => ll(s, 0, 1, s.phases())
    },
    'q0-line-bc': {
      label: 'MAIN breaker line side B–C',
      at: ['Q0', 'L2', 'L3'],
      modes: ['VAC'],
      get: s => ll(s, 1, 2, s.phases())
    },
    'q0-line-ca': {
      label: 'MAIN breaker line side C–A',
      at: ['Q0', 'L3', 'L1'],
      modes: ['VAC'],
      get: s => ll(s, 2, 0, s.phases())
    },
    'block-ab': {
      label: 'Distribution block A–B',
      at: ['PB', 'L1', 'L2'],
      modes: ['VAC'],
      get: s => ll(s, 0, 1, s.bus())
    },
    'block-bc': {
      label: 'Distribution block B–C',
      at: ['PB', 'L2', 'L3'],
      modes: ['VAC'],
      get: s => ll(s, 1, 2, s.bus())
    },
    'ctl-120': {
      label: 'Control power: panelboard circuit 1 to neutral',
      at: ['LC', 'L1', 'L2'],
      modes: ['VAC'],
      get: s => (s.control() ? 120 : 0)
    },
    'clock-out': {
      label: 'Time clock load terminal to neutral',
      at: ['CLK', 'O1', 'N'],
      modes: ['VAC'],
      get: s => (s.clockOut() ? 120 : 0)
    },
    'tr1-contact': {
      label: 'Across the backspin timer contact (TR1)',
      at: ['TR1', '15', '18'],
      modes: ['VAC'],
      get: s => across(s, s.tr1.remain <= 0 && !s.tr1.failed, s.request() && s.pm.contact)
    },
    'km-coil': {
      label: 'MAIN contactor coil A1–A2',
      at: ['KM', 'A1', 'A2'],
      modes: ['VAC', 'OHM'],
      get: (s, m) => (m === 'OHM' ? (s.coilOpen.KM ? Infinity : 6.5) : s.control() && s.cmd.KM ? 120 : 0)
    },
    'kb-coil': {
      label: 'BYPASS contactor coil A1–A2',
      at: ['KB', 'A1', 'A2'],
      modes: ['VAC', 'OHM'],
      get: (s, m) => (m === 'OHM' ? (s.coilOpen.KB ? Infinity : 5.8) : s.control() && s.cmd.KB ? 120 : 0)
    },
    'ss-in-ab': {
      label: 'Soft starter input 1L1–3L2',
      at: ['SS', '1L1', '3L2'],
      modes: ['VAC'],
      get: s => ll(s, 0, 1, ssIn(s))
    },
    'ss-in-bc': {
      label: 'Soft starter input 3L2–5L3',
      at: ['SS', '3L2', '5L3'],
      modes: ['VAC'],
      get: s => ll(s, 1, 2, ssIn(s))
    },
    'ss-out': {
      label: 'Soft starter output 2T1–4T2 (motor)',
      at: ['SS', '2T1', '4T2'],
      modes: ['VAC'],
      get: s => (s.motor.vpu > 0 ? s.util.volts * s.motor.vpu : 0)
    },
    'scr-1': {
      label: 'Across thyristor 1L1–2T1',
      at: ['SS', '1L1', '2T1'],
      modes: ['OHM'],
      get: s => (s.ss.scrShort === 0 ? 0.3 : Infinity)
    },
    'scr-2': {
      label: 'Across thyristor 3L2–4T2',
      at: ['SS', '3L2', '4T2'],
      modes: ['OHM'],
      get: s => (s.ss.scrShort === 1 ? 0.3 : Infinity)
    },
    'scr-3': {
      label: 'Across thyristor 5L3–6T3',
      at: ['SS', '5L3', '6T3'],
      modes: ['OHM'],
      get: s => (s.ss.scrShort === 2 ? 0.3 : Infinity)
    },
    'motor-tt': {
      label: 'Motor leads T1–T2 (starter output)',
      at: ['SS', '2T1', '4T2'],
      modes: ['OHM'],
      get: () => 0.14
    },
    'motor-meg': {
      label: 'Motor lead T1 to ground (insulation, 1000 V)',
      at: ['SS', '2T1', '2T1'],
      modes: ['MEG'],
      get: s => s.motor.insulation
    },
    'clamp-m1': {
      label: 'Clamp: motor lead T1',
      at: ['SS', '2T1', '2T1'],
      modes: ['AMP'],
      get: s => s.motor.amps[0]
    },
    'clamp-m2': {
      label: 'Clamp: motor lead T2',
      at: ['SS', '4T2', '4T2'],
      modes: ['AMP'],
      get: s => s.motor.amps[1]
    },
    'clamp-m3': {
      label: 'Clamp: motor lead T3',
      at: ['SS', '6T3', '6T3'],
      modes: ['AMP'],
      get: s => s.motor.amps[2]
    }
  };

  const FAULTS = [
    {
      id: 'ctl-breaker',
      title: 'Everything is dark',
      report:
        'The well is off. The soft starter display is blank and no relay is lit, but the MAIN breaker is on.',
      apply: s => (s.cb1.tripped = true),
      options: [
        'The 120 V control breaker in the panelboard has tripped',
        'The utility has lost a phase',
        'The soft starter has failed',
        'The bypass contactor is welded'
      ],
      correct: 0,
      fix: {
        label: 'Find the short that tripped it (a pinched control wire), repair it, reset the breaker',
        loto: true,
        do: s => (s.cb1.tripped = false)
      },
      explain:
        "480 V on the distribution block, but 0 V on the 120 V control circuit. The soft starter's control supply and every relay come from that one breaker. A breaker that trips again straight away is telling you there is still a short."
    },
    {
      id: 'phase-loss',
      title: 'Phase-loss fault',
      report:
        'The soft starter shows an input phase-loss fault and the phase monitor light is out. Resetting does not help.',
      apply: s => (s.util.lost = 2),
      options: [
        'Phase C is missing from the utility',
        'The soft starter current limit is too low',
        'The MAIN contactor coil is open',
        'The backspin timer has failed'
      ],
      correct: 0,
      fix: {
        label: 'Report it to the utility; they replace a blown fuse on the pole',
        loto: false,
        do: s => (s.util.lost = -1)
      },
      explain:
        'A–B read 480 V, but B–C and C–A read 0 V on the line side of the MAIN breaker, so phase C is missing before the panel. Both the phase monitor and the soft starter refuse to start a motor on two phases.'
    },
    {
      id: 'km-coil',
      title: 'Starter says no line voltage',
      report:
        'On a call the soft starter faults with "no line voltage" and the MAIN contactor never pulls in.',
      apply: s => (s.coilOpen.KM = true),
      options: [
        'The MAIN contactor coil is open, so the starter input stays dead',
        'The utility has lost all three phases',
        'The bypass contactor is stuck closed',
        'The motor is grounded'
      ],
      correct: 0,
      fix: { label: 'Replace the MAIN contactor coil', loto: true, do: s => (s.coilOpen.KM = false) },
      explain:
        '480 V on the distribution block and 120 V across the MAIN contactor coil, but it did not close, so the soft starter input read 0 V. Locked out, the coil read OL.'
    },
    {
      id: 'kb-coil',
      title: 'Runs, then the starter overheats',
      report:
        'The well starts smoothly, but after several minutes of running the soft starter trips on overtemperature. The bypass contactor window looks open.',
      apply: s => (s.coilOpen.KB = true),
      options: [
        'The bypass contactor coil is open, so the thyristors carry the motor current all the time',
        'The ambient temperature is too high',
        'The motor FLA setting is too low',
        'The current limit is too high'
      ],
      correct: 0,
      fix: {
        label: 'Replace the bypass contactor coil and check the heatsink for damage',
        loto: true,
        do: s => ((s.coilOpen.KB = false), (s.ss.heat = 30))
      },
      explain:
        'At the end of the start the starter put 120 V on the bypass coil, but the contactor stayed open. The thyristors kept carrying full motor current, and a bypassed soft starter is not built to do that for long.'
    },
    {
      id: 'scr',
      title: 'Faults the moment it is called',
      report: 'As soon as the MAIN contactor closes, the soft starter shows a shorted-thyristor fault.',
      apply: s => (s.ss.scrShort = 1),
      options: [
        'A thyristor in phase 2 is shorted',
        'The control breaker is tripped',
        'The time clock is wrong',
        'The motor is spinning backwards'
      ],
      correct: 0,
      fix: {
        label:
          'Replace the soft starter (or its power stage) and look for the cause: a surge or a lightning strike',
        loto: true,
        do: s => (s.ss.scrShort = -1)
      },
      explain:
        'Locked out, the resistance across 3L2–4T2 read about 0.3 Ω, while the other two phases read OL. A healthy thyristor blocks in both directions until it is fired.'
    },
    {
      id: 'ilim',
      title: 'Groans and never gets up to speed',
      report:
        'After the soft starter settings were "tidied up", the motor groans for half a minute and the starter trips on "start too long".',
      apply: s => (s.ss.ilim = 2.0),
      options: [
        'The current limit is set too low for the pump to accelerate',
        'The motor bearings have seized',
        'The bypass contactor closes too early',
        'Phase C is missing'
      ],
      correct: 0,
      fix: {
        label: 'Let the starter cool, then set the current limit back to the commissioning value (3.5 × In)',
        loto: false,
        do: s => ((s.ss.ilim = 3.5), (s.ss.heat = Math.min(s.ss.heat, 40)))
      },
      explain:
        'With the current held at 2 × In, the voltage stays too low: the motor torque (which falls with the square of the voltage) never gets above the pump load, so the motor stalls part-way and the maximum start time runs out. Write the settings down at commissioning.'
    },
    {
      id: 'in-low',
      title: 'Trips on motor overload',
      report:
        'The well starts and runs normally, then the soft starter trips on motor thermal overload after a while. The motor current looks normal.',
      apply: s => (s.ss.In = 140),
      options: [
        'The motor FLA setting (In) in the soft starter is lower than the nameplate',
        'The motor is overloaded by sand',
        'The bypass contactor is welded',
        'The control breaker is weak'
      ],
      correct: 0,
      fix: {
        label: 'Set In to the motor nameplate full-load current (180 A)',
        loto: false,
        do: s => (s.ss.In = 180)
      },
      explain:
        'The clamp meter showed about 180 A per phase: normal for this motor. The starter thought full load was 140 A, so its thermal model saw a 130 % overload. The overload setting must match the nameplate (and the service factor rules).'
    },
    {
      id: 'clock',
      title: 'Runs in HAND, not in AUTO',
      report: 'Since a long outage the well only runs in HAND. In AUTO it never starts.',
      apply: s => (s.clock.ok = false),
      options: [
        'The time clock is off schedule and never closes its contact',
        'The HOA switch is broken',
        'The soft starter is in local mode',
        'Phase A is missing'
      ],
      correct: 0,
      fix: {
        label: 'Set the clock to the correct time and check its program (and its carry-over battery)',
        loto: false,
        do: s => (s.clock.ok = true)
      },
      explain:
        'HAND bypasses the call and the clock, so the starter works. In AUTO the clock load terminal read 0 V: the clock stopped during the outage and is now off schedule.'
    },
    {
      id: 'backspin',
      title: 'Never restarts after a stop',
      report: 'The well stopped normally and has not restarted for an hour, although telemetry is calling.',
      apply: s => (s.tr1.failed = true),
      options: [
        'The backspin timer TR1 has failed with its contact open',
        'The soft starter is overheated',
        'The pump is still spinning backwards',
        'The current limit is too low'
      ],
      correct: 0,
      fix: {
        label: 'Replace TR1 and set it to the backspin time',
        loto: true,
        do: s => (s.tr1.failed = false)
      },
      explain:
        'Every permissive was closed except TR1, which still read 120 V across its contact long after its setting. A backspin delay after each stop is normal; one that never ends is a failed timer.'
    },
    {
      id: 'hot-lug',
      title: 'Unbalanced currents',
      report:
        'The well runs, but the phase currents have drifted apart, and there is a dark mark on a lug at the soft starter output.',
      apply: s => (s.lugB = true),
      options: [
        'A loose lug on phase 2 at the soft starter output is overheating',
        'The utility voltage is too high',
        'The current transformer is faulty',
        'The time clock is wrong'
      ],
      correct: 0,
      fix: {
        label: 'Lock out, clean or replace the lug and torque it to the label value',
        loto: true,
        do: s => ((s.lugB = false), (s.lugTemp = 0))
      },
      explain:
        "Phase 2 read about 14 % lower than the others, and its lug ran hot. A loose connection heats, oxidises and gets worse. Torque to the manufacturer's value and check it with an infrared thermometer under load."
    },
    {
      id: 'ground',
      title: 'MAIN breaker trips on start',
      report: 'After a lightning storm the MAIN breaker trips the moment the well tries to start.',
      apply: s => (s.motor.insulation = 0.3),
      options: [
        'The motor or drop cable insulation has failed to ground',
        'The soft starter current limit is too high',
        'The bypass contactor closes too early',
        'The control breaker is overloaded'
      ],
      correct: 0,
      fix: {
        label: 'Pull the pump; repair or replace the motor and cable',
        loto: true,
        do: s => (s.motor.insulation = 500)
      },
      explain:
        'Locked out, the megohmmeter read 0.3 MΩ from T1 to ground. Do not keep resetting into a ground fault, and check the soft starter too: a ground fault can damage the thyristors.'
    }
  ];

  return { SoftStation, TP, FAULTS, FLA };
})();
if (typeof module !== 'undefined') module.exports = SoftStartSim;
