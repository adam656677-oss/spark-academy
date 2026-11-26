/* PLC Academy, Stage 5: Industrial electricity. Twelve modules that follow an industrial electrician's
   training: drawings, motor circuits to NEC Article 430, conductors and conduit, transformers, system
   grounding, fault current and coordination, arc flash and NFPA 70E, VFDs, MCCs and switchgear, generators
   and transfer switches, power quality, and hazardous locations.
   Code values are from the 2023 NEC (NFPA 70) and NFPA 70E-2024 as commonly published; always check the
   edition your authority having jurisdiction enforces and the equipment's own instructions. */
(() => {
  const M = typeof PLC_MODULES !== 'undefined' ? PLC_MODULES : require('./plc-content.js').PLC_MODULES;
  const ST = typeof PLC_STAGES !== 'undefined' ? PLC_STAGES : require('./plc-content.js').PLC_STAGES;
  const q = (text, c, w) => ({ q: text, c, w });
  const L = (t, u, d) => ({ t, u, d });
  const R = {
    nec: L(
      'NFPA 70: National Electrical Code (free to read online)',
      'https://www.nfpa.org/codes-and-standards/nfpa-70-standard-development/70',
      'The code itself. NFPA offers free read-only access after a free sign-in.'
    ),
    e70: L(
      'NFPA 70E: Electrical Safety in the Workplace',
      'https://www.nfpa.org/codes-and-standards/nfpa-70e-standard-development/70e',
      'Arc flash and shock risk assessment, PPE, energized work permits. Free read-only access.'
    ),
    osha: L(
      'OSHA 1910 Subpart S: Electrical',
      'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910SubpartS',
      'The US federal workplace rules for electrical safety.'
    ),
    holt: L(
      'Mike Holt Enterprises: free articles and videos',
      'https://www.mikeholt.com/',
      'Plain-language NEC explanations by one of the best-known code teachers.'
    ),
    sinst: L(
      'Kuphaldt: Lessons in Industrial Instrumentation (free)',
      'https://www.ibiblio.org/kuphaldt/socratic/sinst/',
      'A free, deep textbook covering power, motors, instruments and control.'
    ),
    aac: L(
      'All About Circuits: free electronics textbook',
      'https://www.allaboutcircuits.com/textbook/',
      'Free textbook: AC theory, polyphase power, transformers.'
    ),
    kup: L(
      'Kuphaldt: Lessons in Electric Circuits (free)',
      'https://www.ibiblio.org/kuphaldt/electricCircuits/',
      'The classic free textbook on DC, AC and semiconductors.'
    ),
    wOneLine: L(
      'Wikipedia: One-line diagram',
      'https://en.wikipedia.org/wiki/One-line_diagram',
      'How power systems are drawn with one line for three phases.'
    ),
    wAmp: L(
      'Wikipedia: Ampacity',
      'https://en.wikipedia.org/wiki/Ampacity',
      'What limits how much current a conductor may carry.'
    ),
    wConduit: L(
      'Wikipedia: Electrical conduit',
      'https://en.wikipedia.org/wiki/Electrical_conduit',
      'Types of conduit and how they are used.'
    ),
    wDY: L(
      'Wikipedia: Delta-wye transformer',
      'https://en.wikipedia.org/wiki/Delta-wye_transformer',
      'The most common industrial transformer connection, and its 30° shift.'
    ),
    wEarth: L(
      'Wikipedia: Earthing system',
      'https://en.wikipedia.org/wiki/Earthing_system',
      'Grounded, ungrounded and impedance-grounded systems compared.'
    ),
    wFault: L(
      'Wikipedia: Prospective short-circuit current',
      'https://en.wikipedia.org/wiki/Prospective_short-circuit_current',
      'Available fault current and interrupting ratings.'
    ),
    wArc: L(
      'Wikipedia: Arc flash',
      'https://en.wikipedia.org/wiki/Arc_flash',
      'What an arc flash is and why it is so dangerous.'
    ),
    wVFD: L(
      'Wikipedia: Variable-frequency drive',
      'https://en.wikipedia.org/wiki/Variable-frequency_drive',
      'How drives make variable voltage and frequency.'
    ),
    wMCC: L(
      'Wikipedia: Motor control center',
      'https://en.wikipedia.org/wiki/Motor_control_center',
      'Lineups of motor starters on a common bus.'
    ),
    wSwg: L(
      'Wikipedia: Switchgear',
      'https://en.wikipedia.org/wiki/Switchgear',
      'Switchgear types, ratings and maintenance.'
    ),
    wATS: L(
      'Wikipedia: Transfer switch',
      'https://en.wikipedia.org/wiki/Transfer_switch',
      'Open, closed and soft-load transfer.'
    ),
    wGen: L(
      'Wikipedia: Engine-generator',
      'https://en.wikipedia.org/wiki/Engine-generator',
      'Standby generator sets.'
    ),
    wHarm: L(
      'Wikipedia: Harmonics (electrical power)',
      'https://en.wikipedia.org/wiki/Harmonics_(electrical_power)',
      'Where harmonics come from and what they do.'
    ),
    wPF: L(
      'Wikipedia: Power factor',
      'https://en.wikipedia.org/wiki/Power_factor',
      'Real, reactive and apparent power, and correction.'
    ),
    wHaz: L(
      'Wikipedia: Electrical equipment in hazardous areas',
      'https://en.wikipedia.org/wiki/Electrical_equipment_in_hazardous_areas',
      'Classes, divisions, zones and protection methods.'
    )
  };

  ST.push([
    'ind',
    'Stage 5 · Industrial electricity',
    'Drawings, motor circuits to the NEC, conductors, transformers, grounding, fault current, arc flash, VFDs, MCCs, generators, power quality and hazardous locations.'
  ]);

  M.push(
    /* ---------------------------------------------------------------- 1 drawings */
    {
      id: 'drawings',
      stage: 'ind',
      title: 'Reading industrial drawings',
      level: 'Intermediate',
      minutes: 35,
      big: {
        kids: 'Electricians use maps too. A one-line drawing is a map of where the power goes, and a schematic shows every wire. Learn the symbols and you can find your way around any plant.',
        adult:
          'One-line diagrams, three-line diagrams, ladder schematics and wiring diagrams: what each is for, the IEEE/ANSI symbols, device numbers, wire numbers and cross-references, and how to trace a circuit from the service to a motor.'
      },
      labs: [
        {
          id: 'ind-oneline',
          intro:
            'A plant one-line drawing. Find each symbol as fast as you can; every right answer in a row builds your combo.'
        }
      ],
      sections: [
        {
          h: 'Four kinds of drawing',
          table: {
            head: ['Drawing', 'Shows', 'Use it to'],
            rows: [
              [
                'One-line (single-line)',
                'The power system with one line standing for all three phases',
                'See where power comes from, the ratings, what feeds what'
              ],
              [
                'Three-line',
                'Every phase drawn separately',
                'Check CT and PT connections, phasing, metering'
              ],
              [
                'Ladder (elementary) schematic',
                'Control circuits as rungs between two rails',
                'Follow the logic: which contact energizes which coil'
              ],
              [
                'Wiring (connection) diagram',
                'Where each wire physically lands',
                'Build or check the panel terminal by terminal'
              ]
            ]
          }
        },
        {
          h: 'Reading a one-line',
          list: [
            'Start at the source (utility service or generator) at the top and follow the power down.',
            'Each device has its rating next to it: transformer kVA and voltages, breaker frame and trip, bus amps, fault current.',
            'Squares are breakers, a small open contact is a disconnect, a rectangle with a curve is a fuse, two circles are a transformer, a circle with an M is a motor, a G is a generator.',
            'Device function numbers (ANSI/IEEE C37.2) mark protective relays: 50 instantaneous overcurrent, 51 time overcurrent, 27 undervoltage, 47 phase sequence, 86 lockout relay.'
          ]
        },
        {
          h: 'Reading a ladder schematic',
          list: [
            'Rungs are numbered down the left. Wire numbers change at every device.',
            'Contacts show their state with the device de-energized: normally open or normally closed.',
            'Cross-references on the right of a coil list the rungs where its contacts are used (a bar under a number often means normally closed).',
            'Follow the energy: from the hot rail, through each contact, to the coil, to the neutral rail. A voltage measured across an open contact tells you where the path is broken.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'On a one-line diagram, one line stands for…',
          ['All three phases of the circuit', 'Only phase A', 'The neutral'],
          'One line, three phases: it keeps big systems readable.'
        ),
        q(
          'Which drawing would you use to land wires terminal by terminal?',
          ['The wiring (connection) diagram', 'The one-line', 'The site plan'],
          'Wiring diagrams show physical terminals.'
        ),
        q(
          'Contacts on a ladder schematic are drawn…',
          ['As they are with the device de-energized', 'As they are while running', 'Always open'],
          'Shelf state: the device at rest.'
        ),
        q(
          'ANSI device number 51 is…',
          ['A time-overcurrent relay', 'An undervoltage relay', 'A lockout relay'],
          '50 is instantaneous, 51 is time overcurrent, 86 is lockout.'
        ),
        q(
          'Where do you start tracing power on a one-line?',
          ['At the source: utility or generator', 'At the motor', 'At the lighting panel'],
          'Follow the power from where it comes in.'
        )
      ],
      resources: [R.wOneLine, R.sinst, R.holt],
      terms: [
        ['One-line diagram', 'A drawing of a power system with one line standing for all three phases.'],
        ['Ladder schematic', 'A control drawing with rungs between two rails.'],
        [
          'Device number',
          'An ANSI/IEEE number that names a protective function, such as 51 for time overcurrent.'
        ],
        ['Cross-reference', "The rung numbers where a coil's contacts are used."]
      ]
    },
    /* ---------------------------------------------------------------- 2 NEC 430 */
    {
      id: 'nec430',
      stage: 'ind',
      title: 'Motor circuits to the NEC (Article 430)',
      level: 'Advanced',
      minutes: 50,
      big: {
        kids: 'A big motor needs the right size wire, a breaker that lets it start, and an overload that stops it if it works too hard. There are rules for each, and a calculator lab to practise them.',
        adult:
          'Size a three-phase motor branch circuit step by step: full-load current from Table 430.250 (not the nameplate), conductors at 125 %, short-circuit and ground-fault protection from Table 430.52, overloads at 115 or 125 % of the nameplate, and the disconnect.'
      },
      labs: [
        {
          id: 'ind-motor',
          intro:
            'Pick a motor and voltage and watch every size worked out, then take the challenge: random motors, against the clock.'
        }
      ],
      sections: [
        {
          h: 'The order of the steps',
          list: [
            'Find the full-load current (FLC) in Table 430.250 for the horsepower and voltage. Use the table, not the nameplate, to size conductors and short-circuit protection (430.6(A)).',
            'Conductors: at least 125 % of that FLC (430.22), from the conductor ampacity table (310.16), at the terminal temperature rating (usually 75 °C).',
            'Short-circuit and ground-fault protection: no more than the Table 430.52 percentage of FLC: inverse-time breaker 250 %, dual-element (time-delay) fuse 175 %, non-time-delay fuse 300 %, instantaneous-trip breaker 800 %. If that is not a standard size, the next larger standard size is allowed (430.52(C)(1)).',
            'Overload protection from the nameplate current (FLA): 125 % for a service factor of 1.15 or more or a temperature rise of 40 °C or less; 115 % for all others (430.32).',
            'Disconnect: in sight of the motor and controller, rated at least 115 % of the FLC (430.110).'
          ]
        },
        {
          h: 'Worked example: 50 hp, 460 V',
          p: [
            'Table 430.250 gives 65 A. Conductors: 65 × 1.25 = 81.25 A, so 4 AWG copper at 75 °C (85 A). Inverse-time breaker: 65 × 2.5 = 162.5 A, the next standard size is 175 A. Overloads (nameplate 62 A, service factor 1.15): 62 × 1.25 = 77.5 A maximum.'
          ],
          note: {
            kind: 'tip',
            text: "The breaker can be much bigger than the wire's ampacity because the overload relay protects the wire from overload; the breaker only has to clear short circuits and ground faults and let the motor start."
          }
        },
        {
          h: 'Table 430.250 (three-phase, selected values)',
          table: {
            head: ['hp', '208 V', '230 V', '460 V'],
            rows: [
              ['5', '16.7', '15.2', '7.6'],
              ['10', '30.8', '28', '14'],
              ['25', '74.8', '68', '34'],
              ['50', '143', '130', '65'],
              ['100', '273', '248', '124'],
              ['200', '528', '480', '240']
            ]
          },
          adult: true
        }
      ],
      quiz: [
        q(
          'Which current do you use to size motor branch conductors?',
          ['Table 430.250 FLC', 'The nameplate FLA', 'The locked-rotor current'],
          '430.6(A)(1): the tables, not the nameplate, for conductors and short-circuit protection.'
        ),
        q(
          'Motor branch conductors must be at least…',
          ['125 % of the FLC', '100 % of the FLC', '250 % of the FLC'],
          'NEC 430.22: 125 % of the table full-load current.'
        ),
        q(
          'The maximum inverse-time breaker for a motor is normally…',
          ['250 % of FLC', '125 % of FLC', '800 % of FLC'],
          'Table 430.52. 800 % is for instantaneous-trip breakers.'
        ),
        q(
          'A motor with a service factor of 1.15 gets an overload set at no more than…',
          ['125 % of nameplate current', '115 %', '100 %'],
          '430.32(A)(1).'
        ),
        q('A 50 hp, 460 V motor has a table FLC of…', ['65 A', '124 A', '34 A'], 'Table 430.250.')
      ],
      resources: [R.nec, R.holt, R.sinst],
      terms: [
        ['FLC', 'Full-load current from the NEC motor tables.'],
        ['FLA', 'Full-load amps on the motor nameplate.'],
        ['Service factor', 'How much continuous overload the motor tolerates, such as 1.15.'],
        [
          'Branch-circuit short-circuit and ground-fault protection',
          'The breaker or fuses that clear faults; sized from Table 430.52.'
        ]
      ]
    },
    /* ---------------------------------------------------------------- 3 wire and conduit */
    {
      id: 'conductors',
      stage: 'ind',
      title: 'Conductors, ampacity and conduit fill',
      level: 'Intermediate',
      minutes: 40,
      big: {
        kids: 'Wires get warm when current flows. Thicker wire can carry more. Hot rooms and lots of wires packed together make it harder for heat to escape, so the wire has to be bigger.',
        adult:
          'Ampacity from Table 310.16, the terminal temperature limit, ambient-temperature correction, adjustment for more than three current-carrying conductors, small-conductor limits, and conduit fill from Chapter 9.'
      },
      labs: [
        {
          id: 'ind-wire',
          intro:
            'Pick a load, the room temperature and how many wires share the conduit. See the ampacity derate live, then watch the wires fill the conduit.'
        }
      ],
      sections: [
        {
          h: 'Why ampacity changes',
          list: [
            'Ampacity is the current a conductor can carry continuously without its insulation getting too hot.',
            'Higher ambient temperature leaves less room for heating: multiply by the correction factor in 310.15(B)(1).',
            'More than three current-carrying conductors in a raceway heat each other: multiply by the adjustment factor in 310.15(C)(1): 4–6 wires 80 %, 7–9 70 %, 10–20 50 %.',
            'Most terminals are rated 75 °C, so you may start derating from the 90 °C column but the final ampacity can never exceed the 75 °C value (110.14(C)).'
          ]
        },
        {
          h: 'Copper ampacity, Table 310.16 (selected)',
          table: {
            head: ['Size', '60 °C', '75 °C', '90 °C'],
            rows: [
              ['12 AWG', '20', '25', '30'],
              ['10 AWG', '30', '35', '40'],
              ['8 AWG', '40', '50', '55'],
              ['6 AWG', '55', '65', '75'],
              ['4 AWG', '70', '85', '95'],
              ['1/0', '125', '150', '170'],
              ['4/0', '195', '230', '260'],
              ['500 kcmil', '320', '380', '430']
            ]
          }
        },
        {
          h: 'Conduit fill',
          p: [
            'Chapter 9, Table 1: one conductor may fill 53 % of the conduit area, two 31 %, three or more 40 %. Add up the conductor areas (Table 5 for the insulation type) and compare with 40 % of the conduit area (Table 4 for the conduit type). Informative Annex C gives ready-made tables when all wires are the same size.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'Eight current-carrying conductors share a conduit. The adjustment factor is…',
          ['70 %', '80 %', '50 %'],
          '310.15(C)(1): 7–9 conductors, 70 %.'
        ),
        q(
          'Why can the final ampacity not exceed the 75 °C column on most equipment?',
          ['The terminals are rated 75 °C', 'Copper melts above 75 °C', 'Conduit is rated 75 °C'],
          '110.14(C): the weakest link is the termination.'
        ),
        q(
          'Three or more conductors may fill a conduit to…',
          ['40 %', '53 %', '100 %'],
          'Chapter 9, Table 1.'
        ),
        q(
          'A room at 45 °C means the ampacity must be…',
          ['Reduced with a correction factor', 'Increased', 'Left alone'],
          'Hotter surroundings leave less room for heating.'
        ),
        q('4 AWG copper at 75 °C is rated…', ['85 A', '70 A', '95 A'], 'Table 310.16.')
      ],
      resources: [R.wAmp, R.wConduit, R.nec],
      terms: [
        ['Ampacity', 'The current a conductor can carry continuously under the conditions of use.'],
        ['Correction factor', 'Multiplier for ambient temperature.'],
        ['Adjustment factor', 'Multiplier for more than three current-carrying conductors together.'],
        ['Conduit fill', "How much of the conduit's area the conductors take up."]
      ]
    },
    /* ---------------------------------------------------------------- 4 transformers */
    {
      id: 'transformers',
      stage: 'ind',
      title: 'Transformers: sizing and connections',
      level: 'Advanced',
      minutes: 45,
      big: {
        kids: 'A transformer changes voltage using two coils on one iron core. Factories get very high voltage and transformers step it down to 480 V for big motors and 120 V for lights and plugs.',
        adult:
          'kVA and full-load current, percent impedance and the fault current it lets through, delta-wye and wye-delta connections and the 30° phase shift, the separately derived system and its grounding, and overcurrent protection per 450.3(B).'
      },
      labs: [
        {
          id: 'ind-xfmr',
          intro:
            'Size a transformer, see its currents and the fault current through it, and watch the delta-wye phasors turn with their 30° shift.'
        }
      ],
      sections: [
        {
          h: 'The numbers',
          list: [
            'Three-phase full-load current: I = kVA × 1000 ÷ (1.732 × V). A 75 kVA 480–208Y/120 V transformer: 90 A primary, 208 A secondary.',
            'Percent impedance (%Z) on the nameplate sets how much fault current can get through: with an unlimited source, I fault ≈ I full-load ÷ (%Z ÷ 100). At 5 %Z that is 20 times full load.',
            'kVA = V × I × 1.732 ÷ 1000 for three phase, V × I ÷ 1000 for single phase.'
          ]
        },
        {
          h: 'Delta-wye: the workhorse',
          p: [
            'Most industrial step-down transformers are delta primary, wye secondary. The wye gives a neutral for 120 or 277 V loads, the delta traps triplen harmonics, and the secondary voltages lead (or lag) the primary by 30°. Parallel transformers must have the same phase shift.',
            'The secondary is a separately derived system: it needs its own system bonding jumper, grounding electrode conductor and equipment grounding (250.30).'
          ]
        },
        {
          h: 'Overcurrent protection (450.3(B), 1000 V and below)',
          list: [
            'Primary protection only: no more than 125 % of primary current (next standard size up allowed when the current is 9 A or more).',
            'Primary and secondary protection: primary up to 250 %, secondary 125 %.',
            'Secondary conductors need their own protection under 240.21(C): the tap rules.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'Secondary full-load current of a 75 kVA, 208 V three-phase transformer is about…',
          ['208 A', '90 A', '360 A'],
          '75,000 ÷ (1.732 × 208) ≈ 208 A.'
        ),
        q(
          'With 5 %Z and an unlimited source, the fault current is about…',
          ['20 × full-load current', '5 × full-load current', '100 × full-load current'],
          '1 ÷ 0.05 = 20.'
        ),
        q(
          'A delta-wye transformer shifts the phase angle by…',
          ['30°', '0°', '120°'],
          'The wye voltages are shifted 30° from the delta.'
        ),
        q(
          'The wye secondary of a transformer is…',
          [
            'A separately derived system needing its own bonding',
            'Grounded only at the service',
            'Never grounded'
          ],
          'NEC 250.30: its own system bonding jumper and grounding electrode conductor.'
        ),
        q(
          'Primary-only protection on a transformer is normally limited to…',
          ['125 % of primary current', '250 %', '600 %'],
          '450.3(B).'
        )
      ],
      resources: [R.wDY, R.aac, R.nec],
      terms: [
        ['kVA', 'Apparent power rating of a transformer.'],
        [
          '%Z',
          'Percent impedance: the voltage needed to push full-load current through a shorted secondary, as a percentage.'
        ],
        [
          'Separately derived system',
          'A system with no direct connection to the supply conductors, such as a transformer secondary.'
        ],
        ['Phase shift', 'The angle between primary and secondary voltages: 30° for delta-wye.']
      ]
    },
    /* ---------------------------------------------------------------- 5 grounding */
    {
      id: 'grounding-ind',
      stage: 'ind',
      title: 'System grounding: solid, ungrounded, high-resistance',
      level: 'Advanced',
      minutes: 40,
      big: {
        kids: 'Grounding gives a fault current an easy path home so the breaker trips fast. Some factories ground their power in a special way so a single fault does not stop the machines.',
        adult:
          'Solidly grounded wye, ungrounded delta and high-resistance grounded (HRG) systems: what happens on the first ground fault in each, voltages to ground, ground detectors, finding the fault, and the difference between grounding and bonding.'
      },
      labs: [
        {
          id: 'ind-ground',
          intro:
            'Choose a grounding system, put a ground fault on a phase and watch the voltages to ground, the fault current and the detector lamps.'
        }
      ],
      sections: [
        {
          h: 'Grounding vs bonding',
          list: [
            'Grounding connects the system to the earth (limits voltage from lightning and line surges).',
            'Bonding connects all metal parts together and back to the source with a low-impedance path, so a fault draws enough current to trip the breaker fast. The earth is not a fault-clearing path.'
          ]
        },
        {
          h: 'Three ways to ground a 480 V system',
          table: {
            head: ['System', 'First ground fault', 'Good for'],
            rows: [
              [
                'Solidly grounded wye',
                'Large fault current; the breaker trips',
                'Most systems; easy to protect, 277 V lighting'
              ],
              [
                'Ungrounded delta',
                'Almost no current; keeps running; other phases rise to 480 V to ground',
                'Old plants that cannot stop; needs ground detectors'
              ],
              [
                'High-resistance grounded (HRG)',
                'A resistor limits the fault to a few amps; keeps running and alarms',
                'Process plants; a pulsing circuit helps find the fault'
              ]
            ]
          }
        },
        {
          h: 'Why ungrounded systems are risky',
          p: [
            'The first ground fault goes unnoticed unless someone watches the detector lamps. A second fault on another phase is a phase-to-phase short through the building steel. Intermittent (arcing) ground faults can build up transient overvoltages several times normal that damage insulation. NEC 250.21(B) requires ground detectors on ungrounded systems from 120 to 1000 V.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'On an ungrounded system with one phase faulted to ground, the other two phases measure to ground about…',
          ['Full line voltage (480 V)', '277 V', '0 V'],
          'The system "floats" on the faulted phase.'
        ),
        q(
          'A high-resistance grounded system on its first ground fault…',
          ['Limits the current, keeps running and alarms', 'Trips the main breaker', 'Does nothing at all'],
          'That is its purpose.'
        ),
        q(
          'Which path clears a ground fault quickly?',
          ['The equipment grounding conductor back to the source', 'The earth', 'The neutral at the load'],
          'The earth has too much impedance to trip a breaker.'
        ),
        q(
          'Ground detectors are required on ungrounded systems by…',
          ['250.21(B)', '430.52', '310.16'],
          'Ground detectors for 120–1000 V ungrounded systems.'
        ),
        q(
          'Bonding means…',
          [
            'Connecting metal parts together and back to the source',
            'Driving a ground rod',
            'Insulating the neutral'
          ],
          'Bonding makes a low-impedance fault path.'
        )
      ],
      resources: [R.wEarth, R.nec, R.sinst],
      terms: [
        ['HRG', 'High-resistance grounding: a resistor in the neutral limits ground-fault current.'],
        ['Bonding', 'Connecting metal parts to make a continuous, low-impedance path.'],
        ['Ground detector', 'Lamps or a relay that show a ground fault on an ungrounded system.'],
        [
          'Equipment grounding conductor',
          'The wire or raceway that carries fault current back to the source.'
        ]
      ]
    },
    /* ---------------------------------------------------------------- 6 fault current and coordination */
    {
      id: 'faults',
      stage: 'ind',
      title: 'Fault current and coordination',
      level: 'Advanced',
      minutes: 45,
      big: {
        kids: 'When wires touch by accident, a huge current flows. Breakers must be strong enough to stop it, and the right breaker, the one closest to the problem, should trip first.',
        adult:
          'Available fault current, interrupting ratings (AIC) and short-circuit current ratings (SCCR), the point-to-point method, time-current curves, and selective coordination between upstream and downstream devices.'
      },
      labs: [
        {
          id: 'ind-coord',
          intro:
            'Drag the settings of two breakers on a time-current curve until only the closest one trips for a fault, then work out fault currents against the clock.'
        }
      ],
      sections: [
        {
          h: 'How big can a fault be?',
          list: [
            'The available fault current at a point is limited by the utility, the transformer impedance and the conductors between.',
            'Every device must be able to interrupt the fault current where it is installed (110.9) and every assembly must have a short-circuit current rating at least as high (110.10, SCCR marked on industrial control panels, 409.110).',
            "Point-to-point method: start with the transformer's let-through current, then reduce it for each length of conductor: f = 1.732 × L × I ÷ (C × V), multiplier M = 1 ÷ (1 + f)."
          ]
        },
        {
          h: 'Reading a time-current curve',
          list: [
            'Current goes along the bottom (log scale), time up the side (log scale).',
            'A breaker curve has a long-time band (overload), sometimes a short-time band, and an instantaneous trip at the bottom.',
            'Two devices are selectively coordinated when the downstream curve is entirely to the left of and below the upstream curve for all currents up to the available fault: only the device nearest the fault opens.'
          ]
        },
        {
          h: 'Where coordination is required',
          p: [
            'Emergency systems (700.32), legally required standby (701.32), critical operations power (708.54), elevators (620.62) and fire pumps. For other systems it is good practice: a fault in one motor should not black out the whole plant.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'A breaker must be able to interrupt…',
          ['The available fault current where it is installed', 'Its trip setting', 'Twice its trip setting'],
          'NEC 110.9: interrupting rating at least the available fault current.'
        ),
        q(
          'On a time-current curve, current is plotted…',
          ['Along the bottom on a log scale', 'Up the side', 'In a circle'],
          'Time is up the side.'
        ),
        q(
          'Selective coordination means…',
          [
            'Only the device nearest the fault opens',
            'All breakers trip together',
            'The main breaker always trips first'
          ],
          'It keeps the rest of the system on.'
        ),
        q(
          'Longer conductors between the transformer and the fault make the fault current…',
          ['Smaller', 'Larger', 'The same'],
          'Conductor impedance limits it.'
        ),
        q(
          'SCCR stands for…',
          [
            'Short-circuit current rating',
            'Single-circuit control relay',
            'Standard cable cross-section rating'
          ],
          'The fault current an assembly can withstand.'
        )
      ],
      resources: [R.wFault, R.nec, R.holt],
      terms: [
        ['Available fault current', 'The maximum current that would flow in a bolted short at a point.'],
        ['AIC', 'Ampere interrupting capacity of a breaker or fuse.'],
        ['SCCR', 'Short-circuit current rating of an assembly such as a control panel.'],
        ['Time-current curve', 'A log-log graph of how long a device takes to trip at each current.']
      ]
    },
    /* ---------------------------------------------------------------- 7 arc flash */
    {
      id: 'arcflash',
      stage: 'ind',
      title: 'Arc flash and NFPA 70E',
      level: 'Advanced',
      minutes: 45,
      big: {
        kids: 'An electrical explosion called an arc flash can be hotter than the surface of the sun. Electricians turn the power off before working, and wear special clothing when they must be close to live parts.',
        adult:
          'Shock and arc-flash risk assessment under NFPA 70E: establishing an electrically safe work condition first, the hierarchy of controls, approach boundaries, the arc-flash boundary, the table method for PPE categories, arc ratings, labels and energized work permits.'
      },
      labs: [
        {
          id: 'ind-arc',
          intro:
            'Pick the equipment and its fault data, find the PPE category and boundaries from the table method, then dress the worker before the clock runs out.'
        }
      ],
      sections: [
        {
          h: 'Turn it off first',
          list: [
            'An electrically safe work condition (lockout/tagout, verified absence of voltage) is the first and best choice (70E 110.2, 120).',
            'Energized work is only justified when de-energizing creates a greater hazard or is infeasible, and needs an energized electrical work permit, except for testing and troubleshooting (130.2).',
            'Testing for absence of voltage is itself energized work: wear the PPE for it.'
          ]
        },
        {
          h: 'Boundaries (480 V systems)',
          table: {
            head: ['Boundary', 'Distance', 'Who may cross'],
            rows: [
              [
                'Limited approach (fixed parts)',
                '1.0 m (3 ft 6 in)',
                'Qualified persons, or escorted unqualified'
              ],
              ['Restricted approach', '0.3 m (1 ft)', 'Qualified persons with shock PPE and a plan'],
              [
                'Arc-flash boundary',
                'From the risk assessment or the PPE table',
                'Anyone inside needs arc-rated PPE'
              ]
            ]
          }
        },
        {
          h: 'PPE categories (table method)',
          table: {
            head: ['Category', 'Minimum arc rating', 'Typical clothing'],
            rows: [
              [
                '1',
                '4 cal/cm²',
                'Arc-rated shirt and trousers, face shield, hard hat, glasses, hearing protection, leather gloves'
              ],
              ['2', '8 cal/cm²', 'As category 1 with an arc-rated balaclava or flash hood'],
              ['3', '25 cal/cm²', 'Arc-rated flash suit, hood, gloves'],
              ['4', '40 cal/cm²', 'Heavier arc-rated flash suit and hood']
            ]
          },
          note: {
            kind: 'safety',
            text: "The table method only applies within its limits (maximum fault current and clearing time for each equipment type). Outside them, an incident energy analysis (IEEE 1584) is required. Follow your employer's electrical safety program and the label on the equipment."
          }
        }
      ],
      quiz: [
        q(
          'The first choice before working on equipment is…',
          ['Create an electrically safe work condition', 'Wear category 4 PPE', 'Work fast'],
          'De-energize, lock out, verify.'
        ),
        q(
          'Category 2 PPE has a minimum arc rating of…',
          ['8 cal/cm²', '4 cal/cm²', '40 cal/cm²'],
          'Cat 1: 4, Cat 2: 8, Cat 3: 25, Cat 4: 40.'
        ),
        q(
          'Testing for absence of voltage is…',
          ['Energized work that needs PPE', 'Safe without PPE', 'Not allowed'],
          'Until proven dead, it is live.'
        ),
        q(
          'The restricted approach boundary on a 480 V system is about…',
          ['0.3 m (1 ft)', '3 m (10 ft)', '6 m (20 ft)'],
          'NFPA 70E Table 130.4(E)(a).'
        ),
        q(
          "When the equipment is outside the PPE table's limits you must…",
          ['Do an incident energy analysis', 'Use category 1', 'Ignore the label'],
          'The table method has limits.'
        )
      ],
      resources: [R.e70, R.wArc, R.osha],
      terms: [
        ['Arc flash', 'A dangerous release of energy from an electric arc through air.'],
        [
          'Arc-flash boundary',
          'The distance at which incident energy is 1.2 cal/cm²: a second-degree burn threshold.'
        ],
        ['Incident energy', 'Heat energy on a surface at the working distance, in cal/cm².'],
        ['Electrically safe work condition', 'Disconnected, locked out, tested and grounded where needed.']
      ]
    },
    /* ---------------------------------------------------------------- 8 VFDs */
    {
      id: 'vfd',
      stage: 'ind',
      title: 'Variable-frequency drives (VFDs)',
      level: 'Advanced',
      minutes: 55,
      big: {
        kids: 'A VFD is a smart box that can run a motor slow or fast. It turns the power into DC, then chops it very fast to make new AC at any speed. Pumps and fans save a lot of energy this way.',
        adult:
          'Rectifier, DC bus and IGBT inverter; PWM and the volts-per-hertz ratio; key parameters (acceleration, deceleration, minimum and maximum speed, motor data, current limit); common faults (overcurrent, DC bus overvoltage, undervoltage, ground fault, overtemperature) and how to fix their causes; harmonics, reflected waves and bypass.'
      },
      labs: [
        {
          id: 'ind-vfd',
          intro:
            'Run a drive: set the speed and ramps, watch the DC bus and the PWM waveform, then troubleshoot drive faults against the clock.'
        }
      ],
      sections: [
        {
          h: 'Inside the drive',
          list: [
            'Rectifier: six diodes turn 480 V AC into about 650 V DC (1.35 × the line voltage).',
            'DC bus: big capacitors smooth it. A charging resistor limits inrush when power is applied.',
            'Inverter: six IGBTs switch the DC on and off thousands of times a second (the carrier frequency, 2–16 kHz) with pulse-width modulation, so the motor current follows a sine wave at the frequency the drive chooses.',
            'Volts per hertz: to keep the motor flux constant, voltage rises with frequency. 460 V at 60 Hz is about 7.7 V/Hz, so 30 Hz gets about 230 V.'
          ]
        },
        {
          h: 'Faults and what they usually mean',
          table: {
            head: ['Fault', 'Usual cause', 'Fix'],
            rows: [
              [
                'Overcurrent',
                'Acceleration too fast, jammed load, motor or cable short',
                'Longer accel time, check the load, megger motor and cable'
              ],
              [
                'DC bus overvoltage',
                'Deceleration too fast: the load drives the motor as a generator',
                'Longer decel time, a braking resistor, or regenerative unit'
              ],
              ['Undervoltage', 'Supply dip or lost phase', 'Check the supply voltage, all three phases'],
              [
                'Ground fault',
                'Damaged motor or cable insulation',
                'Lock out and megger the motor and cable'
              ],
              [
                'Overtemperature',
                'Blocked fan or filter, hot room',
                'Clean filters, check fans and cabinet cooling'
              ]
            ]
          }
        },
        {
          h: 'Installation points',
          list: [
            'Long motor leads cause reflected-wave voltage spikes at the motor: use inverter-duty motors, output reactors or dv/dt filters.',
            'A 6-pulse drive draws harmonic currents (mostly 5th and 7th): line reactors (3–5 %) or a DC choke reduce them.',
            'Shaft voltage can damage bearings: shaft grounding rings on larger motors.',
            'A bypass contactor lets the motor run across the line if the drive fails; the overload must still protect it.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'The DC bus of a drive on 480 V is about…',
          ['650 V DC', '480 V DC', '120 V DC'],
          '1.35 × 480 ≈ 650.'
        ),
        q(
          'A drive trips on DC bus overvoltage when stopping. The first thing to try is…',
          ['A longer deceleration time', 'A shorter deceleration time', 'A bigger breaker'],
          'The motor is regenerating into the bus.'
        ),
        q(
          'At 30 Hz, a drive following 460 V / 60 Hz V/Hz gives about…',
          ['230 V', '460 V', '115 V'],
          'Half the frequency, half the voltage.'
        ),
        q(
          'Drive ground-fault trips usually point to…',
          ['Motor or cable insulation damage', 'A loose control wire', 'Too long an acceleration time'],
          'Megger the motor and cable.'
        ),
        q(
          'Long leads between drive and motor can cause…',
          ['Reflected-wave voltage spikes', 'Lower speed', 'Lower harmonics'],
          'Use reactors or filters.'
        )
      ],
      resources: [R.wVFD, R.sinst, R.wHarm],
      terms: [
        ['IGBT', "Insulated-gate bipolar transistor: the fast switch in a drive's inverter."],
        ['PWM', 'Pulse-width modulation: switching with varying pulse widths to make a sine-like current.'],
        ['V/Hz', 'Volts per hertz: keeps the motor flux constant as speed changes.'],
        ['Carrier frequency', 'How fast the inverter switches, usually 2–16 kHz.']
      ]
    },
    /* ---------------------------------------------------------------- 9 MCC and switchgear */
    {
      id: 'mcc',
      stage: 'ind',
      title: 'Motor control centers and switchgear',
      level: 'Intermediate',
      minutes: 40,
      big: {
        kids: 'A motor control center is a tall row of cabinets with drawers called buckets. Each bucket runs one motor. Electricians can pull a bucket out to fix it while the others keep working.',
        adult:
          'MCC construction (horizontal and vertical bus, plug-in buckets, stabs, wireways), NEMA wiring classes and types, switchboards versus switchgear, draw-out breakers and racking, and the safe procedure for working on a bucket.'
      },
      labs: [
        {
          id: 'ind-mcc',
          intro:
            'A 3D MCC lineup. Click a bucket to read it, then put the bucket lockout steps in order against the clock.'
        }
      ],
      sections: [
        {
          h: 'How an MCC is built',
          list: [
            'A main horizontal bus runs along the top of the lineup; each section has a vertical bus behind the buckets.',
            'Plug-in buckets hold a disconnect (breaker or fused switch), a starter or drive, and control parts. Stabs on the back grip the vertical bus.',
            'The bucket door is interlocked with the disconnect handle: the door cannot open with it ON (without defeating the interlock).',
            'Wireways run along the top, bottom and side of each section for field cables.'
          ]
        },
        {
          h: 'Switchboards and switchgear',
          list: [
            'Switchboards (UL 891): fixed or plug-in molded-case and insulated-case breakers, front access.',
            'Low-voltage switchgear (UL 1558): draw-out power circuit breakers in separate compartments, built to withstand faults longer so coordination is easier.',
            'Racking a draw-out breaker in or out is a high-risk task: use remote racking where available and the PPE on the label.'
          ]
        },
        {
          h: 'Working on a bucket',
          list: [
            'Open the bucket disconnect, then open the door (the interlock).',
            'Lock and tag the disconnect handle.',
            'Test for absence of voltage on the load side (with the right PPE), including control voltage from other sources.',
            'Withdrawing a bucket from a live bus is a risk in itself: some plants require the whole section to be de-energized or the use of remote withdrawal.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'In an MCC, the bucket connects to power through…',
          ['Stabs gripping the vertical bus', 'A plug in the wall', 'Bolted cables'],
          'Plug-in stabs.'
        ),
        q(
          'The bucket door interlock stops you from…',
          ['Opening the door with the disconnect ON', 'Starting the motor', 'Reading the nameplate'],
          'Defeating it is a serious hazard.'
        ),
        q(
          'Draw-out power circuit breakers are typical of…',
          ['Low-voltage switchgear', 'Panelboards', 'Load centres'],
          'UL 1558 switchgear.'
        ),
        q(
          'Before working in a bucket, after locking out you must…',
          ['Test for absence of voltage', 'Start the motor to check', 'Remove the fuses with bare hands'],
          'Verify, including control voltage from elsewhere.'
        ),
        q(
          'The main horizontal bus of an MCC runs…',
          ['Along the lineup, usually at the top', 'Down each bucket', 'Under the floor'],
          'Vertical bus drops off it in each section.'
        )
      ],
      resources: [R.wMCC, R.wSwg, R.e70],
      terms: [
        ['Bucket', 'A plug-in unit in an MCC holding one starter or drive.'],
        ['Stab', 'A spring-loaded clip that connects a bucket to the vertical bus.'],
        ['Racking', 'Moving a draw-out breaker between connected, test and disconnected positions.'],
        ['Switchgear', 'Assemblies of draw-out power circuit breakers in compartments.']
      ]
    },
    /* ---------------------------------------------------------------- 10 generators and ATS */
    {
      id: 'standby',
      stage: 'ind',
      title: 'Generators and transfer switches',
      level: 'Intermediate',
      minutes: 40,
      big: {
        kids: 'When the power goes out, a big engine-generator can start by itself. A transfer switch moves the building from the power company to the generator, and back again when the power returns.',
        adult:
          'Emergency, legally required and optional standby systems; the automatic transfer sequence and its timers; open, delayed and closed transition; neutral switching; generator sizing for motor starting; and testing (NFPA 110).'
      },
      labs: [
        {
          id: 'ind-ats',
          intro:
            'Pull the utility power and watch the generator start, the transfer switch move and the timers count. Then try the call-outs.'
        }
      ],
      sections: [
        {
          h: 'Three kinds of standby',
          table: {
            head: ['System', 'NEC article', 'Transfer within'],
            rows: [
              ['Emergency (egress lighting, fire alarm)', '700', '10 seconds'],
              ['Legally required standby (smoke control, some water and sewage)', '701', '60 seconds'],
              ['Optional standby (process, data, comfort)', '702', 'As the owner chooses']
            ]
          }
        },
        {
          h: 'The transfer sequence',
          list: [
            'Utility fails (voltage below pickup on any phase).',
            'Engine start delay (TDES, about 1–3 s) rides through short dips.',
            'The generator starts and reaches voltage and frequency.',
            'Transfer delay to emergency (TDNE) then the switch moves to the generator.',
            'Utility returns: retransfer delay (TDEN, often 5–30 min) proves it is stable, then back to normal.',
            'Engine cool-down (TDEC, about 5 min) running unloaded, then stop.'
          ]
        },
        {
          h: 'Motors and transfer',
          p: [
            'Transferring a running motor between two sources out of phase can cause a damaging current and torque surge. Delayed transition (pause in the neutral position) or an in-phase monitor avoids it; closed transition (make before break) needs the sources synchronized and utility approval.'
          ],
          adult: true
        }
      ],
      quiz: [
        q(
          'Emergency systems must transfer within…',
          ['10 seconds', '60 seconds', '5 minutes'],
          'NEC 700.12: emergency power within 10 seconds.'
        ),
        q(
          'The retransfer delay to normal (TDEN) exists to…',
          ['Prove the utility is stable before going back', 'Cool the engine', 'Start the engine'],
          'Utility power often flickers after restoration.'
        ),
        q(
          'After retransfer the generator…',
          ['Runs unloaded to cool down, then stops', 'Stops immediately', 'Keeps running forever'],
          'The engine cool-down timer (TDEC) runs it unloaded first.'
        ),
        q(
          'Why use delayed transition for large motors?',
          ['To let the motor field decay before reconnecting', 'To save fuel', 'To test the alarms'],
          'Out-of-phase reconnection causes surges.'
        ),
        q('Optional standby is covered by NEC Article…', ['702', '700', '430'], 'Article 702.')
      ],
      resources: [R.wATS, R.wGen, R.nec],
      terms: [
        ['ATS', 'Automatic transfer switch.'],
        ['TDES', 'Time delay engine start.'],
        ['TDEN', 'Time delay emergency to normal (retransfer).'],
        ['Closed transition', 'Make-before-break transfer with the sources synchronized.']
      ]
    },
    /* ---------------------------------------------------------------- 11 power quality */
    {
      id: 'powerquality',
      stage: 'ind',
      title: 'Power quality: harmonics and power factor',
      level: 'Advanced',
      minutes: 45,
      big: {
        kids: 'Clean electricity is a smooth wave. Computers and drives can make it wobbly and lumpy, and some machines waste power. Electricians measure this and fix it with special filters and capacitors.',
        adult:
          'Real, reactive and apparent power; power factor and its correction with capacitors (kvar = kW × (tan φ1 − tan φ2)); harmonics from non-linear loads, THD, triplen currents in the neutral, and mitigation (reactors, K-rated transformers, filters, IEEE 519).'
      },
      labs: [
        {
          id: 'ind-pq',
          intro:
            'Build a distorted wave from harmonics and watch THD and the neutral current, then size capacitors to correct the power factor.'
        }
      ],
      sections: [
        {
          h: 'Power factor',
          list: [
            'Power factor = kW ÷ kVA. Induction motors draw magnetizing (reactive) current, so a lightly loaded motor may run at 0.7 PF or worse.',
            'Low PF means more current for the same work: bigger cables and transformers, and utility penalty charges.',
            'Capacitors supply the reactive power locally: kvar needed = kW × (tan φ1 − tan φ2), where φ = arccos(PF).',
            'Do not put correction capacitors on the output of a VFD, and watch for resonance with harmonics.'
          ]
        },
        {
          h: 'Harmonics',
          list: [
            'Non-linear loads (drives, rectifiers, LED drivers, computers) draw current in pulses. Those pulses are made of the 60 Hz fundamental plus harmonics: 3rd (180 Hz), 5th (300 Hz), 7th (420 Hz) and so on.',
            'THD = √(sum of the squares of the harmonics) ÷ fundamental.',
            'Triplen harmonics (3rd, 9th…) from single-phase loads add up in the neutral instead of cancelling: the neutral can carry more than the phase conductors.',
            'Mitigation: line reactors and DC chokes on drives, 12- or 18-pulse drives, active filters, K-rated or harmonic-mitigating transformers, oversized neutrals.'
          ]
        },
        {
          h: 'Measuring',
          p: [
            'Use a true-RMS meter: an average-responding meter reads distorted currents wrongly. A power-quality analyzer logs voltage sags, swells, harmonics and power factor over time.'
          ],
          adult: true
        }
      ],
      quiz: [
        q('Power factor is…', ['kW ÷ kVA', 'kVA ÷ kW', 'V × A'], 'Real power divided by apparent power.'),
        q(
          'Triplen harmonic currents from single-phase loads…',
          ['Add up in the neutral', 'Cancel in the neutral', 'Only flow in phase A'],
          '3rd, 9th, 15th are in phase on all three phases.'
        ),
        q(
          'Which meter should you use on distorted currents?',
          ['True-RMS', 'Average-responding', 'Any analog meter'],
          'Average-responding meters read wrong.'
        ),
        q(
          'Capacitors correct power factor by…',
          ['Supplying reactive power locally', 'Reducing real power', 'Raising frequency'],
          "They cancel the motor's reactive draw."
        ),
        q(
          'The main harmonics of a 6-pulse drive are…',
          ['5th and 7th', '2nd and 4th', '3rd only'],
          '6k ± 1: 5, 7, 11, 13.'
        )
      ],
      resources: [R.wHarm, R.wPF, R.aac],
      terms: [
        ['Power factor', 'The ratio of real power to apparent power.'],
        ['kvar', 'Kilovolt-amperes reactive: reactive power.'],
        ['THD', 'Total harmonic distortion.'],
        ['Triplen harmonics', 'Odd multiples of the 3rd harmonic; they add in the neutral.']
      ]
    },
    /* ---------------------------------------------------------------- 12 hazardous locations */
    {
      id: 'hazloc',
      stage: 'ind',
      title: 'Hazardous (classified) locations',
      level: 'Advanced',
      minutes: 40,
      big: {
        kids: 'Some places have gas or dust in the air that could explode from a tiny spark. Electrical equipment there is specially built so it cannot set the air on fire.',
        adult:
          'Class I, II and III; Divisions 1 and 2; Zones 0, 1, 2 and 20, 21, 22; gas and dust groups; temperature codes; protection methods (explosionproof, intrinsically safe, purged, nonincendive); sealing fittings; and reading equipment markings (NEC Articles 500–506).'
      },
      labs: [
        {
          id: 'ind-hazloc',
          intro:
            'Classify real-world areas, decode equipment markings and pick the seal: rapid-fire, against the clock.'
        }
      ],
      sections: [
        {
          h: 'Class, Division, Group',
          table: {
            head: ['', 'Means', 'Examples'],
            rows: [
              ['Class I', 'Flammable gases or vapours', 'Refineries, paint booths, fuel dispensing'],
              ['Class II', 'Combustible dust', 'Grain elevators, flour mills, coal, metal powders'],
              ['Class III', 'Ignitable fibres and flyings', 'Textile mills, sawmills'],
              ['Division 1', 'Hazard present in normal operation', 'Inside a paint booth'],
              ['Division 2', 'Hazard present only if something fails', 'Around sealed piping and pumps'],
              ['Groups A–D', 'Gases: A acetylene, B hydrogen, C ethylene, D propane/gasoline', ''],
              ['Groups E–G', 'Dusts: E metal, F carbon, G grain/plastics', '']
            ]
          }
        },
        {
          h: 'Protection methods',
          list: [
            'Explosionproof (XP): an enclosure strong enough to contain an internal explosion and cool the escaping gases through flame paths.',
            'Intrinsically safe (IS): circuits so low in energy they cannot ignite the atmosphere, with barriers in the safe area.',
            'Purged and pressurized: clean air or inert gas keeps the hazard out.',
            'Nonincendive: for Division 2, no sparks in normal operation.',
            'Temperature code (T1 450 °C … T6 85 °C): the maximum surface temperature must be below the autoignition temperature of the material.'
          ]
        },
        {
          h: 'Seals',
          p: [
            'Conduit seals stop gases and flames travelling through conduit. In Class I, Division 1, a seal is required within 18 inches of an enclosure containing arcing devices, and where conduit leaves the classified area (501.15). Seals are poured with sealing compound after the conductors are pulled, and the dam must be done correctly.'
          ],
          adult: true
        }
      ],
      quiz: [
        q('Combustible dust areas are…', ['Class II', 'Class I', 'Class III'], 'Class II: dusts.'),
        q(
          'Division 2 means the hazard is present…',
          ['Only under abnormal conditions', 'In normal operation', 'Never'],
          'Division 1 is normal operation.'
        ),
        q(
          'Gasoline and propane are in group…',
          ['D', 'A', 'G'],
          'A acetylene, B hydrogen, C ethylene, D propane/gasoline.'
        ),
        q(
          'A T3 temperature code means the surface stays below…',
          ['200 °C', '85 °C', '450 °C'],
          'T1 450, T2 300, T3 200, T4 135, T5 100, T6 85 °C.'
        ),
        q(
          'In Class I, Division 1, a conduit seal is required within…',
          ['18 inches of an enclosure with arcing parts', '10 feet', '6 feet'],
          '501.15(A)(1).'
        )
      ],
      resources: [R.wHaz, R.nec, R.osha],
      terms: [
        [
          'Classified location',
          'An area where fire or explosion hazards may exist because of gases, dusts or fibres.'
        ],
        ['Explosionproof', 'Able to contain an internal explosion without igniting the surroundings.'],
        ['Intrinsically safe', 'Too low in energy to ignite the hazardous atmosphere.'],
        ['T-code', 'The maximum surface temperature class of equipment.']
      ]
    }
  );
})();
