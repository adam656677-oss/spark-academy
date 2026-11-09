const EXTRA = [
  {
    after: 'single',
    lesson: {
      id: 'split',
      title: 'Home power: split-phase 120/240 V',
      group: 'Single-phase first',
      kids: 'Most US homes get power from a transformer outside. It gives the house two hot lines and one neutral line. Lamps use 120 volts. Big machines like dryers use 240 volts.',
      adult:
        'A typical US home service is single-phase, three-wire: a center-tapped transformer winding gives two hot conductors and a neutral. Each hot is about 120 V to neutral. The hots are opposite in polarity (180° apart), so hot-to-hot is about 240 V. Lights and general outlets use one hot and neutral. Large loads such as ranges, dryers, and water heaters often use both hots. It is still single-phase, not two-phase or three-phase.',
      steps: [
        'A transformer winding has a center tap connected to the neutral.',
        'Each end of the winding is a hot line, about 120 V from the neutral.',
        'The two hots are opposite in polarity (180° apart), so between them the voltage is about 240 V.',
        'Each load connects where it gets the voltage it needs: 120 V from hot to neutral, or 240 V from hot to hot.'
      ],
      example:
        'With 120 V RMS from each hot to neutral, hot 1 follows +sin θ and hot 2 follows −sin θ. The difference is 2 sin θ, twice as large: about 240 V RMS, or about 339 V peak.',
      question: 'Between the two hot conductors of a typical US home service, the nominal voltage is…',
      choices: ['120 V', '240 V', '480 V'],
      correct: 1,
      why: 'The two hots are 180° apart, so their difference is twice one hot-to-neutral voltage.',
      lab: 'split',
      source: 'https://www.osha.gov/electrical/glossary'
    }
  }
];
const LAB_MAP = { transistor: null, connections: null, motors: null };
const POOLS = {
  safety: [
    {
      q: 'A child finds a damaged appliance cord with exposed copper. What is the safest choice?',
      c: [
        'Pull on it to see if it still works',
        'Stay away and tell a trusted adult',
        'Cover it with a wet towel'
      ],
      a: 1,
      w: 'Damaged cords can be dangerous. Stay away and tell a trusted adult.'
    },
    {
      q: 'After a normal stop button is pressed, what can still make equipment dangerous?',
      c: ['Stored energy and power still connected', 'Nothing at all', 'Only the paint color'],
      a: 0,
      w: 'A control stop does not remove all hazardous energy.'
    },
    {
      q: 'Does finishing this website qualify someone to work on electrical equipment?',
      c: ['Yes', 'No, real work needs proper training and authorization', 'Only if they are over 18'],
      a: 1,
      w: 'This site teaches concepts and is not a qualification.'
    }
  ],
  single: [
    {
      q: 'What does one cycle of a sine wave mean?',
      c: ['One full repeat of the waveform', 'One volt of pressure', 'One wire in a cable'],
      a: 0,
      w: 'A cycle is one complete repetition of the waveform.'
    },
    {
      q: 'A sine wave has an RMS value of 120 V. About what is its peak?',
      c: ['120 V', 'About 170 V', 'About 85 V'],
      a: 1,
      w: 'Peak = 1.414 × RMS, so 120 V RMS peaks near 170 V.'
    },
    {
      q: 'A 50 Hz waveform completes how many cycles in 2 seconds?',
      c: ['50', '100', '25'],
      a: 1,
      w: '50 cycles per second × 2 seconds = 100 cycles.'
    }
  ],
  split: [
    {
      q: 'Which two conductors would a typical lamp circuit in a US home connect between?',
      c: ['A hot and the neutral', 'Two neutrals', 'Two ground wires'],
      a: 0,
      w: 'Ordinary 120 V loads connect from one hot to the neutral.'
    },
    {
      q: 'Why is a typical US home service still called single-phase?',
      c: [
        'Both hot voltages come from one winding and are not spaced 120° apart',
        'It only has one wire',
        'It only works at night'
      ],
      a: 0,
      w: 'Both hots come from one center-tapped winding. Three-phase has three voltages spaced 120° apart.'
    },
    {
      q: 'How are the two hot voltages related in time?',
      c: ['They are in step (0°)', 'They are opposite in polarity (180° apart)', 'They are 120° apart'],
      a: 1,
      w: 'The two ends of a center-tapped winding are opposite in polarity, so they are 180° apart.'
    }
  ],
  circuit: [
    {
      q: 'Which part of the lamp circuit supplies energy?',
      c: ['The source (battery)', 'The open switch', 'The air gap'],
      a: 0,
      w: 'The source maintains the potential difference that drives the circuit.'
    },
    {
      q: 'What is electric current?',
      c: ['The rate of charge flow', 'Stored energy', 'Resistance measured in ohms'],
      a: 0,
      w: 'Current is how fast charge flows, measured in amperes.'
    },
    {
      q: 'Which statement about voltage is correct?',
      c: [
        'It is the potential difference between two points',
        'It is the same as current',
        'It is measured in ohms'
      ],
      a: 0,
      w: 'Voltage is potential difference, measured in volts.'
    }
  ],
  ohm: [
    {
      q: 'The voltage across the same ideal resistor doubles. What happens to current?',
      c: ['It halves', 'It doubles', 'It stays the same'],
      a: 1,
      w: 'I = V/R, so double voltage gives double current.'
    },
    {
      q: 'What is the ideal current when 12 V is across 600 Ω?',
      c: ['72 mA', '20 mA', '0.5 A'],
      a: 1,
      w: '12 ÷ 600 = 0.020 A = 20 mA.'
    },
    {
      q: 'In what unit is resistance measured?',
      c: ['Ohms', 'Amperes', 'Volts'],
      a: 0,
      w: 'Resistance is measured in ohms (Ω).'
    }
  ],
  networks: [
    {
      q: 'Two equal resistors are connected in series. Compared with one resistor, the total resistance is…',
      c: ['Half', 'Twice', 'The same'],
      a: 1,
      w: 'Series resistances add, so two equal resistors double the resistance.'
    },
    {
      q: 'In an ideal parallel circuit, every branch has…',
      c: ['The same voltage across it', 'The same current always', 'Zero voltage'],
      a: 0,
      w: 'Parallel branches connect across the same two points.'
    },
    {
      q: 'Adding another identical branch in parallel across an ideal source makes the source current…',
      c: ['Smaller', 'Larger', 'Zero'],
      a: 1,
      w: 'More parallel paths lower the equivalent resistance, so source current rises.'
    }
  ],
  power: [
    {
      q: 'Which unit is commonly used to measure household energy use?',
      c: ['Kilowatt-hour', 'Watt', 'Volt'],
      a: 0,
      w: 'Utilities bill energy in kilowatt-hours.'
    },
    {
      q: 'A DC resistive load draws 2 A at 12 V. What is its power?',
      c: ['24 W', '6 W', '14 W'],
      a: 0,
      w: 'P = V × I = 12 × 2 = 24 W.'
    },
    {
      q: 'A 100 W device runs for 5 hours. How much energy does it use?',
      c: ['500 Wh', '20 Wh', '105 Wh'],
      a: 0,
      w: 'Energy = power × time = 100 W × 5 h = 500 Wh.'
    }
  ],
  led: [
    {
      q: 'In our simple model, an LED connected backward…',
      c: ['Does not conduct', 'Gets brighter', 'Becomes a battery'],
      a: 0,
      w: 'The model treats reverse current as zero. Real LEDs can be damaged by reverse voltage.'
    },
    {
      q: "Which best describes an LED's current-voltage relationship?",
      c: ['Nonlinear', 'Perfectly linear like an ideal resistor', 'Always zero'],
      a: 0,
      w: 'LED current rises sharply after the forward voltage is reached.'
    },
    {
      q: 'A 5 V source, a 2 V LED drop, and a 150 Ω resistor give about what current?',
      c: ['20 mA', '33 mA', '3 mA'],
      a: 0,
      w: '(5 − 2) ÷ 150 = 0.020 A = 20 mA.'
    }
  ],
  capacitor: [
    {
      q: 'Where does a capacitor store energy?',
      c: ['In an electric field', 'In a chemical reaction only', 'In a magnetic core'],
      a: 0,
      w: 'A capacitor stores energy in the electric field between its conductors.'
    },
    {
      q: 'What is the RC time constant of 2 kΩ and 500 µF?',
      c: ['1 s', '10 s', '0.25 s'],
      a: 0,
      w: '2,000 Ω × 0.0005 F = 1 s.'
    },
    {
      q: 'After about five time constants, a charging capacitor is…',
      c: ['Nearly fully charged', 'At 0 V', 'Half charged'],
      a: 0,
      w: 'After five time constants it is about 99% charged.'
    }
  ],
  transistor: [
    {
      q: "A MOSFET's gate voltage mainly controls…",
      c: ['How much current can flow through the channel', 'The thickness of the wire', 'The AC frequency'],
      a: 0,
      w: 'The gate voltage controls conduction in the channel.'
    },
    {
      q: 'What controls a transistor used as a switch?',
      c: ['A small control signal', 'Only a mechanical lever', 'Nothing'],
      a: 0,
      w: 'A small control signal changes whether the channel conducts.'
    },
    {
      q: 'Why do real transistor gates need drive circuits?',
      c: [
        'Gates have capacitance and need charge to switch',
        'Gates are made of wire',
        'They do not need any'
      ],
      a: 0,
      w: 'Real gates have capacitance, so switching takes charge and time.'
    }
  ],
  three: [
    {
      q: 'In balanced three-phase, the sum of the three instantaneous voltages is…',
      c: ['Zero', 'Three times one voltage', 'Infinite'],
      a: 0,
      w: 'Balanced sinusoids spaced 120° apart always sum to zero.'
    },
    {
      q: "In this lab's A-B-C sequence, phase B is shifted from phase A by…",
      c: ['120°', '90°', '360°'],
      a: 0,
      w: 'The phases are evenly spaced by 120°.'
    },
    {
      q: 'What can three-phase currents in motor windings create?',
      c: ['A rotating magnetic field', 'Free energy', 'Only direct current'],
      a: 0,
      w: 'Coordinated three-phase currents produce a rotating field.'
    }
  ],
  connections: [
    {
      q: 'In a balanced wye, line-to-line voltage equals phase voltage times…',
      c: ['√3', '3', '1'],
      a: 0,
      w: 'Balanced wye: Vline = √3 × Vphase.'
    },
    {
      q: 'In a balanced delta, line current equals phase current times…',
      c: ['√3', '1', '0'],
      a: 0,
      w: 'Balanced delta: Iline = √3 × Iphase.'
    },
    {
      q: 'An ideal transformer has 100 primary turns and 50 secondary turns. The secondary voltage is…',
      c: ['Half the primary voltage', 'Double', 'The same'],
      a: 0,
      w: 'Vs/Vp = Ns/Np = 50/100.'
    }
  ],
  motors: [
    {
      q: 'What is the synchronous speed for 60 Hz and 2 poles?',
      c: ['3,600 rpm', '1,800 rpm', '60 rpm'],
      a: 0,
      w: '120 × 60 ÷ 2 = 3,600 rpm.'
    },
    {
      q: "Under load, an induction motor's rotor runs…",
      c: [
        'Slightly slower than synchronous speed',
        'Faster than synchronous speed',
        'Exactly at synchronous speed'
      ],
      a: 0,
      w: 'Slip is needed to induce rotor current and make torque.'
    },
    {
      q: 'Torque in an induction motor comes from…',
      c: ['The rotating field interacting with induced rotor current', 'A hidden battery', 'Gravity'],
      a: 0,
      w: 'Relative motion induces rotor current, which interacts with the field.'
    }
  ],
  controls: [
    {
      q: 'What does an energized contactor coil do?',
      c: ['Makes magnetic force that closes the contacts', 'Stores a program', 'Lowers voltage'],
      a: 0,
      w: "The coil's magnetic force moves the contacts."
    },
    {
      q: 'A motor overload device is mainly meant to guard against…',
      c: ['Sustained excess motor current', 'Paint damage', 'Low humidity'],
      a: 0,
      w: 'Overload protection responds to sustained overcurrent.'
    },
    {
      q: 'Is an ordinary PLC output a safety-rated energy isolation device?',
      c: ['No', 'Yes', 'Only if it is green'],
      a: 0,
      w: 'Ordinary outputs are not energy-isolating or safety-rated devices.'
    }
  ],
  plc: [
    {
      q: 'What is the usual order of a simplified PLC scan?',
      c: [
        'Read inputs, execute the program, write outputs',
        'Write outputs, read inputs, execute',
        'Execute, power off, read'
      ],
      a: 0,
      w: 'Read, execute, write, then repeat.'
    },
    {
      q: 'Series contacts in a ladder rung represent…',
      c: ['AND', 'OR', 'Only NOT'],
      a: 0,
      w: 'All series conditions must be true.'
    },
    {
      q: 'Parallel branches in a ladder rung represent…',
      c: ['OR', 'AND', 'Only XOR'],
      a: 0,
      w: 'Either branch can complete the path.'
    }
  ],
  faults: [
    {
      q: 'A lamp is dark, the switch is closed, and voltage is present across the lamp, but current is zero. What is likely?',
      c: ['The lamp element is open', 'The source is missing', 'The switch is open'],
      a: 0,
      w: 'Voltage across the lamp with no current points to an open lamp element.'
    },
    {
      q: 'What is the best way to test a hypothesis in a simulator?',
      c: ['Change one thing and observe', 'Change everything at once', 'Ignore the symptom'],
      a: 0,
      w: 'One change at a time shows cause and effect.'
    },
    {
      q: 'Why should protective devices not be bypassed to make equipment run?',
      c: ['It removes protection against hazards', 'They are only decorations', 'It speeds up electrons'],
      a: 0,
      w: 'Protective devices exist to limit hazards.'
    }
  ]
};
function applyContent(L) {
  for (const e of EXTRA) {
    if (!L.some(l => l.id === e.lesson.id)) {
      const i = L.findIndex(l => l.id === e.after);
      L.splice(i + 1, 0, e.lesson);
    }
  }
  for (const l of L) {
    if (l.id in LAB_MAP) l.lab = LAB_MAP[l.id];
    l.pool = [{ q: l.question, c: l.choices, a: l.correct, w: l.why }].concat(POOLS[l.id] || []);
    // Kids view: its own steps, example and question bank when they exist (kids-content.js, kids-questions.js).
    const k = typeof KIDS_TEXT !== 'undefined' && KIDS_TEXT[l.id];
    if (k) {
      l.kidSteps = k.steps;
      l.kidExample = k.example;
    }
    if (typeof KPOOLS !== 'undefined' && KPOOLS[l.id]) l.kidPool = KPOOLS[l.id];
  }
  return L;
}
if (typeof module !== 'undefined') module.exports = { EXTRA, LAB_MAP, POOLS, applyContent };
