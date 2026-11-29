/* Spark Academy PLC calculations and exercises as plain functions, so they can be tested without a browser:
   input wiring (sinking / sourcing), output module fit, 16-bit scaling, the dual-channel E-stop model,
   and the troubleshooting scenarios. */
const PLCCalc = (() => {
  const E = typeof PLCEngine !== 'undefined' ? PLCEngine : require('./plc-engine.js').PLCEngine;
  const wrap16 = E.wrap16;

  /* ---------- input wiring ---------- */
  /** module: 'sinking' | 'sourcing'; sensor: 'pnp' | 'npn' | 'dry'; active: is the sensor switched on? */
  function wiring(module, sensor, active) {
    const compatible =
      sensor === 'dry' ||
      (sensor === 'pnp' && module === 'sinking') ||
      (sensor === 'npn' && module === 'sourcing');
    let why;
    if (sensor === 'dry')
      why =
        'A dry contact is just a switch, so it works with either module type. Wire it to +24 V for a sinking module, or to 0 V for a sourcing module.';
    else if (compatible)
      why =
        sensor === 'pnp'
          ? 'A PNP sensor switches +24 V onto its output ("sources" current). A sinking input lets that current flow in, through its opto-coupler, and out to 0 V.'
          : 'An NPN sensor switches its output to 0 V ("sinks" current). A sourcing input supplies +24 V from its common terminal, through the opto-coupler and out the input terminal to the sensor.';
    else
      why =
        sensor === 'pnp'
          ? 'A PNP sensor can only push +24 V out. A sourcing input also pushes +24 V out, so no current can flow: two sources face each other.'
          : 'An NPN sensor can only pull its output to 0 V. A sinking input also expects to be pulled to 0 V by the 0 V side, so there is nothing to drive current in: two sinks face each other.';
    return { compatible, reads: compatible && active ? 1 : 0, current: compatible && active, why };
  }

  /* ---------- output modules ---------- */
  const LOADS = {
    lamp_dc: { name: '24 V DC lamp or LED', dc: true, inductive: false },
    sol_dc: { name: '24 V DC solenoid valve or relay coil', dc: true, inductive: true },
    lamp_ac: { name: '120/230 V AC lamp or heater', dc: false, inductive: false },
    coil_ac: { name: 'AC contactor coil', dc: false, inductive: true }
  };
  function outputFit(type, load, flyback) {
    const L = LOADS[load];
    if (type === 'relay') {
      const tip = L.inductive
        ? ' Add an RC snubber (AC) or diode (DC) across the coil to protect the contacts from arcing.'
        : '';
      return {
        ok: true,
        msg:
          'A relay output switches AC or DC and isolates the load, but it is slower and its contacts wear out.' +
          tip
      };
    }
    if (type === 'transistor') {
      if (!L.dc)
        return {
          ok: false,
          msg: 'A transistor output is DC only. It cannot switch an AC load; the output would be damaged or the load would not work.'
        };
      if (L.inductive && !flyback)
        return {
          ok: false,
          msg: 'Turning off a coil makes a voltage spike far above 24 V. Without a flyback diode across the coil the spike destroys the transistor.'
        };
      return {
        ok: true,
        msg:
          'Fast, silent and long-lived. ' +
          (L.inductive ? 'The flyback diode absorbs the turn-off spike.' : '')
      };
    }
    if (L.dc)
      return {
        ok: false,
        msg: 'A triac output is AC only. On DC it would turn on but never turn off, because it needs the AC zero crossing to switch off.'
      };
    return {
      ok: true,
      msg:
        'Good for AC loads. ' +
        (L.inductive
          ? 'Check the leakage current and use a snubber for coils.'
          : 'Watch for leakage current keeping small loads faintly on.')
    };
  }

  /* ---------- scaling and integer math ---------- */
  const scaleReal = (raw, rawMin, rawMax, engMin, engMax) =>
    engMin + ((raw - rawMin) * (engMax - engMin)) / (rawMax - rawMin);
  /** The same calculation done with 16-bit integers, as on a small PLC: it can overflow. */
  function scaleInt16(raw, rawMin, rawMax, engMin, engMax) {
    const a = wrap16(raw - rawMin);
    const wide = a * (engMax - engMin);
    const b = wrap16(wide);
    const c = Math.trunc(b / (rawMax - rawMin)) + engMin;
    return { value: c, overflow: b !== wide, step: { a, wide, b } };
  }
  const toBits16 = n =>
    ((n & 0xffff) >>> 0)
      .toString(2)
      .padStart(16, '0')
      .replace(/(.{4})(?=.)/g, '$1 ');

  /* ---------- dual-channel emergency stop ---------- */
  /** state: {outputsOn, latched, tDisc}; inp: {estop, reset, stuck:'none'|'ch1', dual}. Returns the next state. */
  function safetyStep(state, inp, dt) {
    const s = Object.assign({ outputsOn: false, latched: false, tDisc: 0 }, state);
    const ch1 = inp.stuck === 'ch1' ? true : !inp.estop;
    const ch2 = !inp.estop;
    const ok = inp.dual ? ch1 && ch2 : ch1;
    const disc = inp.dual && ch1 !== ch2;
    s.tDisc = disc ? s.tDisc + dt : 0;
    if (s.tDisc > 0.5) s.latched = true;
    if (!ok) s.outputsOn = false;
    if (inp.reset && ok && !s.latched && !s.outputsOn) s.outputsOn = true;
    if (s.latched && inp.dual && !disc && ok === false) s.latched = false; // both channels opened together: fault cleared
    s.ch1 = ch1;
    s.ch2 = ch2;
    s.ok = ok;
    s.disc = disc;
    s.danger = !!inp.estop && s.outputsOn;
    s.msg = s.danger
      ? 'DANGER: the E-stop is pressed but the machine is still running. A single contact failed and nothing noticed.'
      : s.latched
        ? 'FAULT: the two channels disagree. The relay locks out and the machine cannot restart until the fault is cleared.'
        : s.outputsOn
          ? 'Safety relay closed: the machine may run.'
          : ok
            ? 'Ready. Press RESET to enable the machine.'
            : 'E-stop pressed: the safety relay has dropped out and the machine is stopped.';
    return s;
  }

  /* ---------- troubleshooting scenarios ---------- */
  const rep = (a, n) => Array(n).fill(a);
  const SCENARIOS = [
    {
      id: 'stop-open',
      title: 'The motor will not start',
      symptom:
        'The operator presses START. The motor never runs. The motor itself and its contactor are fine.',
      src: `[XIC(START) | XIC(MOTOR)] XIC(STOP) XIC(OVL) OTE(MOTOR)`,
      io: { inputs: ['START', 'STOP', 'OVL'], outputs: ['MOTOR'] },
      script: [
        ...rep({ START: false, STOP: false, OVL: true }, 3),
        ...rep({ START: true, STOP: false, OVL: true }, 3)
      ],
      evidence: 'Online view: START = 1, OVL = 1, but STOP = 0 although nobody is touching the STOP button.',
      options: [
        'The START pushbutton is broken',
        'The STOP input reads 0 with nobody pressing it: a broken wire or an open STOP contact',
        'The MOTOR seal-in contact is missing',
        'The PLC is in STOP mode'
      ],
      correct: 1,
      explain:
        'STOP is a normally closed contact, so its input should read 1 when the button is released. It reads 0, so the series path is open and power never reaches the coil. Fail-safe wiring did its job: a broken wire stops the machine. Fix the wire or contact, then test.'
    },
    {
      id: 'ovl',
      title: 'It runs, then stops by itself',
      symptom: 'The motor starts fine, runs for a while, then stops. Pressing START again does nothing.',
      src: `[XIC(START) | XIC(MOTOR)] XIC(STOP) XIC(OVL) OTE(MOTOR)`,
      io: { inputs: ['START', 'STOP', 'OVL'], outputs: ['MOTOR'] },
      script: [
        ...rep({ START: true, STOP: true, OVL: true }, 2),
        ...rep({ START: false, STOP: true, OVL: true }, 4),
        ...rep({ START: true, STOP: true, OVL: false }, 3)
      ],
      evidence: 'Online view: START = 1, STOP = 1, OVL = 0.',
      options: [
        'The seal-in contact has failed',
        'The overload contact is open: the thermal overload has tripped',
        'The program is scanning too slowly',
        'The START button is stuck on'
      ],
      correct: 1,
      explain:
        'OVL is a normally closed overload contact. It reads 0 when the overload relay has tripped, which breaks the series path. Find out WHY it tripped (a jam, a worn bearing, a low supply) before resetting it. Resetting blindly can burn out the motor.'
    },
    {
      id: 'guard',
      title: 'The lamp never comes on',
      symptom: 'START is switched on but the lamp that should come on after 3 seconds never does.',
      src: `XIC(START) XIC(GUARD) TON(T1,3s)\nXIC(T1.DN) OTE(LAMP)`,
      io: { inputs: ['START', 'GUARD'], outputs: ['LAMP'] },
      scanMs: 100,
      script: rep({ START: true, GUARD: false }, 60),
      evidence: 'Online view: START = 1, GUARD = 0, timer accumulated value T1.ACC = 0 and not moving.',
      options: [
        'The lamp has burned out',
        'The timer preset is too long',
        'The guard-door input is 0 (door open or sensor misaligned), so the timer rung is false',
        'The TON instruction is not supported'
      ],
      correct: 2,
      explain:
        'A timer only counts while its rung is true, and the rung needs both START and GUARD. The accumulator stays at 0, which shows the rung is false, not that the timer is slow. The lamp output was never even asked to turn on.'
    },
    {
      id: 'double-coil',
      title: 'The output will not stay on',
      symptom: 'When switch A is on the output Y should be on, but it never turns on (or it flickers).',
      src: `XIC(A) OTE(Y)\nXIC(B) OTE(Y)`,
      io: { inputs: ['A', 'B'], outputs: ['Y'] },
      script: rep({ A: true, B: false }, 5),
      evidence: 'Online view: A = 1, rung 1 is true, but Y = 0. Rung 2 (B = 0) also writes Y.',
      options: [
        'Input A is wired to the wrong terminal',
        'Y is written by two OTE coils: the last rung scanned overwrites the first',
        'The scan time is too short',
        'OTE cannot drive outputs'
      ],
      correct: 1,
      explain:
        'This is the double-coil mistake. Each scan, rung 1 sets Y on, then rung 2 immediately sets it off because B is 0. Only the last write survives to the output. Use ONE coil per output and combine the conditions in parallel branches.'
    },
    {
      id: 'stuck-sensor',
      title: 'The carton counter is stuck at 1',
      symptom: 'The carton counter shows 1 and never goes up, even though many boxes have passed.',
      src: `XIC(PE) CTU(C1,5)\nXIC(C1.DN) OTE(FULL)`,
      io: { inputs: ['PE'], outputs: ['FULL'] },
      script: rep({ PE: true }, 20),
      evidence: 'Online view: PE = 1 continuously, C1.ACC = 1.',
      options: [
        'The counter preset is 1',
        'The photo-eye is stuck ON (dirty lens or misaligned), so there are no new rising edges to count',
        'The counter must be reset every scan',
        'FULL is wired wrongly'
      ],
      correct: 1,
      explain:
        'A counter counts rising edges, one per false-to-true change. If the sensor never goes false there is only ever one edge. Check the sensor: clean the lens, realign it, or replace it. The program is behaving exactly as written.'
    },
    {
      id: 'field-side',
      title: 'The program says ON but nothing moves',
      symptom: 'The online view shows the VALVE output ON and its LED is lit, but the valve does not move.',
      src: `XIC(RUN) OTE(VALVE)`,
      io: { inputs: ['RUN'], outputs: ['VALVE'] },
      script: rep({ RUN: true }, 5),
      evidence: 'Online view: RUN = 1, VALVE = 1, output LED lit. A meter on the output terminal reads 0 V.',
      options: [
        'The ladder logic has a bug',
        'The program did its job; the fault is on the output side: blown fuse, loose wire or output module failure',
        'The input RUN is wrong',
        'The CPU is in the wrong mode'
      ],
      correct: 1,
      explain:
        'The program, the output image and the LED all agree the valve is commanded ON, so the logic is fine. With 0 V at the terminal, look at the output side: fuse, the output module, wiring. Work from the program outwards, and always follow lock-out/tag-out before touching conductors.'
    }
  ];
  /** Run a scenario's script and return the engine so a view can show the final state. */
  function runScenario(sc) {
    const prog = E.parse(sc.src);
    const rt = new E.Runtime(prog, sc.io);
    sc.script.forEach(inp => rt.scan(inp, sc.scanMs || 50));
    return { prog, rt };
  }

  return { wiring, outputFit, LOADS, scaleReal, scaleInt16, toBits16, safetyStep, SCENARIOS, runScenario };
})();
if (typeof module !== 'undefined') module.exports = { PLCCalc };
