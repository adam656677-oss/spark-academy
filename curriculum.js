const U = {
  S: 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.333',
  D: 'https://www.allaboutcircuits.com/textbook/direct-current/',
  A: 'https://www.osha.gov/electrical/glossary',
  P: 'https://www.allaboutcircuits.com/technical-articles/ladder-logic-programmable-logic-controller/'
};
const RAW = [
  [
    'safety',
    'Explore safely',
    'Start here',
    'Our labs are pretend circuits inside a computer. Never open outlets, panels, or appliances to copy a game. If you see damaged electrical equipment, stay away and tell a trusted adult.',
    'Shock, arc flash, fire, and stored energy are real hazards. This site teaches concepts; it is not a qualification or a safe-work procedure.',
    [
      'Recognize that damaged cords or exposed parts can be dangerous.',
      'Keep away and do not touch the equipment or anyone who may still be in contact with it.',
      'Get a responsible adult or qualified help; call emergency services in an emergency.',
      'Practice here only with virtual equipment. A stopped machine is not proof of isolation.'
    ],
    'A machine can stop because a control command changed while its power conductors stay energized. OSHA does not accept push buttons and interlocks as the sole means of deenergizing equipment.',
    'A virtual machine has stopped. Does that prove it is electrically isolated?',
    [
      'Yes, every stopped machine is isolated',
      'No, stopping is not proof of isolation',
      'Only when its light is off'
    ],
    1,
    'A control command is not the same as isolating hazardous energy.',
    'fault',
    'S'
  ],
  [
    'single',
    'Single-phase electricity',
    'Single-phase first',
    'Picture one smooth wave rising and falling. The wave is a graph of voltage over time, not a picture of electricity sloshing in a wire.',
    'Single-phase AC has one alternating voltage waveform: v(t) = Vpeak sin(2πft). Frequency f is cycles per second. RMS voltage is the equivalent heating value in a resistor, not the instantaneous voltage.',
    [
      'An AC source makes a changing potential difference between two points.',
      'In a resistive circuit, current follows that changing voltage.',
      'One full repetition of the waveform is a cycle.',
      'Frequency counts cycles each second. Single-phase means one phase waveform, not one wire.'
    ],
    'At 60 Hz there are 60 cycles per second. For a sine wave, Vpeak = √2 × Vrms. The phase lab uses normalized values, not real mains voltages.',
    'What does 60 Hz mean?',
    ['60 volts', '60 cycles per second', '60 wires'],
    1,
    'Hertz measures frequency: cycles per second.',
    'phase',
    'A'
  ],
  [
    'circuit',
    'Voltage, current, and a complete circuit',
    'Foundations',
    'A battery pushes on a circuit. A complete loop lets current flow. Open the switch and the loop breaks. The lamp turns electrical energy into light and heat.',
    'Voltage is electric potential difference; current is the rate of charge flow. Metal conductors already contain charge. A source supplies energy, not a stock of charge that the lamp uses up.',
    [
      'A source keeps a potential difference.',
      'Closing the switch completes the conducting loop.',
      'The electric field drives charge through the circuit.',
      'The load converts electrical energy to other forms; opening the switch interrupts the ideal series path.'
    ],
    'In the lamp lab, the switch controls a simplified complete circuit. It ignores lamp temperature, wire resistance, and battery chemistry.',
    'In an ideal series lamp circuit, opening the switch…',
    ['Breaks the current path', 'Uses up all the electrons', 'Makes current larger'],
    0,
    'An open series path stops steady current in this ideal model.',
    'circuit',
    'D'
  ],
  [
    'ohm',
    "Resistance and Ohm's law",
    'Foundations',
    'Resistance makes current harder to push. With one resistor, more voltage means more current. With the same voltage, more resistance means less current.',
    'For an ideal ohmic resistor, V = IR, so I = V/R. Units: ohms (Ω), amperes (A), volts (V). Not every component keeps constant resistance.',
    [
      'Find the voltage across the resistor.',
      'Find the resistance in ohms.',
      'Divide voltage by resistance to get amperes.',
      'Multiply amperes by 1,000 to get milliamperes.'
    ],
    '6 V across 300 Ω gives I = 6/300 = 0.020 A = 20 mA and P = VI = 0.12 W. These are ideal simulation values, not a design.',
    'At 6 V and 300 Ω, the ideal current is…',
    ['2 A', '20 mA', '300 mA'],
    1,
    '6 ÷ 300 = 0.020 A, or 20 mA.',
    'ohm',
    'D'
  ],
  [
    'networks',
    'Series and parallel paths',
    'Foundations',
    'Series means one path through the parts. Parallel means branches. Compare both in the lab.',
    'Series resistors share current and resistances add. Parallel branches share voltage and conductances add: 1/Req = 1/R1 + 1/R2 (ideal resistive networks).',
    [
      'Trace each path from source to loads and back.',
      'In series, the same current passes through both resistors.',
      'In parallel, each branch has the source voltage across it.',
      'Find total resistance before finding source current.'
    ],
    'Two 100 Ω resistors: 200 Ω in series, 50 Ω in parallel. At 6 V the source current is 30 mA or 120 mA.',
    'Two 100 Ω resistors in parallel equal…',
    ['200 Ω', '100 Ω', '50 Ω'],
    2,
    'Two equal parallel resistors halve the resistance.',
    'network',
    'D'
  ],
  [
    'power',
    'Power and energy',
    'Foundations',
    'Power is how fast energy moves. Energy is how much moved over time. A watt is a rate, not a total.',
    'For a DC resistive load, P = VI = I²R, and energy = power × time. AC real power also depends on waveform and power factor.',
    [
      'Find voltage and current.',
      'Multiply V × I for watts.',
      'Multiply watts by hours for watt-hours.',
      'Keep power and energy separate.'
    ],
    'A constant 10 W load running 3 hours uses 30 Wh, or 0.030 kWh.',
    'A 10 W load runs 3 hours. Its energy is…',
    ['30 Wh', '30 W', '3 V'],
    0,
    'Energy = power × time: 10 W × 3 h = 30 Wh.',
    'ohm',
    'D'
  ],
  [
    'led',
    'Diodes and LEDs',
    'Electronics',
    'A diode lets current pass mainly one way. An LED is a diode that makes light. Its current must be limited.',
    'A forward-biased LED emits light by electron-hole recombination. Its I-V curve is nonlinear and its forward voltage varies with the device, current, and temperature.',
    [
      'Check polarity in the virtual model.',
      'Forward bias allows current after a device-dependent voltage drop.',
      'The series resistor limits current.',
      'Suitable current makes light. Reverse operation is not a general safe mode.'
    ],
    'The toy model assumes a 2 V drop: 5 V and 300 Ω give (5−2)/300 = 10 mA. Real designs need datasheets.',
    'Why add a series resistor to the virtual LED?',
    ['To limit current', 'To make three-phase power', 'To store a program'],
    0,
    'The resistor limits current; an LED is not a constant-resistance load.',
    'led',
    'D'
  ],
  [
    'capacitor',
    'Capacitors store energy',
    'Electronics',
    'A capacitor stores energy in an electric field. In our pretend lab it fills up slowly through a resistor. It is not a battery.',
    'Q = CV and stored energy E = ½CV². In an ideal series RC circuit, Vc = Vs(1−e^(−t/RC)). A capacitor can stay charged after power is removed.',
    [
      'The capacitor starts at zero volts.',
      'The source pushes charging current through the resistor.',
      'As capacitor voltage rises, charging current falls.',
      'After one time constant RC it reaches about 63.2% of the source voltage.'
    ],
    'With R = 1,000 Ω and C = 1,000 µF, RC = 1 s. At 1 s on a 5 V source, Vc ≈ 3.16 V. Never handle real stored-energy equipment based on this lesson.',
    'After one time constant, a charging capacitor reaches about…',
    ['100%', '63%', '0%'],
    1,
    '1−e^(−1) ≈ 0.632.',
    'capacitor',
    'D'
  ],
  [
    'transistor',
    'Transistors as switches',
    'Electronics',
    'A small control signal can control a bigger electrical path. That lets electronics switch things without a moving button.',
    'In a simplified enhancement-mode MOSFET, gate-to-source voltage controls conduction in the channel. Real gates have capacitance, ratings, and drive requirements.',
    [
      'A control signal changes the gate-to-source voltage.',
      'That changes the conducting channel.',
      'Load current comes from the load supply.',
      'Removing drive turns it off in this simple model; real circuits need proper drive and protection.'
    ],
    'The PLC lab shows the related idea of a small control decision affecting an output. It does not simulate transistor internals.',
    'Does a transistor create the energy delivered to a load?',
    ['Yes', 'No, the supply provides it', 'Only when warm'],
    1,
    'A transistor controls energy flow; it does not generate it.',
    'plc',
    'D'
  ],
  [
    'three',
    'Three-phase electricity',
    'Three-phase systems',
    'Now compare three waves. They take turns, each one a third of a cycle after the last: 120 degrees apart.',
    'A balanced three-phase source has three equal-amplitude voltages displaced by 120 electrical degrees. Their instantaneous sum is zero, and the system can make a rotating magnetic field.',
    [
      'Start with three equal-frequency sine waves.',
      'Shift phase B by 120° and phase C by 240°.',
      'Read all three values at the same angle.',
      'Move through a full cycle and see how they stay coordinated.'
    ],
    'At 0°: A = 0, B ≈ −0.866, C ≈ +0.866. These are normalized instantaneous values, not RMS.',
    'Balanced three-phase voltages are separated by…',
    ['60°', '120°', '180°'],
    1,
    'A cycle is 360°; three evenly spaced phases are 120° apart.',
    'phase',
    'A'
  ],
  [
    'connections',
    'Wye, delta, and transformers',
    'Three-phase systems',
    'Wye and delta are two ways to connect three windings. A transformer moves energy between windings with a changing magnetic field. These are ideas, not wiring directions.',
    'Balanced wye: Vline = √3 Vphase, Iline = Iphase. Balanced delta: Vline = Vphase, Iline = √3 Iphase. An ideal transformer has Vs/Vp = Ns/Np and needs changing flux.',
    [
      'Separate line-to-line voltage from winding voltage.',
      'Pick the balanced wye or delta relationship.',
      'For a transformer, compare turns counts.',
      'Ideal voltage change brings the opposite current change; real units have losses.'
    ],
    'A balanced wye with 120 V across each winding has about 208 V line-to-line. A 2:1 ideal step-down transformer halves voltage.',
    'In a balanced wye, line voltage is…',
    ['√3 times phase voltage', 'Always equal to phase voltage', 'Always zero'],
    0,
    'Line voltage is the difference between two phase voltages, √3 times larger in balanced wye.',
    'phase',
    'A'
  ],
  [
    'motors',
    'Motors and rotating fields',
    'Controls and automation',
    'A motor turns electrical energy into motion. In a three-phase motor, the coordinated windings make a magnetic field that spins.',
    'In an induction motor, stator currents make a rotating field. Relative motion induces rotor current, and the interaction makes torque. Synchronous speed is ns = 120f/p rpm; motoring rotors run slower.',
    [
      'Three-phase stator windings create coordinated magnetic effects.',
      'Their combined field rotates.',
      'Relative motion induces rotor current.',
      'Rotor current and field interact to make torque.'
    ],
    'At 60 Hz and 4 poles, the field turns at 1,800 rpm. A loaded induction rotor runs slightly slower.',
    'At 60 Hz and 4 poles, the field speed is…',
    ['60 rpm', '1,800 rpm', '7,200 rpm'],
    1,
    '120 × 60 ÷ 4 = 1,800 rpm.',
    'phase',
    'A'
  ],
  [
    'controls',
    'Contactors and protection',
    'Controls and automation',
    'A contactor uses a control signal to move strong contacts. Protective devices each do different jobs. A normal stop button does not prove equipment is safe to open.',
    'A coil makes magnetic force that moves contacts. Overload, short-circuit, and ground-fault protection serve different purposes and must be chosen for the real application.',
    [
      'A control circuit energizes the coil.',
      'Magnetic force moves the contacts.',
      'Contacts switch a separate load circuit within their ratings.',
      'Losing the coil command may stop operation but does not establish safe isolation.'
    ],
    'The conveyor lab separates input conditions from output decisions. Its permit input is ordinary simulated logic, not a safety interlock.',
    "A contactor's force typically comes from…",
    ['An energized coil', 'A software label', 'A resistor storing a program'],
    0,
    'A coil makes the magnetic force that moves the contacts.',
    'plc',
    'S'
  ],
  [
    'plc',
    'PLCs: inputs, logic, outputs',
    'Controls and automation',
    'A PLC is a computer for machines. It reads signals, follows instructions, and updates outputs. Our step button shows each stage.',
    'A simplified PLC scan reads inputs, executes the program, and writes outputs. In ladder logic, series contacts are AND and parallel branches are OR. Real PLCs add immediate I/O, tasks, and communications.',
    [
      'Read: capture the request and box-sensor values.',
      'Execute: evaluate the AND rung from the captured values.',
      'Write: apply the result to the simulated conveyor.',
      'Repeat: later input changes show up in a later Read.'
    ],
    'RUN = REQUEST AND BOX. Both must be true. If a switch changes after Read, the captured value does not change until the next Read.',
    'The AND program runs the conveyor when…',
    ['Either input is true', 'Both inputs are true', 'Neither input is true'],
    1,
    'Series conditions form AND: both must be true.',
    'plc',
    'P'
  ],
  [
    'faults',
    'Think like a troubleshooter',
    'Troubleshooting',
    'Read the clue, guess a cause, test one idea. Use the virtual clues here, never investigate real electrical faults yourself.',
    'Start with the symptom and expected operation, form a hypothesis, and compare evidence. A good diagnosis explains every clue. These scenarios leave out the hazards of real measurement.',
    [
      'Read the symptom before changing anything.',
      'Compare expected and observed behavior.',
      'Choose the cause that explains all clues.',
      'Revise from feedback. Never bypass protective devices to make equipment run.'
    ],
    'Source present, switch open, current zero: an open path explains it without inventing a failed source.',
    'Which is the best troubleshooting approach?',
    ['Bypass every protection', 'Change everything at once', 'Use clues to test one hypothesis'],
    2,
    'A hypothesis should explain the evidence; random changes hide the cause.',
    'fault',
    'S'
  ]
];
const LESSONS = RAW.map(r => ({
  id: r[0],
  title: r[1],
  group: r[2],
  kids: r[3],
  adult: r[4],
  steps: r[5],
  example: r[6],
  question: r[7],
  choices: r[8],
  correct: r[9],
  why: r[10],
  lab: r[11],
  source: U[r[12]]
}));
if (typeof module !== 'undefined') module.exports = LESSONS;
