// Seven lessons and labs added in v3: batteries, solar, magnets, fuses and breakers,
// voltage drop, power factor, and PLC counters. The More object holds the simplified
// models so they can be tested without a browser (see tests-more.cjs).
const More = {
  // ---------- Fuses and breakers ----------
  appliances: [
    ['lamp', 'Lamp', 0.5],
    ['tv', 'TV', 1],
    ['laptop', 'Laptop charger', 0.8],
    ['microwave', 'Microwave', 10],
    ['dryer', 'Hair dryer', 12.5],
    ['heater', 'Space heater', 12.5],
    ['fault', 'Damaged cord (short circuit)', 500]
  ],
  // ratio = load current / device rating. Qualitative timing only: real devices follow published curves.
  overcurrent: (load, rating) => {
    const ratio = load / rating;
    if (ratio <= 1) return { ratio, opens: false, speed: 'none' };
    if (ratio < 2) return { ratio, opens: true, speed: 'slow' };
    if (ratio < 5) return { ratio, opens: true, speed: 'medium' };
    return { ratio, opens: true, speed: 'fast' };
  },

  // ---------- Electromagnets ----------
  CORE_FACTOR: 20,
  magnet: ({ turns, amps, core, reverse }) => {
    const ampTurns = turns * amps,
      strength = ampTurns * (core ? More.CORE_FACTOR : 1);
    return {
      ampTurns,
      strength,
      clips: Math.min(20, Math.floor(strength / 250)),
      north: reverse ? 'left' : 'right'
    };
  },

  // ---------- Batteries ----------
  cells: {
    alkaline: { name: 'AA alkaline', v: 1.5, ah: 2.5 },
    nimh: { name: 'AA rechargeable (NiMH)', v: 1.2, ah: 2 },
    liion: { name: 'Lithium-ion 18650', v: 3.6, ah: 3 }
  },
  pack: ({ type, series, parallel, watts }) => {
    const c = More.cells[type],
      v = c.v * series,
      ah = c.ah * parallel,
      wh = v * ah;
    return { v, ah, wh, hours: wh / watts, amps: watts / v };
  },

  // ---------- Solar ----------
  solar: ({ rating, sun, angle, shade }) => {
    const dc = rating * (sun / 1000) * Math.cos((angle * Math.PI) / 180) * (1 - shade / 100);
    return { dc: Math.max(0, dc), ac: Math.max(0, dc) * 0.96 };
  },

  // ---------- Voltage drop ----------
  // Approximate resistance of stranded copper conductors, ohms per 1,000 ft (standard wire tables).
  ohmsPerKft: { 14: 3.14, 12: 1.98, 10: 1.24, 8: 0.778, 6: 0.491 },
  // Usual overcurrent limits for small copper conductors (NEC 240.4(D)); see the NEC guide.
  smallLimit: { 14: 15, 12: 20, 10: 30 },
  vdrop: ({ awg, feet, amps, volts }) => {
    const r = (More.ohmsPerKft[awg] * 2 * feet) / 1000,
      drop = amps * r;
    return {
      r,
      drop,
      pct: (drop / volts) * 100,
      atLoad: volts - drop,
      watts: amps * amps * r,
      over: More.smallLimit[awg] !== undefined && amps > More.smallLimit[awg]
    };
  },

  // ---------- Power factor ----------
  pf: ({ watts, pf, volts }) => {
    const va = watts / pf;
    return {
      va,
      amps: va / volts,
      ampsAtUnity: watts / volts,
      vars: Math.sqrt(Math.max(0, va * va - watts * watts)),
      angle: (Math.acos(pf) * 180) / Math.PI
    };
  },

  // ---------- PLC up-counter ----------
  // One scan: count on a rising edge of the sensor (off to on), reset clears the count.
  counterScan: (s, { sensor, reset }, preset) => {
    let acc = s.acc;
    if (reset) acc = 0;
    else if (sensor && !s.prev) acc = Math.min(acc + 1, 99);
    return { acc, prev: sensor, done: acc >= preset };
  }
};

const U3 = {
  osha: 'https://obis.osha.gov/Publications/3075.html',
  emf: 'https://openstax.org/books/university-physics-volume-2/pages/10-1-electromotive-force',
  mag: 'https://openstax.org/books/university-physics-volume-2/pages/12-introduction',
  res: 'https://openstax.org/books/university-physics-volume-2/pages/9-3-resistivity-and-resistance',
  pf: 'https://www.allaboutcircuits.com/textbook/alternating-current/chpt-11/true-reactive-and-apparent-power/',
  plc: 'https://www.allaboutcircuits.com/technical-articles/ladder-logic-programmable-logic-controller/',
  sun: 'https://www.energy.gov/eere/solar/solar-photovoltaic-technology-basics'
};

