// Five more Adults questions for each original lesson, so every bank has at least nine.
// Rows are [question, [choices], index of the right choice, why]. Answers are shuffled when shown.
const MORE_Q_RAW = {
  safety: [
    [
      'Which hazard can injure someone without them touching a conductor?',
      ['Arc flash', 'Low battery', 'Static on a balloon'],
      0,
      'An arc flash releases heat and pressure that can injure people nearby.'
    ],
    [
      'What is the safest response to a person in contact with a live conductor?',
      [
        'Do not touch them; de-energize if you safely can and call for help',
        'Pull them away by the arm',
        'Throw water on them'
      ],
      0,
      'Touching them can make you part of the circuit.'
    ],
    [
      'Why can equipment be hazardous after it is switched off?',
      ['Capacitors and other stored energy can remain', 'Switches always fail', 'Paint conducts'],
      0,
      'Stored electrical and mechanical energy may remain.'
    ],
    [
      'What do OSHA rules rely on to de-energize equipment safely?',
      [
        'Lockout/tagout procedures, not push buttons alone',
        'Turning off the lights',
        'A note on the door only'
      ],
      0,
      'Control devices are not accepted as the sole means of deenergizing.'
    ],
    [
      'A cord feels hot and smells like burning plastic. What should happen?',
      ['Stop using it and have it replaced', 'Tape it and keep going', 'Cover it with a rug'],
      0,
      'Heat and odor are signs of damage or overload.'
    ]
  ],
  single: [
    [
      'A 60 Hz waveform takes how long for one cycle?',
      ['About 16.7 ms', '60 s', '1 s'],
      0,
      'Period = 1 ÷ 60 ≈ 0.0167 s.'
    ],
    [
      'What is the RMS value of a sine wave with a 340 V peak?',
      ['About 240 V', 'About 340 V', 'About 480 V'],
      0,
      'RMS = peak ÷ √2 ≈ 240 V.'
    ],
    [
      'Which countries commonly use 50 Hz?',
      ['Much of Europe, Asia, and Africa', 'Only the United States', 'None'],
      0,
      'North America mostly uses 60 Hz; many other regions use 50 Hz.'
    ],
    [
      'RMS voltage is defined as the value that…',
      [
        'Produces the same heating in a resistor as that DC voltage',
        'Equals the peak',
        'Is always zero on average'
      ],
      0,
      'RMS is the heating-equivalent value.'
    ],
    [
      'How many times does a 60 Hz voltage pass through zero each second?',
      ['120', '60', '30'],
      0,
      'Twice per cycle: 2 × 60 = 120.'
    ]
  ],
  split: [
    [
      'A 240 V water heater connects to…',
      ['Both hot conductors', 'One hot and the neutral', 'Two neutrals'],
      0,
      'Hot-to-hot gives about 240 V.'
    ],
    [
      'If both hots carry equal 120 V loads, the neutral current is about…',
      ['Zero', 'Double one load', 'Equal to one load'],
      0,
      'Balanced opposite-polarity currents cancel on the neutral.'
    ],
    [
      'What is the peak voltage from one hot to neutral on a 120 V RMS service?',
      ['About 170 V', 'About 120 V', 'About 339 V'],
      0,
      '120 × √2 ≈ 170 V.'
    ],
    [
      'Why is a 120/240 V service not "two-phase"?',
      ['Both hots come from one winding with a center tap', 'It has two neutrals', 'It runs at 120 Hz'],
      0,
      'It is single-phase, three-wire.'
    ],
    [
      'Where does the neutral connect at the utility transformer?',
      ['The center tap of the secondary winding', 'One end of the primary', 'Nowhere'],
      0,
      'The neutral is the winding center tap.'
    ]
  ],
  transformer: [
    [
      'A 10:1 step-down transformer has 240 V on its primary. The ideal secondary voltage is…',
      ['24 V', '2,400 V', '240 V'],
      0,
      '240 × 1/10 = 24 V.'
    ],
    [
      'In an ideal transformer, if voltage is stepped down by 5, current is…',
      ['Stepped up by 5', 'Stepped down by 5', 'Unchanged'],
      0,
      'Power in equals power out in the ideal case.'
    ],
    [
      'Why does a transformer not work on steady DC?',
      ['It needs changing magnetic flux to induce voltage', 'DC is too weak', 'Iron blocks DC'],
      0,
      'Only changing flux induces a voltage.'
    ],
    [
      'Why are transformer cores made of thin laminated steel?',
      ['To reduce eddy-current losses', 'To look nicer', 'To store charge'],
      0,
      'Laminations reduce eddy currents.'
    ],
    [
      'Why is power transmitted at high voltage?',
      ['Lower current means less I²R loss in the lines', 'High voltage is safer', 'It makes AC into DC'],
      0,
      'For the same power, higher voltage needs less current.'
    ]
  ],
  ground: [
    [
      'Bonding metal parts together mainly ensures…',
      ['They stay at about the same voltage', 'They carry the normal load current', 'They act as a fuse'],
      0,
      'Bonding limits voltage differences between metal parts.'
    ],
    [
      'Is the earth (a ground rod) a good path for clearing a fault?',
      ['No, its resistance is too high to trip a breaker reliably', 'Yes, always', 'Only in dry weather'],
      0,
      'Fault clearing depends on the equipment grounding conductor back to the source.'
    ],
    [
      'Under normal conditions, the equipment grounding conductor carries…',
      ['No current', 'The full load current', 'Half the load current'],
      0,
      'It carries current only during a fault.'
    ],
    [
      'A GFCI trips at about…',
      ['5 mA of imbalance', '15 A', '1 A'],
      0,
      'Class A GFCIs trip at about 4 to 6 mA.'
    ],
    [
      'Why does a 120 V fault through a 1,000 Ω body worry safety experts?',
      [
        'About 120 mA can flow, which can be fatal',
        'It is too small to feel',
        'It charges the body like a battery'
      ],
      0,
      '120 ÷ 1,000 = 0.12 A = 120 mA.'
    ]
  ],
  circuit: [
    [
      'What unit is current measured in?',
      ['Amperes', 'Volts', 'Watts'],
      0,
      'Current is measured in amperes.'
    ],
    [
      'In a complete series circuit, current is…',
      ['The same everywhere in the loop', 'Largest near the battery only', 'Zero in the lamp'],
      0,
      'Series parts carry the same current.'
    ],
    [
      'What is a load?',
      ['A device that converts electrical energy into another form', 'A type of wire', 'A switch'],
      0,
      'Lamps, motors, and heaters are loads.'
    ],
    [
      'What makes an open circuit?',
      ['A break in the path', 'A short wire', 'Extra batteries'],
      0,
      'Any gap stops steady current.'
    ],
    [
      'What does a source supply to a circuit?',
      ['Energy, by maintaining a potential difference', 'All the electrons', 'Resistance'],
      0,
      'Conductors already contain charges; the source supplies energy.'
    ]
  ],
  ohm: [
    ['9 V across 450 Ω gives a current of…', ['20 mA', '50 mA', '405 mA'], 0, '9 ÷ 450 = 0.020 A.'],
    ['What resistance draws 2 A from 24 V?', ['12 Ω', '48 Ω', '22 Ω'], 0, 'R = V ÷ I = 24 ÷ 2 = 12 Ω.'],
    [
      'What voltage drives 0.5 A through 100 Ω?',
      ['50 V', '200 V', '0.005 V'],
      0,
      'V = I × R = 0.5 × 100 = 50 V.'
    ],
    ['Doubling resistance at the same voltage makes current…', ['Half', 'Double', 'The same'], 0, 'I = V/R.'],
    [
      'Which component does not have a constant resistance?',
      ['An LED', 'An ideal resistor', 'A short ideal wire'],
      0,
      'LEDs are nonlinear.'
    ]
  ],
  networks: [
    [
      'Resistors of 100 Ω, 200 Ω and 300 Ω in series total…',
      ['600 Ω', '54.5 Ω', '200 Ω'],
      0,
      'Series resistances add.'
    ],
    [
      'A 100 Ω and a 300 Ω resistor in parallel equal…',
      ['75 Ω', '400 Ω', '200 Ω'],
      0,
      '(100 × 300) ÷ (100 + 300) = 75 Ω.'
    ],
    [
      'In series, the source voltage divides…',
      ['In proportion to each resistance', 'Equally always', 'Only across the first resistor'],
      0,
      'Larger resistances take larger shares.'
    ],
    [
      'The equivalent resistance of parallel branches is always…',
      ['Less than the smallest branch', 'More than the largest branch', 'Equal to the average'],
      0,
      'Each branch adds another path.'
    ],
    [
      'In a parallel circuit, the source current equals…',
      ['The sum of the branch currents', 'The smallest branch current', 'Zero'],
      0,
      'Kirchhoff’s current law.'
    ]
  ],
  power: [
    [
      'A resistor carries 3 A through 4 Ω. Its power is…',
      ['36 W', '12 W', '0.75 W'],
      0,
      'P = I²R = 9 × 4 = 36 W.'
    ],
    [
      'At $0.15 per kWh, a 1,000 W heater running 4 hours costs…',
      ['$0.60', '$6.00', '$0.04'],
      0,
      '4 kWh × $0.15 = $0.60.'
    ],
    ['How many watt-hours are in 1 kWh?', ['1,000', '100', '60'], 0, 'Kilo means 1,000.'],
    [
      'A 120 V device draws 5 A. Its power is…',
      ['600 W', '24 W', '125 W'],
      0,
      'P = V × I = 600 W (resistive).'
    ],
    [
      'Which is a unit of energy, not power?',
      ['Kilowatt-hour', 'Kilowatt', 'Horsepower'],
      0,
      'kWh is power × time.'
    ]
  ],
  led: [
    [
      'Increasing the series resistor makes the LED current…',
      ['Smaller', 'Larger', 'Unchanged'],
      0,
      'More resistance limits the current more.'
    ],
    [
      'What determines an LED’s color?',
      ['Its semiconductor material', 'The resistor value', 'The wire length'],
      0,
      'The material sets the light wavelength.'
    ],
    [
      'A 12 V supply, 2 V LED and 20 mA target need what resistor?',
      ['500 Ω', '600 Ω', '100 Ω'],
      0,
      '(12 − 2) ÷ 0.020 = 500 Ω.'
    ],
    [
      'Which LED lead usually connects toward the positive supply?',
      ['The anode, often the longer lead', 'The cathode', 'Either; LEDs have no polarity'],
      0,
      'Current flows from anode to cathode.'
    ],
    [
      'Why do datasheets matter for LED designs?',
      [
        'Forward voltage and current limits vary by device',
        'All LEDs are identical',
        'Only the color matters'
      ],
      0,
      'Real designs use the device ratings.'
    ]
  ],
  capacitor: [
    ['What is the unit of capacitance?', ['Farad', 'Henry', 'Ohm'], 0, 'Capacitance is measured in farads.'],
    [
      'Energy stored in 100 µF charged to 10 V is…',
      ['5 mJ', '1 mJ', '50 mJ'],
      0,
      'E = ½CV² = 0.5 × 0.0001 × 100 = 0.005 J.'
    ],
    [
      'When a capacitor is fully charged in a DC circuit, the current is…',
      ['About zero', 'At its maximum', 'Negative forever'],
      0,
      'Current stops once the capacitor voltage matches the source.'
    ],
    ['What is RC for 10 kΩ and 100 µF?', ['1 s', '0.1 s', '10 s'], 0, '10,000 × 0.0001 = 1 s.'],
    [
      'Why must large capacitors be discharged safely before servicing?',
      ['They can hold a dangerous charge', 'They are heavy', 'They leak water'],
      0,
      'Stored charge can cause shock or arcs.'
    ]
  ],
  transistor: [
    [
      'What are the three terminals of a MOSFET?',
      ['Gate, drain, source', 'Base, gate, ground', 'Hot, neutral, ground'],
      0,
      'MOSFETs have gate, drain and source.'
    ],
    [
      'What are the three terminals of a bipolar transistor?',
      ['Base, collector, emitter', 'Gate, drain, source', 'Anode, cathode, gate'],
      0,
      'BJTs have base, collector and emitter.'
    ],
    [
      'Why does a switching transistor often need a heat sink?',
      [
        'It dissipates power as heat while conducting and switching',
        'To store charge',
        'To look professional'
      ],
      0,
      'Losses become heat.'
    ],
    [
      'A transistor used as a switch should ideally be…',
      ['Fully on or fully off', 'Half on all the time', 'Unpowered'],
      0,
      'Partial conduction wastes power.'
    ],
    [
      'What usually protects a transistor switching an inductive load like a relay coil?',
      ['A flyback diode', 'A larger fuse', 'A longer wire'],
      0,
      'The diode clamps the coil’s voltage spike.'
    ]
  ],
  three: [
    [
      'In a balanced system at the moment phase A is zero, phases B and C are…',
      ['Equal and opposite', 'Both zero', 'Both at peak positive'],
      0,
      'They must sum to zero.'
    ],
    [
      'What does reversing two phase conductors do to a three-phase motor?',
      ['Reverses its rotation', 'Doubles its speed', 'Nothing'],
      0,
      'Swapping two phases reverses the field.'
    ],
    [
      'Compared with single-phase, three-phase delivers power…',
      ['More smoothly', 'In bigger pulses', 'Only at night'],
      0,
      'Total instantaneous power is constant when balanced.'
    ],
    [
      'How many electrical degrees is a full cycle?',
      ['360°', '120°', '180°'],
      0,
      'A cycle is 360 electrical degrees.'
    ],
    [
      'What is phase sequence (rotation)?',
      ['The order in which the phases reach their peaks', 'The color of the wires', 'The frequency'],
      0,
      'ABC versus ACB sets motor direction.'
    ]
  ],
  connections: [
    [
      'A balanced delta load has 10 A in each winding. The line current is about…',
      ['17.3 A', '10 A', '30 A'],
      0,
      'I_line = √3 × I_phase.'
    ],
    [
      'A balanced wye has 277 V per winding. Line-to-line voltage is about…',
      ['480 V', '277 V', '160 V'],
      0,
      '277 × √3 ≈ 480 V.'
    ],
    [
      'Which connection provides a neutral point?',
      ['Wye', 'Delta', 'Neither'],
      0,
      'The wye center point can serve as a neutral.'
    ],
    [
      'An ideal 4:1 step-down transformer on 480 V gives…',
      ['120 V', '1,920 V', '480 V'],
      0,
      '480 ÷ 4 = 120 V.'
    ],
    [
      'In a balanced delta, line voltage equals…',
      ['Winding voltage', '√3 × winding voltage', 'Zero'],
      0,
      'Each winding sits directly across two lines.'
    ]
  ],
  voltages: [
    [
      'A 208Y/120 V system, measured from phase to neutral, reads about…',
      ['120 V', '208 V', '240 V'],
      0,
      'The smaller number is line-to-neutral.'
    ],
    [
      'Why might a 230 V-rated motor run poorly on a 208 V system?',
      ['It gets less voltage than it was designed for', 'It gets more voltage', 'Frequency doubles'],
      0,
      'Undervoltage can mean more current and heat.'
    ],
    [
      'Which voltage is often used for commercial lighting in 480Y/277 V buildings?',
      ['277 V', '480 V', '24 V'],
      0,
      '277 V lighting is common.'
    ],
    [
      'Peak line-to-line voltage in a 480 V system is about…',
      ['679 V', '480 V', '277 V'],
      0,
      '480 × √2 ≈ 679 V.'
    ],
    [
      'How do buildings with 480 V service usually get 120 V for receptacles?',
      ['A step-down transformer to 208Y/120 V', 'A resistor', 'A capacitor bank'],
      0,
      'Dry-type transformers are common.'
    ]
  ],
  motors: [
    [
      'What is the synchronous speed at 60 Hz with 6 poles?',
      ['1,200 rpm', '1,800 rpm', '3,600 rpm'],
      0,
      '120 × 60 ÷ 6 = 1,200 rpm.'
    ],
    [
      'A 4-pole motor nameplate reads 1,750 rpm at 60 Hz. Its slip is about…',
      ['2.8%', '0%', '50%'],
      0,
      '(1,800 − 1,750) ÷ 1,800 ≈ 2.8%.'
    ],
    [
      'What does a variable frequency drive (VFD) change to control speed?',
      ['Frequency', 'Number of poles', 'Wire color'],
      0,
      'Synchronous speed depends on frequency.'
    ],
    [
      'Why can starting current be several times running current?',
      ['At standstill there is no back-EMF and slip is 100%', 'Motors are cold', 'Fuses add current'],
      0,
      'High slip at start means high rotor current.'
    ],
    [
      'At 50 Hz, a 4-pole motor’s synchronous speed is…',
      ['1,500 rpm', '1,800 rpm', '3,000 rpm'],
      0,
      '120 × 50 ÷ 4 = 1,500 rpm.'
    ]
  ],
  controls: [
    [
      'What does "normally open" mean for a contact?',
      ['Open when the device is not actuated', 'Always open', 'Closed when unpowered'],
      0,
      'Normal is the de-energized, unactuated state.'
    ],
    [
      'What is a motor starter?',
      ['A contactor combined with overload protection', 'A capacitor alone', 'A light switch'],
      0,
      'Starters add overload relays to contactors.'
    ],
    [
      'Why are stop buttons wired normally closed?',
      ['A broken wire stops the machine instead of preventing a stop', 'They are cheaper', 'They glow'],
      0,
      'Fail-safe: losing the circuit acts like pressing stop.'
    ],
    [
      'What is the purpose of lockout/tagout?',
      [
        'To keep equipment de-energized while people work on it',
        'To mark finished jobs',
        'To speed up machines'
      ],
      0,
      'LOTO controls hazardous energy.'
    ],
    [
      'A control circuit commonly runs at…',
      ['A lower voltage such as 24 V or 120 V', 'Always the full motor voltage', 'Exactly 0 V'],
      0,
      'Control transformers often supply lower voltages.'
    ]
  ],
  plc: [
    [
      'What is a normally closed (XIO) instruction true for?',
      ['When its input bit is off', 'When its input bit is on', 'Never'],
      0,
      'Examine-if-open is true when the bit is 0.'
    ],
    [
      'A PLC input module connects to…',
      ['Field devices like buttons and sensors', 'Only motors', 'The utility meter'],
      0,
      'Inputs bring signals into the PLC.'
    ],
    [
      'Scan time is…',
      ['How long one read-execute-write cycle takes', 'The time the PLC has been on', 'The motor start time'],
      0,
      'Scan time affects response speed.'
    ],
    [
      'Why must a safety function not rely on an ordinary PLC output?',
      ['Ordinary outputs are not safety-rated', 'Outputs cannot switch', 'PLCs only count'],
      0,
      'Safety functions need safety-rated systems.'
    ],
    [
      'In ladder logic, a coil instruction…',
      ['Writes the rung result to an output or bit', 'Reads a sensor', 'Measures voltage'],
      0,
      'Coils are outputs.'
    ]
  ],
  seal: [
    [
      'Why is the motor contact placed in parallel with START?',
      ['To hold the rung true after START is released', 'To make START work faster', 'To reverse the motor'],
      0,
      'That is the seal-in branch.'
    ],
    [
      'What breaks the seal-in?',
      ['Opening any series contact such as STOP or the overload', 'Releasing START', 'Waiting one scan'],
      0,
      'The series path must stay closed to hold.'
    ],
    [
      'After a power loss, a seal-in circuit…',
      ['Stays off until START is pressed again', 'Restarts by itself', 'Runs backward'],
      0,
      'This prevents unexpected restarts.'
    ],
    [
      'If STOP and START are pressed together, a standard rung…',
      ['Stays off, because STOP wins', 'Runs', 'Alternates'],
      0,
      'The normally closed STOP in series opens the rung.'
    ],
    [
      'What is the seal-in contact sometimes called?',
      ['A holding or maintaining contact', 'A ground contact', 'A neutral contact'],
      0,
      'It holds the circuit in.'
    ]
  ],
  meter: [
    [
      'To measure current, an ammeter is connected…',
      ['In series, in the path of the current', 'In parallel across the source', 'To ground only'],
      0,
      'All the current must pass through it.'
    ],
    [
      'What is the danger of measuring voltage with the meter set to amps?',
      ['The meter acts like a short circuit', 'It reads backward', 'Nothing'],
      0,
      'An ammeter has almost no resistance.'
    ],
    [
      'Why must the power be off to measure resistance?',
      [
        'The ohmmeter supplies its own small current',
        'Resistance only exists cold',
        'It saves the battery only'
      ],
      0,
      'External voltage gives false readings and can damage the meter.'
    ],
    [
      'What does a meter’s CAT rating describe?',
      ['The overvoltage environment it is built for', 'Its color', 'How many cats it measures'],
      0,
      'Higher categories withstand larger transients.'
    ],
    [
      'A voltmeter ideally has…',
      ['Very high resistance', 'Zero resistance', 'The same resistance as the load'],
      0,
      'High resistance barely disturbs the circuit.'
    ]
  ],
  faults: [
    [
      'A breaker trips immediately when reset with all loads off. That suggests…',
      ['A short circuit in the wiring', 'Too many lamps on', 'Normal operation'],
      0,
      'With no loads, an instant trip points to a fault.'
    ],
    [
      'Voltage is present at a motor but it hums and will not turn. A likely cause is…',
      ['A mechanical jam or a lost phase', 'Too much paint', 'An extra neutral'],
      0,
      'Humming without rotation suggests jam or single-phasing.'
    ],
    [
      'Why record what you changed while troubleshooting?',
      ['To trace cause and effect and undo changes', 'For decoration', 'Because meters require it'],
      0,
      'Good notes prevent confusion.'
    ],
    [
      'A GFCI trips only when it rains. A good hypothesis is…',
      ['Moisture in an outdoor box or device', 'The breaker is too large', 'The voltage is too low'],
      0,
      'Water creates leakage paths.'
    ],
    [
      'What is the first check when a single lamp in a parallel circuit is dark?',
      ['That lamp and its own branch', 'The utility transformer', 'Every other lamp'],
      0,
      'Other branches still work, so the fault is in that branch.'
    ]
  ]
};
const MORE_Q = Object.fromEntries(
  Object.entries(MORE_Q_RAW).map(([id, rows]) => [id, rows.map(([q, c, a, w]) => ({ q, c, a, w }))])
);
if (typeof POOLS !== 'undefined')
  for (const [id, qs] of Object.entries(MORE_Q)) POOLS[id] = (POOLS[id] || []).concat(qs);
if (typeof module !== 'undefined') module.exports = { MORE_Q };