const MORE_LESSONS = [
  {
    after: 'networks',
    lesson: {
      id: 'batteries',
      title: 'Batteries and cells',
      group: 'Foundations',
      kids: 'A battery stores energy in chemicals and turns it into electricity when a circuit is connected. Line batteries up end to end and the push (voltage) adds up. Put them side by side and they last longer. Never put batteries in your mouth, and tell an adult if one is swollen, leaking, or hot.',
      adult:
        'A cell converts chemical energy to electrical energy; a battery is one or more cells. Cells in series add voltage at the same capacity. Cells in parallel add capacity (ampere-hours) at the same voltage. Stored energy in watt-hours is roughly voltage times ampere-hours. Nominal voltage depends on chemistry: about 1.5 V for alkaline, 1.2 V for NiMH, and 3.6 to 3.7 V for lithium-ion. A shorted cell can deliver very high current, and damaged lithium-ion cells can overheat and burn.',
      steps: [
        'Each cell has a nominal voltage set by its chemistry.',
        'Cells in series: voltages add, capacity stays the same.',
        'Cells in parallel: capacity adds, voltage stays the same.',
        'Energy (Wh) ≈ volts × amp-hours, and run time ≈ energy ÷ load watts.'
      ],
      example:
        'Four 1.5 V, 2.5 Ah AA cells in series make 6 V and 2.5 Ah, which is about 15 Wh. A 3 W load runs about 5 hours in this ideal model; real run time is shorter at higher currents and in the cold.',
      question: 'Two identical 1.5 V cells connected in series give…',
      choices: ['3 V', '1.5 V with double the voltage drop', '0.75 V'],
      correct: 0,
      why: 'Series connections add cell voltages: 1.5 + 1.5 = 3 V.',
      lab: 'battery',
      source: U3.emf
    }
  },
  {
    after: 'batteries',
    lesson: {
      id: 'solar',
      title: 'Solar panels',
      group: 'Foundations',
      kids: 'Solar panels turn sunlight straight into electricity. More sun means more power. Clouds, shade, and pointing the panel the wrong way all mean less. Panels make electricity any time light shines on them, so only trained people work on them.',
      adult:
        'Photovoltaic (PV) cells convert light into direct current. Panels are rated in watts under standard test conditions (1,000 W/m² of sunlight at 25 °C cell temperature). Output falls roughly in proportion to sunlight, falls with the cosine of the angle between the sun and the panel, drops with heat, and can drop sharply with partial shade. An inverter converts DC to AC for the home or grid. A panel in light is always energized, which is why PV systems have special disconnect and shutdown requirements.',
      steps: [
        'Light striking a PV cell frees charges and creates a DC voltage.',
        'Cells are wired into panels, and panels into arrays, to reach useful voltage and power.',
        'Output depends on sunlight strength, angle to the sun, temperature, and shade.',
        'An inverter changes the DC into AC; a little energy is lost in the conversion.'
      ],
      example:
        'A 400 W panel in 500 W/m² of sun, facing the sun squarely, makes about 400 × 500/1000 = 200 W DC in this model. Tilted 60° away from the sun it makes about half of that, 100 W, because cos 60° = 0.5.',
      question: 'What kind of electricity does a solar panel produce directly?',
      choices: ['Direct current (DC)', 'Three-phase AC', '60 Hz AC'],
      correct: 0,
      why: 'PV cells make DC; an inverter is needed to make AC.',
      lab: 'solar',
      source: U3.sun
    }
  },
  {
    after: 'meter',
    lesson: {
      id: 'magnets',
      title: 'Magnets and electromagnets',
      group: 'Foundations',
      kids: 'Magnets pull on iron and have a north and a south end. Opposite ends attract and matching ends push apart. Electricity flowing in a wire makes a magnet too. Wrap the wire into a coil around an iron nail and you get an electromagnet that you can switch on and off.',
      adult:
        'A current in a conductor produces a magnetic field around it. Winding the conductor into a coil concentrates the field; its strength is proportional to ampere-turns (current × number of turns). An iron core greatly increases the field until the iron saturates. Reversing the current reverses the poles. Electromagnets drive relays, contactors, solenoid valves, door locks, loudspeakers, and motors.',
      steps: [
        'Current in a wire makes a magnetic field that circles the wire.',
        'A coil adds the fields of every turn, so more turns or more current means a stronger field.',
        'An iron core concentrates the field far more than air does.',
        'Switch the current off and the electromagnet lets go; reverse it and north and south swap.'
      ],
      example:
        '100 turns carrying 2 A is 200 ampere-turns, the same as 400 turns carrying 0.5 A. A contactor coil uses this effect to pull its contacts closed.',
      question: 'Which change makes an electromagnet stronger?',
      choices: ['More turns of wire', 'Removing the iron core', 'Less current'],
      correct: 0,
      why: 'Field strength grows with ampere-turns, and an iron core concentrates it.',
      lab: 'magnet',
      source: U3.mag
    }
  },
  {
    after: 'ground',
    lesson: {
      id: 'fuses',
      title: 'Fuses and circuit breakers',
      group: 'Single-phase first',
      kids: 'Fuses and circuit breakers are safety guards for the wires in a building. If too much electricity flows, a fuse melts a tiny wire inside and stops it. A breaker flips off instead and can be switched back on by an adult after the problem is fixed. They protect the wires from overheating.',
      adult:
        'Overcurrent devices open a circuit when current exceeds what the conductors can safely carry. A fuse has a metal element that melts; it must be replaced with one of the same type and rating. A thermal-magnetic breaker has a thermal element that responds to sustained overloads (slower for small overloads, faster for large ones) and a magnetic element that trips almost instantly on short circuits; it can be reset after the cause is corrected. Both mainly protect the wiring and equipment. A GFCI is what protects people from shock. Never install a larger fuse or breaker than the wire allows, and treat repeated tripping as a warning.',
      steps: [
        'Every load on the circuit adds to the total current through the fuse or breaker.',
        'Up to its rating, the device stays closed.',
        'A small overload heats the element and opens it after a while; a large overload or short circuit opens it very quickly.',
        'Find and fix the cause, then reset the breaker or replace the fuse with the same rating.'
      ],
      example:
        'A microwave (10 A) and a hair dryer (12.5 A) on one 20 A circuit draw 22.5 A, about 1.1 times the rating: the breaker trips, but it may take a while. A damaged cord that shorts can draw hundreds of amperes and trips it almost instantly.',
      question: 'What should replace a blown 15 A fuse?',
      choices: [
        'A 15 A fuse of the same type',
        'A 30 A fuse so it blows less often',
        'A coin or piece of wire'
      ],
      correct: 0,
      why: 'The rating protects the wire. A larger fuse or a bypass lets the wire overheat.',
      lab: 'fuse',
      source: U3.osha
    }
  },
  {
    after: 'fuses',
    lesson: {
      id: 'vdrop',
      title: 'Voltage drop on long wires',
      group: 'Single-phase first',
      kids: 'Even good wires push back a tiny bit. On a very long cord, some of the electricity’s push gets used up in the wire before it reaches the lamp, and the wire warms up. Thicker wire pushes back less.',
      adult:
        'Conductors have resistance that rises with length and falls with cross-sectional area. Load current through that resistance causes a voltage drop (V = I × R) and heat (P = I²R) in the wire. A two-wire circuit has current in both the outgoing and return conductors, so the path length is twice the one-way distance. Excess drop makes motors run hot and lights dim. A commonly used design target, found in informational notes in the NEC, is about 3% on a branch circuit; it is a recommendation, not a requirement. Larger conductors (smaller AWG numbers) reduce the drop.',
      steps: [
        'Find the wire’s resistance per length from a wire table.',
        'Multiply by the total path: out and back, so 2 × the one-way length.',
        'Multiply that resistance by the current to get the voltage drop.',
        'Divide by the source voltage to get the percentage, and compare with your target.'
      ],
      example:
        '12 AWG copper is about 1.98 Ω per 1,000 ft. A 100 ft run (200 ft of wire) is about 0.40 Ω. At 16 A the drop is about 6.3 V, which is 5.3% of 120 V. Moving to 10 AWG brings it to about 4 V, or 3.3%.',
      question: 'Doubling the length of a circuit, with the same wire and current, makes the voltage drop…',
      choices: ['About twice as large', 'Half as large', 'Unchanged'],
      correct: 0,
      why: 'Resistance is proportional to length, so the drop doubles.',
      lab: 'vdrop',
      source: U3.res
    }
  },
  {
    after: 'voltages',
    lesson: {
      id: 'pfactor',
      title: 'Power factor',
      group: 'Three-phase systems',
      kids: 'Imagine pulling a wagon with a rope held at an angle. Only part of your pull moves the wagon forward. Some machines, like motors, pull current the same way: not all of it does useful work. Power factor tells how much of the pull is useful.',
      adult:
        'In AC circuits with inductance or capacitance, current is out of phase with voltage. Real power P (watts) does work. Reactive power Q (VAR) shuttles energy back and forth in magnetic and electric fields. Apparent power S = V × I (VA) combines them: S² = P² + Q². Power factor is P ÷ S, equal to cos θ for sinusoidal waveforms. Induction motors usually have a lagging power factor. A low power factor means more current for the same real power, which needs larger conductors and causes more loss. Capacitors are often added to correct it.',
      steps: [
        'Real power (W) is the part that does useful work.',
        'Reactive power (VAR) flows back and forth in fields and does no net work.',
        'Apparent power (VA) is volts × amps, the hypotenuse of the power triangle.',
        'Power factor = W ÷ VA. The lower it is, the more current the same work needs.'
      ],
      example:
        'A 2,400 W load on 240 V draws 10 A at power factor 1.0. At power factor 0.8 it needs 3,000 VA, so it draws 12.5 A for the same useful work, with 1,800 VAR of reactive power.',
      question: 'A load uses 800 W and 1,000 VA. Its power factor is…',
      choices: ['0.8', '1.25', '200'],
      correct: 0,
      why: 'Power factor = real power ÷ apparent power = 800 ÷ 1,000 = 0.8.',
      lab: 'pf',
      source: U3.pf
    }
  },
  {
    after: 'seal',
    lesson: {
      id: 'counters',
      title: 'PLC counters',
      group: 'Controls and automation',
      kids: 'A PLC can count things, like boxes passing a sensor on a conveyor. Each time a box arrives, the count goes up by one. When the count reaches the number you set, the PLC does something, like closing the full carton. Then it resets and starts again.',
      adult:
        'An up-counter (CTU) increments its accumulated value (ACC) on each false-to-true transition of its rung, not while the input stays true. When ACC reaches the preset (PRE), the done bit (DN) turns on. A separate reset instruction (RES) clears ACC and DN. Real controllers also offer down-counters and retentive behavior across power cycles.',
      steps: [
        'The sensor input is read every scan.',
        'The counter adds one only when the input changes from off to on (a rising edge).',
        'When the count reaches the preset, the done bit turns on and can drive an output.',
        'A reset input clears the count so the next batch can begin.'
      ],
      example:
        'Preset 6: six boxes pass the photo-eye, ACC reaches 6, DN turns on and the carton pusher runs. A box that stops in front of the sensor counts once, not once per scan.',
      question: 'When does a PLC up-counter add one to its count?',
      choices: [
        'When its input changes from off to on',
        'On every scan while the input is on',
        'Only when the PLC powers up'
      ],
      correct: 0,
      why: 'Counters respond to the rising edge, so one box counts once.',
      lab: 'counter',
      source: U3.plc
    }
  }
];

const MORE_POOLS = {
  batteries: [
    {
      q: 'Two identical cells in parallel give…',
      c: ['The same voltage and about double the capacity', 'Double the voltage', 'Zero volts'],
      a: 0,
      w: 'Parallel cells share voltage and add capacity.'
    },
    {
      q: 'What is the approximate energy of a 12 V, 50 Ah battery?',
      c: ['600 Wh', '62 Wh', '4.2 Wh'],
      a: 0,
      w: 'Energy ≈ 12 V × 50 Ah = 600 Wh.'
    },
    {
      q: 'What is the nominal voltage of a typical lithium-ion cell?',
      c: ['About 3.6 to 3.7 V', 'About 1.2 V', 'About 120 V'],
      a: 0,
      w: 'Lithium-ion cells are nominally about 3.6 to 3.7 V.'
    },
    {
      q: 'Why is shorting a battery dangerous?',
      c: [
        'It can deliver very high current that heats wires and the battery',
        'It makes the battery last longer',
        'It lowers the voltage safely'
      ],
      a: 0,
      w: 'A short has almost no resistance, so current and heat can be very high.'
    },
    {
      q: 'A 30 Wh battery runs a 10 W load for about…',
      c: ['3 hours', '300 hours', '0.3 hours'],
      a: 0,
      w: 'Run time ≈ 30 Wh ÷ 10 W = 3 h in an ideal model.'
    },
    {
      q: 'Six 2 V lead-acid cells in series make…',
      c: ['12 V', '2 V', '6 V'],
      a: 0,
      w: '6 × 2 V = 12 V, which is how a car battery is built.'
    },
    {
      q: 'Why should you not mix old and new batteries in one device?',
      c: [
        'Weaker cells can be driven backward and may leak or overheat',
        'New batteries stop working',
        'It changes the device to AC'
      ],
      a: 0,
      w: 'Unequal cells can be over-discharged or reversed by the stronger ones.'
    },
    {
      q: 'Which unit measures battery capacity?',
      c: ['Ampere-hours (Ah)', 'Ohms', 'Hertz'],
      a: 0,
      w: 'Capacity is the charge a battery can deliver, in ampere-hours.'
    }
  ],
  solar: [
    {
      q: 'What converts a solar panel’s DC into AC for a home?',
      c: ['An inverter', 'A fuse', 'A capacitor alone'],
      a: 0,
      w: 'Inverters convert DC to AC.'
    },
    {
      q: 'A 300 W panel in 500 W/m² sun, facing the sun, makes about…',
      c: ['150 W', '300 W', '600 W'],
      a: 0,
      w: 'Output scales with sunlight: 300 × 500/1000 = 150 W.'
    },
    {
      q: 'Why is a solar panel dangerous to work on in daylight?',
      c: ['It produces voltage whenever light hits it', 'It only works at night', 'It stores AC'],
      a: 0,
      w: 'You cannot switch off the sun; panels in light are energized.'
    },
    {
      q: 'What usually happens to panel output on a very hot day?',
      c: ['It drops somewhat', 'It doubles', 'It becomes AC'],
      a: 0,
      w: 'PV cells are less efficient when hot.'
    },
    {
      q: 'Panel ratings are measured with sunlight of…',
      c: ['1,000 W/m²', '100 W/m²', '10,000 W/m²'],
      a: 0,
      w: 'Standard test conditions use 1,000 W/m² at 25 °C.'
    },
    {
      q: 'Turning a panel 60° away from the sun leaves about what fraction of the output?',
      c: ['Half', 'All of it', 'None'],
      a: 0,
      w: 'Output follows cos θ, and cos 60° = 0.5.'
    },
    {
      q: 'Why can shade on part of a panel cut output a lot?',
      c: [
        'Cells are wired in series strings, so a shaded cell limits the string',
        'Shade turns the panel into AC',
        'Shade adds voltage'
      ],
      a: 0,
      w: 'In a series string the weakest cell limits the current.'
    },
    {
      q: 'About how much power does one PV cell make?',
      c: ['About 1 to 2 W', 'About 1,000 W', 'About 1 MW'],
      a: 0,
      w: 'Single cells make a watt or two, so many are wired into panels.'
    }
  ],
  magnets: [
    {
      q: 'What happens when two north poles face each other?',
      c: ['They push apart', 'They pull together', 'Nothing'],
      a: 0,
      w: 'Like poles repel.'
    },
    {
      q: 'Reversing the current in an electromagnet…',
      c: ['Swaps its north and south poles', 'Makes it stronger', 'Turns it into a battery'],
      a: 0,
      w: 'Field direction follows current direction.'
    },
    {
      q: '200 turns carrying 0.5 A is how many ampere-turns?',
      c: ['100', '400', '200.5'],
      a: 0,
      w: 'Ampere-turns = 200 × 0.5 = 100.'
    },
    {
      q: 'Why does an iron core strengthen an electromagnet?',
      c: [
        'Iron concentrates magnetic field much better than air',
        'Iron stores electricity',
        'Iron adds voltage'
      ],
      a: 0,
      w: 'Iron has high permeability, so it concentrates the field.'
    },
    {
      q: 'Which device uses an electromagnet to close contacts?',
      c: ['A relay or contactor', 'A resistor', 'A fuse'],
      a: 0,
      w: 'Relays and contactors use a coil to pull contacts closed.'
    },
    {
      q: 'What happens to an electromagnet when the current stops?',
      c: ['It loses most of its pull', 'It gets stronger', 'It becomes a permanent magnet always'],
      a: 0,
      w: 'Without current, the coil makes no field.'
    },
    {
      q: 'What surrounds a wire carrying current?',
      c: ['A magnetic field', 'A vacuum', 'Nothing at all'],
      a: 0,
      w: 'Current in a wire produces a magnetic field around it.'
    },
    {
      q: 'Why does adding more iron stop helping beyond a point?',
      c: ['The iron saturates', 'Iron melts at room temperature', 'Iron blocks current'],
      a: 0,
      w: 'Once iron saturates it cannot concentrate much more field.'
    }
  ],
  fuses: [
    {
      q: 'What does a circuit breaker mainly protect?',
      c: [
        'The wiring and equipment from overcurrent',
        'People from every kind of shock',
        'The meter from rain'
      ],
      a: 0,
      w: 'Breakers protect conductors; GFCIs protect people from shock.'
    },
    {
      q: 'Which part of a thermal-magnetic breaker trips almost instantly on a short circuit?',
      c: ['The magnetic element', 'The thermal element', 'The label'],
      a: 0,
      w: 'The magnetic element reacts to very high current.'
    },
    {
      q: 'A 15 A circuit carries 20 A for a while. What usually happens?',
      c: ['The breaker trips after some time', 'Nothing, ever', 'The wire gets colder'],
      a: 0,
      w: 'A moderate overload heats the thermal element until it trips.'
    },
    {
      q: 'A breaker trips every time one appliance runs. What should happen?',
      c: ['Stop using it and have the cause checked', 'Install a bigger breaker', 'Tape the handle on'],
      a: 0,
      w: 'Repeated tripping points to an overload or fault.'
    },
    {
      q: 'What happens inside a fuse when it blows?',
      c: [
        'A metal element melts and opens the circuit',
        'It resets itself',
        'It adds resistance slowly forever'
      ],
      a: 0,
      w: 'A fuse is a one-time device with a melting element.'
    },
    {
      q: 'Lamp 0.5 A, microwave 10 A and space heater 12.5 A on one 20 A circuit total…',
      c: ['23 A, over the rating', '20 A exactly', '12.5 A'],
      a: 0,
      w: '0.5 + 10 + 12.5 = 23 A.'
    },
    {
      q: 'Why is putting a larger fuse in a circuit dangerous?',
      c: ['The wire can overheat before the fuse opens', 'Larger fuses are louder', 'It lowers the voltage'],
      a: 0,
      w: 'The rating is chosen to protect the wire.'
    },
    {
      q: 'Which device is designed to protect a person from a ground-fault shock?',
      c: ['GFCI', 'Standard breaker', 'Fuse holder'],
      a: 0,
      w: 'GFCIs trip on small leakage currents, about 5 mA.'
    }
  ],
  vdrop: [
    {
      q: 'Which wire has less resistance for the same length?',
      c: ['10 AWG', '14 AWG', 'They are equal'],
      a: 0,
      w: 'Smaller AWG numbers are thicker wires with less resistance.'
    },
    {
      q: 'Why is the wire length doubled in a two-wire voltage-drop calculation?',
      c: ['Current flows out and back', 'Wires are always folded', 'Voltage doubles'],
      a: 0,
      w: 'The circuit path includes the outgoing and return conductors.'
    },
    {
      q: 'A 0.5 Ω wire path carries 10 A. The voltage drop is…',
      c: ['5 V', '0.05 V', '20 V'],
      a: 0,
      w: 'V = I × R = 10 × 0.5 = 5 V.'
    },
    {
      q: '6 V of drop on a 120 V circuit is what percent?',
      c: ['5%', '6%', '0.5%'],
      a: 0,
      w: '6 ÷ 120 = 0.05 = 5%.'
    },
    {
      q: 'What is a common effect of excessive voltage drop on a motor?',
      c: ['It runs hotter and may struggle to start', 'It runs faster than rated', 'Nothing'],
      a: 0,
      w: 'Low voltage makes motors draw more current and heat.'
    },
    {
      q: 'The 3% voltage-drop figure in the NEC informational notes is…',
      c: ['A recommendation, not a requirement', 'A strict legal limit everywhere', 'A breaker rating'],
      a: 0,
      w: 'Informational notes explain good practice; they are not enforceable rules.'
    },
    {
      q: 'Doubling the current in the same wire makes the voltage drop…',
      c: ['Double', 'Half', 'Four times'],
      a: 0,
      w: 'V = I × R, so the drop is proportional to current.'
    },
    {
      q: 'Where does the "lost" voltage go in a long wire?',
      c: [
        'It becomes heat in the wire',
        'It disappears with no effect',
        'It returns to the utility as extra power'
      ],
      a: 0,
      w: 'Power lost in the wire is I²R, which heats it.'
    }
  ],
  pfactor: [
    {
      q: 'Which unit measures reactive power?',
      c: ['VAR', 'Watt', 'Ohm'],
      a: 0,
      w: 'Reactive power is volt-amperes reactive (VAR).'
    },
    {
      q: 'At power factor 1.0, apparent power equals…',
      c: ['Real power', 'Zero', 'Reactive power'],
      a: 0,
      w: 'With no reactive power, S = P.'
    },
    {
      q: 'What kind of load usually has a lagging power factor?',
      c: ['An induction motor', 'An incandescent lamp', 'A resistive heater'],
      a: 0,
      w: 'Motors are inductive, so current lags voltage.'
    },
    {
      q: 'What is often added to correct a lagging power factor?',
      c: ['Capacitors', 'More motors', 'Longer wires'],
      a: 0,
      w: 'Capacitors supply reactive power locally.'
    },
    {
      q: 'A 1,200 W load at power factor 0.6 needs how many VA?',
      c: ['2,000 VA', '720 VA', '1,200 VA'],
      a: 0,
      w: 'S = P ÷ PF = 1,200 ÷ 0.6 = 2,000 VA.'
    },
    {
      q: 'Why do utilities care about low power factor?',
      c: [
        'It needs more current for the same work, loading wires and transformers',
        'It lowers voltage to zero',
        'It makes meters run backward'
      ],
      a: 0,
      w: 'Extra current means larger equipment and more losses.'
    },
    {
      q: 'P = 900 W and S = 1,500 VA. What is Q?',
      c: ['1,200 VAR', '600 VAR', '2,400 VAR'],
      a: 0,
      w: 'Q = √(1,500² − 900²) = 1,200 VAR.'
    },
    {
      q: 'For sinusoidal waves, power factor equals…',
      c: ['cos θ, the cosine of the phase angle', 'tan θ', 'The frequency'],
      a: 0,
      w: 'In the power triangle, P/S = cos θ.'
    }
  ],
  counters: [
    {
      q: 'What does the done bit (DN) of an up-counter mean?',
      c: ['The count has reached the preset', 'The PLC is off', 'The input is broken'],
      a: 0,
      w: 'DN turns on when ACC ≥ PRE.'
    },
    {
      q: 'What clears a counter’s accumulated value?',
      c: ['A reset instruction', 'Turning the sensor on', 'A timer finishing by itself always'],
      a: 0,
      w: 'A RES instruction sets ACC back to zero.'
    },
    {
      q: 'A box stops in front of the sensor for 50 scans. How many counts does it add?',
      c: ['1', '50', '0'],
      a: 0,
      w: 'Only the off-to-on change counts.'
    },
    {
      q: 'Preset 5, ACC 4. One more box passes. What happens?',
      c: ['ACC becomes 5 and DN turns on', 'ACC resets to 0', 'Nothing'],
      a: 0,
      w: 'ACC reaches the preset, so DN turns on.'
    },
    {
      q: 'What is a rising edge?',
      c: ['An input changing from off to on', 'An input staying on', 'A voltage above 480 V'],
      a: 0,
      w: 'A rising edge is the false-to-true transition.'
    },
    {
      q: 'Which instruction counts down instead of up?',
      c: ['CTD', 'CTU', 'TON'],
      a: 0,
      w: 'CTD is a down-counter; CTU counts up; TON is an on-delay timer.'
    },
    {
      q: 'Why might a counter keep its value through a power loss?',
      c: ['Counters are often retentive', 'Counters store energy in capacitors for work', 'They never do'],
      a: 0,
      w: 'Many PLC counters are retentive so production counts survive outages.'
    },
    {
      q: 'In a carton line, what typically happens after DN turns on?',
      c: [
        'An output acts, then the counter is reset',
        'The conveyor speeds up forever',
        'The sensor is unplugged'
      ],
      a: 0,
      w: 'The done bit drives an action, then a reset starts the next batch.'
    }
  ]
};

const MORE_LABS = [
  {
    id: 'battery',
    title: 'Battery pack builder',
    after: 'parallel',
    render(p, h) {
      const { $, sl, out } = h,
        opts = Object.entries(More.cells)
          .map(([k, c]) => `<option value="${k}">${c.name} (${c.v} V, ${c.ah} Ah)</option>`)
          .join('');
      p.innerHTML = `<h3>Battery pack builder</h3><p class="challenge">Goal: build a pack of about 12 V that runs a 6 W light for at least 4 hours. Predict how many cells you need in series and how many strings in parallel.</p><div class="controls"><label>Cell type<select id="btType">${opts}</select></label>${sl('btS', 'Cells in series', 1, 8, 4)}${sl('btP', 'Strings in parallel', 1, 4, 1)}${sl('btW', 'Load (W)', 1, 40, 6)}</div><svg id="btSvg" class="visual" viewBox="0 0 900 90" role="img" aria-label="Battery cells arranged in series rows and parallel strings"></svg><div class="readout" id="labResult" role="status"></div><p>Ideal model: real capacity falls at high current and in the cold. Never short, crush, or puncture a real battery.</p>`;
      const u = () => {
        const type = $('btType').value,
          s = +$('btS').value,
          q = +$('btP').value,
          w = +$('btW').value,
          r = More.pack({ type, series: s, parallel: q, watts: w });
        $('btSValue').textContent = s;
        $('btPValue').textContent = q;
        $('btWValue').textContent = w + ' W';
        let g = '';
        for (let j = 0; j < q; j++)
          for (let i = 0; i < s; i++) {
            const x = 60 + i * 100,
              y = 25 + j * 50;
            g += `<rect x="${x}" y="${y}" width="80" height="34" rx="6" fill="#352f2a" stroke="#ffda75" stroke-width="2"/><rect x="${x + 80}" y="${y + 11}" width="6" height="12" fill="#ffda75"/><text x="${x + 40}" y="${y + 22}" text-anchor="middle" fill="#faf9f7" font-size="12">${More.cells[type].v} V</text>`;
          }
        $('btSvg').setAttribute('viewBox', `0 0 900 ${40 + q * 50}`);
        $('btSvg').innerHTML = g;
        const goal = Math.abs(r.v - 12) <= 1 && w === 6 && r.hours >= 4;
        out(
          `Pack: ${r.v.toFixed(1)} V, ${r.ah.toFixed(1)} Ah, ${r.wh.toFixed(1)} Wh. At ${w} W it draws about ${r.amps.toFixed(2)} A and runs about ${r.hours.toFixed(1)} hours. ` +
            (goal ? 'Goal reached!' : 'Series adds volts; parallel adds amp-hours.')
        );
      };
      $('btType').onchange = u;
      $('btS').oninput = $('btP').oninput = $('btW').oninput = u;
      u();
    }
  },
  {
    id: 'solar',
    title: 'Solar panel',
    after: 'battery',
    render(p, h) {
      const { $, sl, out } = h;
      p.innerHTML = `<h3>Solar panel output</h3><p class="challenge">Goal: get at least 300 W AC from a 400 W panel. Then add shade and see how fast it falls.</p><div class="controls">${sl('soSun', 'Sunlight (W/m²)', 0, 1000, 600, 50)}${sl('soAng', 'Angle away from the sun (°)', 0, 90, 30, 5)}${sl('soShade', 'Shade (%)', 0, 100, 0, 5)}</div><svg id="soSvg" class="visual" viewBox="0 0 900 240" role="img" aria-label="Sun, tilted panel, and output bar"></svg><div class="readout" id="labResult" role="status"></div><p>Simplified: real partial shade can cut output more than its share because cells are wired in series. Panels in light are always energized.</p>`;
      const u = () => {
        const sun = +$('soSun').value,
          ang = +$('soAng').value,
          sh = +$('soShade').value,
          r = More.solar({ rating: 400, sun, angle: ang, shade: sh });
        $('soSunValue').textContent = sun + ' W/m²';
        $('soAngValue').textContent = ang + '°';
        $('soShadeValue').textContent = sh + '%';
        // Sun ray from the sun to the panel centre; the panel face is perpendicular to it at 0°.
        const sx = 90,
          sy = 60,
          cx = 330,
          cy = 140,
          ray = Math.atan2(cy - sy, cx - sx),
          face = ray + Math.PI / 2 + (ang * Math.PI) / 180,
          len = 70,
          nx = Math.cos(face + Math.PI / 2),
          ny = Math.sin(face + Math.PI / 2);
        $('soSvg').innerHTML =
          `<circle cx="${sx}" cy="${sy}" r="${18 + sun / 50}" fill="#ffda75" opacity="${0.25 + sun / 1400}"/>` +
          `<path d="M${sx} ${sy}L${cx} ${cy}" stroke="#ffda75" stroke-width="2" stroke-dasharray="6 6" opacity="${sun ? 0.8 : 0.2}"/>` +
          `<line x1="${cx - len * Math.cos(face)}" y1="${cy - len * Math.sin(face)}" x2="${cx + len * Math.cos(face)}" y2="${cy + len * Math.sin(face)}" stroke="#82e8a4" stroke-width="12" stroke-linecap="round"/>` +
          `<path d="M${cx} ${cy}l${22 * nx} ${22 * ny}" stroke="#eae3d7" stroke-width="3"/>` +
          (sh
            ? `<rect x="${cx - 80}" y="40" width="${(160 * sh) / 100}" height="180" fill="#000" opacity=".4"/>`
            : '') +
          `<text x="${cx}" y="232" text-anchor="middle" fill="#ddd2c0" font-size="13">The short line shows which way the panel faces</text>` +
          `<rect x="560" y="200" width="300" height="20" rx="6" fill="#211d1a" stroke="#b0a79b"/><rect x="560" y="200" width="${(r.ac / 400) * 300}" height="20" rx="6" fill="#82e8a4"/><text x="560" y="190" fill="#eae3d7" font-size="14">AC output ${r.ac.toFixed(0)} W of 400 W rated</text>`;
        out(
          `DC from the panel: 400 × ${sun}/1000 × cos ${ang}° × ${100 - sh}% = ${r.dc.toFixed(0)} W. After a 96% efficient inverter: ${r.ac.toFixed(0)} W AC. ` +
            (r.ac >= 300 ? 'Goal reached!' : 'More sun, a smaller angle, and less shade all help.')
        );
      };
      $('soSun').oninput = $('soAng').oninput = $('soShade').oninput = u;
      u();
    }
  },
  {
    id: 'magnet',
    title: 'Build an electromagnet',
    after: 'capacitor',
    render(p, h) {
      const { $, sl, out } = h;
      p.innerHTML = `<h3>Build an electromagnet</h3><p class="challenge">Goal: lift all 20 paper clips using as little current as you can. Predict whether the iron core or more turns helps more.</p><div class="controls">${sl('emN', 'Turns of wire', 10, 300, 50, 10)}${sl('emI', 'Current (A)', 0, 2, 0.5, 0.1)}<label><input id="emCore" type="checkbox"> Iron core inside the coil</label><label><input id="emRev" type="checkbox"> Reverse the current</label></div><svg id="emSvg" class="visual" viewBox="0 0 900 240" role="img" aria-label="A coil of wire with paper clips hanging from it"></svg><div class="readout" id="labResult" role="status"></div><p>Simplified: here iron multiplies the field by a fixed ${More.CORE_FACTOR}. Real iron multiplies it by hundreds or more until it saturates.</p>`;
      const u = () => {
        const turns = +$('emN').value,
          amps = +$('emI').value,
          core = $('emCore').checked,
          reverse = $('emRev').checked,
          r = More.magnet({ turns, amps, core, reverse });
        $('emNValue').textContent = turns;
        $('emIValue').textContent = amps.toFixed(1) + ' A';
        let g = core ? '<rect x="250" y="70" width="400" height="40" rx="6" fill="#b0a79b"/>' : '';
        const loops = Math.min(30, Math.round(turns / 10));
        for (let i = 0; i < loops; i++)
          g += `<ellipse cx="${270 + (i * 360) / Math.max(loops - 1, 1)}" cy="90" rx="8" ry="34" fill="none" stroke="${amps ? '#ffb98f' : '#706962'}" stroke-width="3"/>`;
        g += `<text x="225" y="96" text-anchor="end" fill="#faf9f7" font-size="20">${r.north === 'left' ? 'N' : 'S'}</text><text x="675" y="96" fill="#faf9f7" font-size="20">${r.north === 'right' ? 'N' : 'S'}</text>`;
        for (let k = 0; k < r.clips; k++)
          g += `<path d="M${290 + k * 17} 128v40a5 5 0 0 0 10 0v-32" fill="none" stroke="#eae3d7" stroke-width="2"/>`;
        $('emSvg').innerHTML = g;
        out(
          `${turns} turns × ${amps.toFixed(1)} A = ${r.ampTurns.toFixed(0)} ampere-turns${core ? ` × ${More.CORE_FACTOR} for the iron core` : ''}. Clips lifted: ${r.clips} of 20. North pole on the ${r.north}. ` +
            (r.clips === 20
              ? 'Goal reached!'
              : amps === 0
                ? 'No current, no magnet.'
                : core
                  ? 'Try more turns or more current.'
                  : 'Try more turns, more current, or an iron core.')
        );
      };
      $('emN').oninput = $('emI').oninput = u;
      $('emCore').onchange = $('emRev').onchange = u;
      u();
    }
  },
  {
    id: 'fuse',
    title: 'Fuse or breaker',
    after: 'ground',
    render(p, h) {
      const { $, out } = h;
      p.innerHTML = `<h3>Fuse or breaker</h3><p class="challenge">Goal: turn on as many appliances as you can without opening the circuit. Then try the damaged cord and see how the protection reacts.</p><div class="controls"><label>Protection<select id="fuDev"><option value="breaker">Circuit breaker</option><option value="fuse">Fuse</option></select></label><label>Rating<select id="fuRate"><option value="15">15 A</option><option value="20" selected>20 A</option></select></label>${More.appliances.map(([k, t, a]) => `<label><input type="checkbox" id="fu_${k}"> ${t} (${a} A)</label>`).join('')}</div><div class="row"><button id="fuFix" disabled>Reset breaker</button></div><div class="readout" id="labResult" role="status"></div><p>Virtual 120 V circuit. Timing words are approximate; real devices follow published time-current curves. Never replace a fuse with a larger one or bypass protection.</p>`;
      let open = false,
        replaced = 0;
      const total = () => More.appliances.reduce((s, [k, , a]) => s + ($('fu_' + k).checked ? a : 0), 0);
      const label = () => ($('fuDev').value === 'fuse' ? 'Replace fuse (same rating)' : 'Reset breaker');
      const u = () => {
        const load = total(),
          rating = +$('fuRate').value,
          dev = $('fuDev').value,
          r = More.overcurrent(load, rating);
        $('fuFix').textContent = label();
        if (open) {
          $('fuFix').disabled = false;
          out(
            `The ${dev} is open, so everything is off. Turn off appliances until the total is ${rating} A or less, then ${dev === 'fuse' ? 'replace the fuse with the same rating' : 'reset the breaker'}.` +
              (dev === 'fuse' ? ` Fuses used: ${replaced}.` : '')
          );
          return;
        }
        $('fuFix').disabled = true;
        if (!r.opens) {
          out(
            `Total ${load.toFixed(1)} A on a ${rating} A ${dev}: ${load ? 'everything runs.' : 'nothing is on.'}`
          );
          return;
        }
        open = true;
        const how = {
          slow: `That is ${r.ratio.toFixed(1)} times the rating, a small overload: it ${dev === 'fuse' ? 'blows' : 'trips'}, but it can take minutes or longer.`,
          medium: `That is ${r.ratio.toFixed(1)} times the rating: it ${dev === 'fuse' ? 'blows' : 'trips'} within seconds to a minute or so.`,
          fast: `That is ${r.ratio.toFixed(0)} times the rating, a short circuit: ${dev === 'fuse' ? 'the fuse element melts' : 'the magnetic trip opens the breaker'} in a fraction of a second.`
        }[r.speed];
        $('fuFix').disabled = false;
        out(`Total ${load.toFixed(1)} A on a ${rating} A ${dev}. ${how} The circuit is now off.`);
      };
      $('fuFix').onclick = () => {
        if ($('fuDev').value === 'fuse') replaced++;
        open = false;
        u();
      };
      More.appliances.forEach(([k]) => ($('fu_' + k).onchange = u));
      $('fuDev').onchange = $('fuRate').onchange = () => {
        open = false;
        u();
      };
      u();
    }
  },
  {
    id: 'vdrop',
    title: 'Voltage drop',
    after: 'fuse',
    render(p, h) {
      const { $, sl, out } = h;
      p.innerHTML = `<h3>Voltage drop on a long run</h3><p class="challenge">Goal: feed a 16 A load 150 ft away on 120 V with no more than 3% drop. Which wire size do you need?</p><div class="controls"><label>Copper wire size<select id="vdAwg"><option value="14">14 AWG</option><option value="12" selected>12 AWG</option><option value="10">10 AWG</option><option value="8">8 AWG</option><option value="6">6 AWG</option></select></label>${sl('vdFt', 'One-way length (ft)', 10, 300, 100, 10)}${sl('vdA', 'Load current (A)', 1, 30, 16)}</div><svg id="vdSvg" class="visual" viewBox="0 0 900 200" role="img" aria-label="Source, long wire run, and load with voltages"></svg><div class="readout" id="labResult" role="status"></div><p>Approximate stranded-copper resistance from standard wire tables; temperature and terminations ignored. The 3% figure is a common recommendation, not a code requirement.</p>`;
      const u = () => {
        const awg = +$('vdAwg').value,
          feet = +$('vdFt').value,
          amps = +$('vdA').value,
          r = More.vdrop({ awg, feet, amps, volts: 120 });
        $('vdFtValue').textContent = feet + ' ft';
        $('vdAValue').textContent = amps + ' A';
        const col = r.pct <= 3 ? '#82e8a4' : r.pct <= 5 ? '#ffda75' : '#ff9f6a';
        $('vdSvg').innerHTML =
          `<rect x="40" y="60" width="120" height="80" rx="10" fill="#352f2a" stroke="#b0a79b"/><text x="100" y="105" text-anchor="middle" fill="#faf9f7">120 V</text>` +
          `<path d="M160 80H740M160 120H740" stroke="${col}" stroke-width="${2 + (14 - awg) / 2 + 2}"/>` +
          `<rect x="740" y="60" width="120" height="80" rx="10" fill="#352f2a" stroke="#b0a79b"/><text x="800" y="105" text-anchor="middle" fill="#faf9f7">${r.atLoad.toFixed(1)} V</text>` +
          `<text x="450" y="60" text-anchor="middle" fill="#eae3d7" font-size="14">${feet} ft out and ${feet} ft back, ${awg} AWG</text>`;
        const goal = feet === 150 && amps === 16 && r.pct <= 3;
        out(
          `Wire path ${2 * feet} ft × ${More.ohmsPerKft[awg]} Ω per 1,000 ft = ${r.r.toFixed(3)} Ω. Drop = ${amps} A × ${r.r.toFixed(3)} Ω = ${r.drop.toFixed(1)} V (${r.pct.toFixed(1)}%). The load gets ${r.atLoad.toFixed(1)} V and the wire turns ${r.watts.toFixed(0)} W into heat. ` +
            (r.over
              ? `Warning: ${amps} A is above the usual ${More.smallLimit[awg]} A limit for ${awg} AWG copper (see the NEC guide). `
              : '') +
            (goal
              ? 'Goal reached!'
              : r.pct > 3
                ? 'Try a thicker wire (smaller AWG number) or a shorter run.'
                : 'Within the 3% target.')
        );
      };
      $('vdAwg').onchange = u;
      $('vdFt').oninput = $('vdA').oninput = u;
      u();
    }
  },
  {
    id: 'pf',
    title: 'Power factor',
    after: 'volts',
    render(p, h) {
      const { $, sl, out } = h;
      p.innerHTML = `<h3>Power factor and the power triangle</h3><p class="challenge">Goal: keep the same 2,400 W of useful work and lower the current to 11 A or less by raising the power factor.</p><div class="controls">${sl('pfW', 'Real power (W)', 500, 5000, 2400, 100)}${sl('pfF', 'Power factor', 0.5, 1, 0.7, 0.05)}</div><svg id="pfSvg" class="visual" viewBox="0 0 900 260" role="img" aria-label="Power triangle of real, reactive and apparent power"></svg><div class="readout" id="labResult" role="status"></div><p>240 V single-phase, sinusoidal waveforms. Lagging power factor, as from a motor.</p>`;
      const u = () => {
        const w = +$('pfW').value,
          f = +$('pfF').value,
          r = More.pf({ watts: w, pf: f, volts: 240 });
        $('pfWValue').textContent = w + ' W';
        $('pfFValue').textContent = f.toFixed(2);
        const k = 600 / 10000,
          x0 = 80,
          y0 = 220,
          px = x0 + w * k,
          qy = y0 - r.vars * k;
        $('pfSvg').innerHTML =
          `<path d="M${x0} ${y0}H${px}" stroke="#82e8a4" stroke-width="5"/><path d="M${px} ${y0}V${qy}" stroke="#e0d6c5" stroke-width="5" stroke-dasharray="10 6"/><path d="M${x0} ${y0}L${px} ${qy}" stroke="#ffda75" stroke-width="5"/>` +
          `<text x="${(x0 + px) / 2}" y="${y0 + 24}" text-anchor="middle" fill="#82e8a4" font-size="14">Real ${w} W</text><text x="${px + 10}" y="${(y0 + qy) / 2}" fill="#e0d6c5" font-size="14">Reactive ${r.vars.toFixed(0)} VAR</text><text x="${(x0 + px) / 2 - 20}" y="${(y0 + qy) / 2 - 12}" text-anchor="end" fill="#ffda75" font-size="14">Apparent ${r.va.toFixed(0)} VA</text>`;
        out(
          `Apparent power = ${w} ÷ ${f.toFixed(2)} = ${r.va.toFixed(0)} VA. Current = ${r.va.toFixed(0)} ÷ 240 = ${r.amps.toFixed(1)} A (at power factor 1.0 it would be ${r.ampsAtUnity.toFixed(1)} A). Reactive power ${r.vars.toFixed(0)} VAR, phase angle ${r.angle.toFixed(0)}°. ` +
            (w === 2400 && r.amps <= 11
              ? 'Goal reached!'
              : 'A higher power factor needs less current for the same work.')
        );
      };
      $('pfW').oninput = $('pfF').oninput = u;
      u();
    }
  },
  {
    id: 'counter',
    title: 'PLC: counter',
    after: 'logic',
    render(p, h) {
      const { $, sl, out } = h;
      p.innerHTML = `<h3>PLC up-counter</h3><p class="challenge">Goal: fill a carton. Block and clear the sensor once per box. Then try leaving the sensor blocked and running several scans: does it count again?</p><div class="controls">${sl('ctPre', 'Preset (boxes per carton)', 1, 10, 6)}</div><div class="row"><button id="ctSens" aria-pressed="false">Sensor blocked: no</button><button id="ctScan">Run one scan</button><button id="ctRes">Reset count</button></div><pre id="ctRung"></pre><div class="readout" id="labResult" role="status"></div><p>Simplified CTU: counts each off-to-on change of the sensor, seen at a scan. Not a real controller.</p>`;
      let s = { acc: 0, prev: false, done: false },
        sensor = false,
        reset = false,
        scans = 0;
      const show = msg => {
        const pre = +$('ctPre').value;
        s.done = s.acc >= pre;
        $('ctPreValue').textContent = pre;
        const rung = (a, b) => '|--' + a.padEnd(16, '-') + b.padEnd(28, '-') + '--|';
        $('ctRung').textContent = [
          rung('[ BOX SENSOR ]', `( CTU  PRE ${pre}  ACC ${s.acc} )`),
          rung('[ CTU.DN ]', `( PUSHER ${s.done ? 'ON' : 'OFF'} )`),
          rung('[ RESET ]', '( RES )')
        ].join('\n');
        out(
          `${msg || ''}Sensor ${sensor ? 'blocked' : 'clear'}. Count ${s.acc} of ${pre}. ${s.done ? 'Done bit ON: carton full, the pusher runs. Press Reset count for the next carton.' : 'Done bit OFF.'} Scans run: ${scans}.`
        );
      };
      const scan = () => {
        s = More.counterScan(s, { sensor, reset }, +$('ctPre').value);
        reset = false;
        scans++;
      };
      $('ctSens').onclick = () => {
        sensor = !sensor;
        $('ctSens').setAttribute('aria-pressed', String(sensor));
        $('ctSens').textContent = 'Sensor blocked: ' + (sensor ? 'yes' : 'no');
        scan();
        show();
      };
      $('ctScan').onclick = () => {
        const before = s.acc;
        scan();
        show(s.acc === before && sensor ? 'Still blocked, so no new count. ' : '');
      };
      $('ctRes').onclick = () => {
        reset = true;
        scan();
        show('Reset. ');
      };
      $('ctPre').oninput = () => show();
      show('Ready. ');
    }
  }
];

if (typeof EXTRA !== 'undefined') {
  MORE_LESSONS.forEach(e => EXTRA.push(e));
  Object.assign(POOLS, MORE_POOLS);
}
if (typeof EXTRA_LABS !== 'undefined') MORE_LABS.forEach(l => EXTRA_LABS.push(l));
if (typeof module !== 'undefined') module.exports = { More, MORE_LESSONS, MORE_POOLS, MORE_LABS };
