/* PLC Academy curriculum: the core modules (Stage 5 is in industrial-content.js). Every module has a big idea (Kids and Adults wording),
   explanation sections (some Adults-only), one or more labs, a five-question quiz, and curated free tutorials.
   A quiz entry is q(question, [right answer, wrong, wrong], reason): the right answer is written first and
   the page shuffles the choices. */
const q = (text, c, w) => ({ q: text, c, w });
const L = (t, u, d) => ({ t, u, d });
const R = {
  plcacademy: L(
    'PLC Academy: Ladder Logic Tutorial',
    'https://www.plcacademy.com/ladder-logic-tutorial/',
    'Free, clear written tutorial that builds ladder logic from relay circuits.'
  ),
  plcacademyHome: L(
    'PLC Academy (free PLC training)',
    'https://www.plcacademy.com/',
    'Free tutorials on ladder logic, function blocks, and several PLC brands.'
  ),
  fbd: L(
    'PLC Academy: Function Block Diagram tutorial',
    'https://www.plcacademy.com/function-block-diagram-programming/',
    'A beginner tutorial for the graphical FBD language.'
  ),
  myplc1: L(
    'MyPLCTraining: Beginner free training, part 1 (Introduction)',
    'https://www.myplctraining.com/blog/beginners-free-plc-training-part-1',
    'A four-part free beginner course; part 1 introduces PLCs.'
  ),
  myplc4: L(
    'MyPLCTraining: Beginner free training, part 4 (Ladder logic)',
    'https://www.myplctraining.com/blog/beginners-free-plc-training-part-4',
    'Applies the basics of ladder logic with worked examples.'
  ),
  autodirect: L(
    'AutomationDirect: free online PLC training',
    'https://www.automationdirect.com/programmable-logic-controllers/plc-training',
    'Vendor training videos on PLCs and programming, free to watch.'
  ),
  solis: L(
    'Solis PLC: free tutorials and courses',
    'https://www.solisplc.com/plc-training',
    'Collection of free tutorials from beginner to professional.'
  ),
  community: L(
    'Automation Community: free online PLC course',
    'https://learn.automationcommunity.com/courses/free-online-plc-course/',
    'A free basic course covering relay instructions and programming.'
  ),
  realpars: L(
    'RealPars',
    'https://www.realpars.com/',
    'Video tutorials on PLC programming and industrial automation.'
  ),
  ytIntro: L(
    'Intro to PLC Programming (full course, video)',
    'https://www.youtube.com/watch?v=RaL22dGGUd8',
    'A long free video course: what a PLC is, data types, and ladder logic.'
  ),
  ytLadder: L(
    'What Is Ladder Logic in PLC Programming? (RealPars, video)',
    'https://www.youtube.com/watch?v=MK2-LD0q0kY',
    'A short video introduction to ladder logic.'
  ),
  openplc: L(
    'OpenPLC: free, open-source PLC editor and runtime',
    'https://autonomylogic.com/products/openplc',
    'Download a free IEC 61131-3 editor and run real programs without buying hardware.'
  ),
  openplcGit: L(
    'OpenPLC runtime on GitHub',
    'https://github.com/thiagoralves/OpenPLC_v3',
    'The open-source runtime that can run on a Raspberry Pi or a PC.'
  ),
  kuphaldt: L(
    'Lessons in Industrial Instrumentation (free textbook, CC BY 4.0)',
    'https://control.com/uploads/Lessons-In-Industrial-Instrumentation-Control.pdf',
    "Tony Kuphaldt's free 3,000-page textbook: analog signals, PID, networks, safety and more."
  ),
  kuphaldtArchive: L(
    'Lessons in Industrial Instrumentation on the Internet Archive',
    'https://archive.org/details/liii_2v32',
    'Same free textbook, with other download formats.'
  ),
  plcopen: L(
    'PLCopen: IEC 61131-3 overview',
    'https://plcopen.org/iec-61131-3',
    'The standard behind LD, FBD, ST, SFC and IL, from the standards body for PLC programming.'
  ),
  codesys: L(
    'CODESYS',
    'https://www.codesys.com/',
    'A widely used IEC 61131-3 programming system with a free-to-try development environment.'
  ),
  factoryio: L(
    'Factory I/O (3D training simulator, free trial)',
    'https://factoryio.com/',
    'Commercial 3D factory simulator that connects to many PLCs and simulators.'
  ),
  wikiPLC: L(
    'Wikipedia: Programmable logic controller',
    'https://en.wikipedia.org/wiki/Programmable_logic_controller',
    'History, hardware, programming and uses.'
  ),
  wikiLadder: L(
    'Wikipedia: Ladder logic',
    'https://en.wikipedia.org/wiki/Ladder_logic',
    'Origins and symbols of ladder diagrams.'
  ),
  wikiLoop: L(
    'Wikipedia: Current loop (4–20 mA)',
    'https://en.wikipedia.org/wiki/Current_loop',
    'Why industrial sensors use 4–20 mA.'
  ),
  wikiPID: L(
    'Wikipedia: PID controller',
    'https://en.wikipedia.org/wiki/Proportional%E2%80%93integral%E2%80%93derivative_controller',
    'The maths and tuning methods behind PID.'
  ),
  wikiContactor: L(
    'Wikipedia: Contactor',
    'https://en.wikipedia.org/wiki/Contactor',
    'How contactors switch motor circuits.'
  ),
  wikiInduction: L(
    'Wikipedia: Induction motor',
    'https://en.wikipedia.org/wiki/Induction_motor',
    'The rotating field and slip.'
  ),
  wikiModbus: L(
    'Wikipedia: Modbus',
    'https://en.wikipedia.org/wiki/Modbus',
    'The simple request/response protocol used everywhere.'
  ),
  wikiOPC: L(
    'Wikipedia: OPC Unified Architecture',
    'https://en.wikipedia.org/wiki/OPC_Unified_Architecture',
    'A secure, platform-independent industrial data protocol.'
  ),
  wikiMQTT: L(
    'Wikipedia: MQTT',
    'https://en.wikipedia.org/wiki/MQTT',
    'The publish/subscribe protocol for IoT.'
  ),
  modbus: L('Modbus Organization', 'https://www.modbus.org/', 'Official specifications for Modbus.'),
  opcf: L('OPC Foundation', 'https://opcfoundation.org/', 'Home of the OPC UA specification.'),
  profinet: L(
    'PROFIBUS & PROFINET International',
    'https://www.profibus.com/',
    'The organization behind PROFINET.'
  ),
  odva: L('ODVA (EtherNet/IP)', 'https://www.odva.org/', 'The organization behind EtherNet/IP and CIP.'),
  mqtt: L('MQTT.org', 'https://mqtt.org/', 'Introduction and specification of MQTT.'),
  loto: L(
    'OSHA 1910.147: control of hazardous energy (lockout/tagout)',
    'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.147',
    'The US rule for isolating machine energy before service.'
  ),
  wikiLoto: L(
    'Wikipedia: Lockout–tagout',
    'https://en.wikipedia.org/wiki/Lockout%E2%80%93tagout',
    'Overview of lockout/tagout practice.'
  ),
  franklinAIM: L(
    'Franklin Electric AIM manual (submersible motors)',
    'https://www.franklinwater.com/resources/franklin-aim',
    'The industry reference for submersible motor application, installation and maintenance: overloads, cooling, unbalance, megger values.'
  ),
  suncamRV: L(
    'SunCam: Motor Control – Reduced Voltage Starters (course PDF)',
    'https://www.suncam.com/miva/downloads/docs/381.pdf',
    'Autotransformer, wye-delta and other reduced-voltage starters: the 1S/2S/RUN sequence and the tap current calculations.'
  ),
  wikiKorn: L(
    'Wikipedia: Korndörfer autotransformer starter',
    'https://en.wikipedia.org/wiki/Kornd%C3%B6rfer_autotransformer_starter',
    'The closed-transition autotransformer connection and its taps.'
  ),
  driller: L(
    'The Driller: Three-phase installations, pump control panels',
    'https://www.thedriller.com/articles/84507-three-phase-installations-pump-control-panels',
    'The four jobs of a pump panel (disconnect, contactor, short-circuit protection, overloads), explained by a pump professional.'
  ),
  schematron: L(
    'Schematron: Electric water pump wiring (general steps)',
    'https://schematron.org/electric-water-pump-wiring.html',
    'General pump wiring steps and safety habits (switch off, prove dead). Written mostly for small single-phase pumps.'
  ),
  accSim: L(
    'ACC Automation: free browser PLC simulator with 3D scenes',
    'https://accautomation.ca/simulator/',
    'Ladder and Structured Text against 3D scenes, with online monitoring and Modbus.'
  ),
  accSeries: L(
    'ACC Automation: Machine Simulator (EasyPLC) learning series',
    'https://accautomation.ca/series/easyplc-software-suite/',
    'Dozens of worked PLC projects (sorting, palletizing, mixing, traffic lights) with videos.'
  ),
  wikiSub: L(
    'Wikipedia: Submersible pump',
    'https://en.wikipedia.org/wiki/Submersible_pump',
    'How submersible pumps work and where they are used.'
  )
};

const PLC_STAGES = [
  ['found', 'Stage 1 · Foundations', 'What a PLC is, what is inside it, how it thinks, and how it is wired.'],
  ['prog', 'Stage 2 · Programming', 'Ladder logic, memory, timers, counters and data.'],
  ['real', 'Stage 3 · Real-world control', 'Analog signals, the five languages, sequences and motors.'],
  ['pro', 'Stage 4 · Professional skills', 'Networks, safety, troubleshooting and projects.']
];

const PLC_MODULES = [
  /* 1 ------------------------------------------------------------ */
  {
    id: 'what',
    stage: 'found',
    title: 'What is a PLC?',
    level: 'Beginner',
    minutes: 15,
    big: {
      kids: 'A PLC is a tough little computer that runs machines. It checks buttons and sensors, decides what to do, and switches motors and lights on or off, over and over, all day.',
      adult:
        'A programmable logic controller (PLC) is a rugged industrial computer that reads inputs, executes a stored program, and drives outputs in a repeating cycle. It replaced hard-wired relay panels with software that can be changed in minutes.'
    },
    labs: [
      {
        id: 'conveyor',
        intro:
          'See a real-looking PLC job: this conveyor line is run by the ladder logic shown below it. Click START and watch what the PLC decides.'
      }
    ],
    sections: [
      {
        h: 'Where you meet PLCs',
        p: [
          'Bottling plants, car factories, water treatment works, lifts, car washes, packaging lines, wind turbines and theme-park rides all use PLCs. Anywhere a machine must repeat a job reliably, a PLC is probably the brain.'
        ],
        list: [
          'Inputs: buttons, switches, sensors (is a box here? is the tank full?).',
          'Logic: the program (if the box is here and the belt is on, then count it).',
          'Outputs: motors, valves, lamps, alarms.'
        ]
      },
      {
        h: 'Why not a normal computer?',
        p: [
          'A PLC is built for factories. It works on 24-volt signals, shrugs off heat, dust, vibration and electrical noise, starts instantly, and keeps running for years. Its program runs on a strict repeating schedule, so the response time is predictable.'
        ],
        table: {
          head: ['', 'Relay panel', 'PLC', 'PC'],
          rows: [
            ['Change the logic', 'Rewire it', 'Edit the program', 'Edit the program'],
            ['Built for factory conditions', 'Yes', 'Yes', 'Usually not'],
            ['Predictable timing', 'Yes', 'Yes', 'Not by default'],
            ['Diagnostics', 'Probe with a meter', 'Online monitoring', 'Depends']
          ]
        },
        adult: true
      },
      {
        h: 'A short history',
        p: [
          'Before the late 1960s, machine control meant walls of relays, wired by hand. Changing a car model could mean rewiring a whole panel. In 1968 General Motors asked for a replacement that electricians could understand and reprogram. The first PLC, the Modicon 084, followed. Ladder logic copied the look of relay diagrams so that electricians could read it straight away. That is why ladder diagrams still look like a ladder.'
        ],
        adult: true
      },
      {
        h: 'Types of PLC',
        list: [
          'Compact ("brick"): CPU, power and a fixed set of I/O in one box. Cheap, good for small machines.',
          'Modular (rack): a CPU plus plug-in I/O modules. Scales from dozens to thousands of points.',
          'Soft PLC: PLC software running on an industrial PC.',
          'Safety PLC: a certified type for safety functions. See the safety module.'
        ],
        adult: true
      },
      {
        note: {
          kind: 'safety',
          text: 'Everything on this site is a simulation. Real machines can hurt people. Real PLC work needs training, authorization, and the right isolation and lock-out procedures.'
        }
      }
    ],
    quiz: [
      q(
        'What does a PLC do over and over?',
        ['Reads inputs, runs its program, sets outputs', 'Surfs the internet', 'Stores food'],
        'A PLC repeats the cycle: read, think, act.'
      ),
      q(
        'Which of these is an INPUT to a PLC?',
        ['A pushbutton or sensor', 'A motor', 'A warning lamp'],
        'Inputs tell the PLC what is happening; outputs are things it switches.'
      ),
      q(
        'Why does a ladder diagram look like a ladder?',
        [
          'It copies relay wiring diagrams that electricians already knew',
          'Because PLCs are shaped like ladders',
          'It is drawn sideways to save paper'
        ],
        'Ladder logic was designed to look like relay circuits.'
      ),
      q(
        'Compared with a hard-wired relay panel, a PLC makes it easier to…',
        [
          "Change the machine's behavior by editing the program",
          'Avoid all maintenance forever',
          'Run without electricity'
        ],
        'Software changes replace rewiring.'
      ),
      q(
        'Which PLC type has the CPU, power supply and I/O in one box?',
        ['Compact (brick)', 'Modular rack', 'Safety relay'],
        'Compact PLCs combine everything; modular ones plug modules onto a rack.'
      )
    ],
    resources: [R.wikiPLC, R.myplc1, R.ytIntro, R.plcacademyHome],
    terms: [
      ['PLC', 'Programmable logic controller: an industrial computer that runs machines.'],
      ['Input', 'A signal going into the PLC, such as a button press.'],
      ['Output', 'A signal the PLC sends out to switch something, such as a motor.'],
      ['Relay panel', 'The older way of controlling machines with many hard-wired relays.']
    ]
  },
  /* 2 ------------------------------------------------------------ */
  {
    id: 'hardware',
    stage: 'found',
    title: 'Inside the PLC: hardware',
    level: 'Beginner',
    minutes: 20,
    big: {
      kids: 'A PLC is a row of little boxes called modules. One gives power, one is the brain, some listen to buttons, and some switch things on. They all click onto a metal rail.',
      adult:
        'A modular PLC is a power supply, a CPU, and I/O and communication modules clipped onto a DIN rail and linked by a backplane bus. Each module has status LEDs and a field-wiring terminal block.'
    },
    labs: [
      {
        id: 'rack',
        intro:
          'Explode the rack, click each module, press the field pushbutton and follow the signal to the lamp. Or take the guided tour.'
      }
    ],
    sections: [
      {
        h: 'The modules, one by one',
        list: [
          'Power supply: makes steady 24 V DC from the mains for the CPU, modules and sensors.',
          'CPU: stores the program and data, runs the scan, controls the bus.',
          'Digital input (DI): reads on/off signals from buttons and sensors.',
          'Digital output (DO): switches on/off loads such as lamps and contactor coils.',
          'Analog input (AI): measures a range (for example 4–20 mA from a level sensor).',
          'Communication: connects networks, HMIs and other devices.'
        ],
        note: {
          kind: 'tip',
          text: 'Look at the LEDs first when something is wrong. Input LED on means the PLC sees the signal; output LED on means the PLC is commanding the output.'
        }
      },
      {
        h: 'Memory and modes',
        p: [
          'The CPU keeps two kinds of memory: program memory (your logic) and data memory (tags such as START, MOTOR, timers and counters). Some data is retentive and survives a power cut; the rest restarts from a known value.',
          'Most PLCs have modes: RUN (executing the program), STOP or PROGRAM (halted; outputs go to their safe state), and sometimes a remote or test mode. Never switch a PLC to RUN without checking that the machine is safe to move.'
        ],
        adult: true
      },
      {
        h: 'The backplane and the rail',
        p: [
          'The DIN rail (a standard metal strip) holds the modules and gives them a common mounting. The backplane bus carries data between the CPU and modules and often power too. In the 3D rack, slow motion shows it as an orange pulse running along the top of the modules.'
        ],
        adult: true
      },
      {
        h: 'Sizing and spares',
        list: [
          'Count the I/O points, then add 15 to 20 % spare for the future.',
          'Size the 24 V supply for the total current plus about 20 to 25 % margin.',
          'Plan fuses or breakers for each output group.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'Which module reads signals from pushbuttons and sensors?',
        ['Digital input module', 'Digital output module', 'Power supply'],
        'DI modules read on/off field signals.'
      ),
      q(
        'What does the PLC power supply usually produce?',
        ['24 V DC', '10,000 V AC', 'Compressed air'],
        '24 V DC is the standard control voltage.'
      ),
      q(
        'An output LED is lit but the motor does not turn. What does the LED tell you?',
        ['The PLC is commanding the output ON', 'The motor is definitely running', 'The CPU has failed'],
        'The LED shows the command, not the result in the field.'
      ),
      q(
        'What holds the modules together and shares data between them?',
        ['The DIN rail and backplane bus', 'A garden hose', 'The program tags'],
        'Modules mount on the rail and talk over the backplane.'
      ),
      q(
        'What is the safest thing to check before switching a PLC to RUN?',
        ['That the machine and the area are safe to move', 'That the lights are on', 'The weather'],
        'Going to RUN can start machinery.'
      )
    ],
    resources: [R.wikiPLC, R.autodirect, R.solis],
    terms: [
      ['CPU', 'The processor: runs the program and the scan.'],
      ['DIN rail', 'A standard metal rail that modules clip onto.'],
      ['Backplane', 'The bus that links modules inside a rack.'],
      ['Module', 'A plug-in unit such as an input, output or communication card.'],
      ['Retentive', 'Memory that keeps its value when power is lost.']
    ]
  },
  /* 3 ------------------------------------------------------------ */
  {
    id: 'scan',
    stage: 'found',
    title: 'The scan cycle',
    level: 'Beginner',
    minutes: 20,
    big: {
      kids: 'A PLC takes turns, like a board game: look at the buttons, think, move the outputs, then do it all again, super fast.',
      adult:
        'A PLC runs a continuous scan: read all inputs into an input image, execute the program top to bottom using that image, write the output image to the real outputs, then do housekeeping. Typical scans take about 1 to 20 ms.'
    },
    labs: [
      {
        id: 'scan',
        intro:
          'Watch one scan in slow motion. Step through it, then change an input in the middle and see what the PLC notices.'
      }
    ],
    sections: [
      {
        h: 'The four phases',
        list: [
          '1. Read inputs: the CPU copies every input terminal into the input image table (a frozen snapshot).',
          '2. Solve the program: rung by rung, top to bottom, using only the snapshot and the current memory.',
          '3. Write outputs: the output image table is copied to the real output terminals.',
          '4. Housekeeping: communications, diagnostics, and the watchdog check.'
        ],
        note: {
          kind: 'tip',
          text: 'Only phase 3 changes the real world. The program can change a bit in memory as often as it likes, but the machine moves only when the outputs are written.'
        }
      },
      {
        h: 'Why a snapshot?',
        p: [
          'If the inputs could change in the middle of the program, one rung might see a button pressed and the next rung see it released. The same input would mean two different things in one scan. The snapshot makes the logic consistent: for the whole scan every rung sees the same world.'
        ],
        adult: true
      },
      {
        h: 'What the scan means for you',
        list: [
          'Order matters: a rung lower down sees what a rung above just wrote in the same scan; a rung above sees it one scan late.',
          'A pulse shorter than the scan can be missed completely. Fast signals need special fast inputs or interrupts.',
          'The scan time is a limit on how quickly the PLC can react. A watchdog timer faults the CPU if a scan takes far too long.',
          'If two coils drive the same output, the last one in scan order wins (the double-coil mistake).'
        ],
        adult: true
      },
      {
        note: {
          kind: 'myth',
          text: 'Myth: "A PLC output changes the instant its input changes." Truth: it can take up to one to two scans, because the input is only read at the start and the output only written at the end.'
        }
      }
    ],
    quiz: [
      q(
        'In which phase do real outputs change?',
        ['Write outputs', 'Read inputs', 'Solve the program'],
        'Outputs change when the image table is written to the terminals.'
      ),
      q(
        'What does the input image table hold?',
        [
          'A frozen copy of the inputs taken at the start of the scan',
          'The program',
          'A copy of the outputs from last week'
        ],
        'Every rung uses the same snapshot.'
      ),
      q(
        'An input changes just after the READ phase. When does the program see it?',
        ['In the next scan', 'Immediately, in the same scan', 'Never'],
        'The program only uses the snapshot; the change appears at the next READ.'
      ),
      q(
        'Rung 5 turns on a bit and rung 2 uses it. When does rung 2 see it?',
        ['In the next scan, because it is above', 'In the same scan', 'Never'],
        'The scan goes top to bottom; a rung above runs before the bit changes.'
      ),
      q(
        'What is the watchdog timer for?',
        ['It faults the CPU if a scan takes far too long', 'It counts parts', 'It switches the lights'],
        'It catches a runaway or stuck program.'
      )
    ],
    resources: [R.plcacademyHome, R.wikiPLC, R.kuphaldt],
    terms: [
      ['Scan', 'One full repeat of read inputs, solve program, write outputs, housekeeping.'],
      ['Scan time', 'How long one scan takes, often 1 to 20 milliseconds.'],
      ['Input image', 'The frozen copy of the inputs used by the program during a scan.'],
      ['Output image', 'The memory the program writes; copied to the real outputs at the end of the scan.'],
      ['Watchdog', 'A timer that catches a scan that takes too long.']
    ]
  },
  /* 4 ------------------------------------------------------------ */
  {
    id: 'io',
    stage: 'found',
    title: 'Inputs, outputs and wiring',
    level: 'Beginner',
    minutes: 25,
    big: {
      kids: 'Wires bring information in from buttons and sensors, and carry power out to lamps and motors. Some sensors need to be matched to the PLC, like plugs and sockets.',
      adult:
        'Digital I/O is usually 24 V DC. Inputs are opto-isolated, so sinking and sourcing types matter: PNP sensors need sinking inputs, NPN sensors need sourcing inputs. Output modules are relay, transistor or triac and must match the load.'
    },
    labs: [
      {
        id: 'wiring',
        intro:
          'Pair sensors with input modules and loads with output modules. Wrong matches are explained, not just marked.'
      }
    ],
    sections: [
      {
        h: 'Digital inputs and the normally closed trick',
        p: [
          'A digital input reads on (voltage present) or off (no voltage). Stop buttons and many safety devices are wired normally closed (NC): the circuit is complete until the button is pressed. If a wire falls off, the input goes to 0 and the machine stops. A normally open stop button would do nothing if its wire broke.'
        ],
        note: {
          kind: 'tip',
          text: 'In the program a normally-closed stop button is examined with XIC, "is the input on?" because the input is on while the button rests. Many learners expect XIO and get confused.'
        }
      },
      {
        h: 'Sinking and sourcing',
        p: [
          'An input module has a tiny opto-coupler LED inside. Current must flow through it for the PLC to read 1. A sinking input lets current flow into its input terminal and out to 0 V, so the sensor must push +24 V in: a PNP sensor or a switch to +24 V. A sourcing input pushes current out of its terminal, so the sensor must pull to 0 V: an NPN sensor or a switch to 0 V.',
          'The two common three-wire sensors, brown +24 V, blue 0 V and black signal, come in PNP and NPN versions. Mixing them up is the classic commissioning mistake: nothing is damaged, the input just never turns on.'
        ],
        adult: true
      },
      {
        h: 'Output types',
        table: {
          head: ['Output', 'Switches', 'Good for', 'Watch out for'],
          rows: [
            ['Relay', 'AC or DC', 'Mixed loads, isolation', 'Slow, contacts wear'],
            ['Transistor', 'DC only', 'Fast switching, long life', 'Flyback diode on coils'],
            ['Triac', 'AC only', 'AC loads, silent', 'Leakage current']
          ]
        },
        p: [
          'Inductive loads (coils, solenoids, small motors) make a voltage spike when switched off. Protect them with a diode (DC) or snubber (AC) so that spikes do not damage the output.'
        ],
        adult: true
      },
      {
        h: 'Good wiring habits',
        list: [
          'Label every wire and terminal and keep the drawings up to date.',
          'Fuse each output group and each sensor supply.',
          'Keep low-level signal cables away from motor cables, or use shielded cable.',
          'Test with the power isolated and follow lock-out/tag-out. A PLC input LED never proves a wire is dead.'
        ],
        note: {
          kind: 'safety',
          text: 'Do not use this page as a wiring instruction. Real installations must follow the local electrical code and manufacturer instructions, and be done by qualified people.'
        }
      }
    ],
    quiz: [
      q(
        'Why are stop buttons usually wired normally closed?',
        ['A broken wire reads as 0 and stops the machine', 'They use less power', 'They are cheaper'],
        'Fail-safe: a fault removes the signal and the machine stops.'
      ),
      q(
        'A PNP sensor (it sources +24 V) pairs with which input module?',
        ['Sinking input', 'Sourcing input', 'Neither, it needs a relay'],
        'The PNP output pushes current into a sinking input.'
      ),
      q(
        'You wire an NPN sensor to a sinking input. What happens?',
        ['The input never turns on', 'The PLC explodes', 'It works better'],
        'Both sides try to pull to 0 V; no current path forms.'
      ),
      q(
        'Which output type cannot switch an AC load?',
        ['Transistor (DC)', 'Relay', 'Triac'],
        'Transistor outputs are DC only.'
      ),
      q(
        'Why fit a diode across a DC coil driven by a transistor output?',
        ['To absorb the voltage spike when it switches off', 'To make it brighter', 'To save energy'],
        'The collapsing magnetic field creates a spike that could destroy the transistor.'
      )
    ],
    resources: [R.kuphaldt, R.autodirect, R.myplc1],
    terms: [
      ['Sinking', 'An input that lets current flow in and out to 0 V.'],
      ['Sourcing', 'An input or output that pushes current out from +24 V.'],
      ['PNP', 'A sensor whose output switches +24 V (sources).'],
      ['NPN', 'A sensor whose output switches to 0 V (sinks).'],
      ['Flyback diode', 'A diode across a coil that absorbs the turn-off voltage spike.'],
      ['Opto-coupler', 'A small LED and light sensor that passes a signal without electrical connection.']
    ]
  },
  /* 5 ------------------------------------------------------------ */
  {
    id: 'ladder',
    stage: 'prog',
    title: 'Ladder logic basics',
    level: 'Beginner',
    minutes: 30,
    big: {
      kids: 'Ladder logic is a picture of a path for pretend electricity. If the path is open from left to right, the lamp or motor on the right turns on.',
      adult:
        'A ladder diagram has two power rails and rungs between them. Contacts are conditions, coils are outputs. Series contacts are AND, parallel branches are OR, and a normally-closed contact is NOT. A rung is true when there is a logical path of true contacts to the coil.'
    },
    labs: [
      {
        id: 'ladder',
        presets: ['and', 'or', 'not', 'xor', 'compare', 'blank'],
        start: 'and',
        intro:
          'Flip the switches and watch the green dashes (power flow). Then edit the text of a rung and press Run program.'
      }
    ],
    sections: [
      {
        h: 'Reading a rung',
        p: [
          'Read left to right. Power starts at the left rail and flows through every contact that is "true" to reach the coil on the right.'
        ],
        table: {
          head: ['Symbol', 'Name', 'Passes power when…'],
          rows: [
            ['| |  (XIC)', 'Examine if closed (normally open contact)', 'the bit is 1'],
            ['|/|  (XIO)', 'Examine if open (normally closed contact)', 'the bit is 0'],
            ['( )  (OTE)', 'Output energize', 'always: it copies the rung state to the bit']
          ]
        }
      },
      {
        h: 'Logic gates in ladder',
        table: {
          head: ['Logic', 'Ladder', 'Example'],
          rows: [
            ['AND', 'Contacts in series', 'Run only if guard closed AND start pressed'],
            ['OR', 'Contacts in parallel', 'Alarm if either level high OR temperature high'],
            ['NOT', 'Normally closed contact', 'Lamp on when switch is NOT on'],
            ['XOR', 'Two parallel paths of AND/NOT', 'Hall light with a switch at each end']
          ]
        },
        note: {
          kind: 'tip',
          text: 'Do not confuse the contact with the real switch. XIC does not care whether the physical device is normally open or normally closed. It only asks "is this bit 1?"'
        }
      },
      {
        h: 'Rules every beginner should learn early',
        list: [
          'One coil per output. Two OTE coils with the same address means the last one overwrites the first.',
          'Rungs run top to bottom, left to right.',
          'Contacts can be used as many times as you like; only coils are limited.',
          'Keep a rung focused on one job, and add a comment.'
        ],
        adult: true
      },
      {
        h: 'Naming things',
        p: [
          'Use meaningful tag names (CONVEYOR_RUN, not B3:0/1) and comments. The person fixing the machine at 3 a.m. may be you.'
        ],
        adult: true
      }
    ],
    quiz: [
      q('Contacts in series behave like…', ['AND', 'OR', 'NOT'], 'All must be closed to pass power.'),
      q(
        'Two paths side by side (a parallel branch) behave like…',
        ['OR', 'AND', 'XOR only'],
        'Either path can pass power.'
      ),
      q(
        'An XIO (normally closed) contact passes power when its bit is…',
        ['0 (off)', '1 (on)', 'Greater than 5'],
        'XIO examines for off.'
      ),
      q(
        'What happens if two OTE coils in different rungs drive the same output?',
        ['The last one scanned wins', 'Both add together', 'The PLC refuses to run it'],
        'It is the double-coil mistake.'
      ),
      q(
        'A physical normally-closed stop button is wired in. Which contact examines it so the rung passes when it rests?',
        ['XIC (examine if closed)', 'XIO', 'OTE'],
        'The input is ON while the button rests, so XIC passes power.'
      )
    ],
    resources: [R.plcacademy, R.ytLadder, R.wikiLadder, R.myplc4],
    terms: [
      ['Rung', 'One line of ladder logic between the two rails.'],
      ['Contact', 'A condition on a rung: XIC or XIO.'],
      ['Coil', 'An output on a rung, such as OTE.'],
      ['XIC', 'Examine if closed: passes power when the bit is 1.'],
      ['XIO', 'Examine if open: passes power when the bit is 0.'],
      ['OTE', 'Output energize: sets a bit to the rung state.']
    ]
  },
  /* 6 ------------------------------------------------------------ */
  {
    id: 'latch',
    stage: 'prog',
    title: 'Memory: seal-in, latch and interlock',
    level: 'Beginner',
    minutes: 25,
    big: {
      kids: 'A button press is short, but a machine needs to keep running. The PLC can remember "I am running" until someone presses STOP.',
      adult:
        'The seal-in (holding) circuit and the OTL/OTU latch pair give a PLC memory. Interlocks stop two actions happening together. One-shots turn a held input into a single-scan pulse.'
    },
    labs: [
      {
        id: 'ladder',
        presets: ['seal', 'latch', 'interlock', 'toggle'],
        start: 'seal',
        intro:
          'Tap START and let go. Why does the motor keep running? Then try the interlock and the one-button toggle.'
      }
    ],
    sections: [
      {
        h: 'The seal-in: the most famous rung',
        p: [
          "START is in parallel with the motor's own contact. When START is pressed the coil turns on, its own contact closes and now holds the rung true even after START is released. STOP and the overload are normally-closed contacts in series; opening either breaks the path and the motor drops out."
        ],
        code: {
          title: 'Start/stop with seal-in',
          text: '[XIC(START) | XIC(MOTOR)] XIC(STOP) XIC(OVL) OTE(MOTOR)'
        }
      },
      {
        h: 'Latch and unlatch',
        p: [
          'OTL (set) switches a bit on and leaves it on. OTU (reset) switches it off. Unlike a seal-in the bit stays on even if the rung goes false, and if the bit is retentive it may stay on through a power cut. That can be dangerous: after a power cut should the machine start by itself? Usually not. Choose seal-ins for motors and latches for states such as alarms and modes.'
        ],
        note: {
          kind: 'safety',
          text: 'Think about what happens when power returns. A machine that restarts by itself can injure someone working on it.'
        }
      },
      {
        h: 'Interlocks',
        p: [
          "An interlock makes one thing impossible while another is on. A forward/reverse starter blocks REVERSE while FORWARD runs by putting the other direction's contact in series (as a normally-closed condition). Real motor starters add a hardwired mechanical or auxiliary-contact interlock as well, because a software error alone must not cause a short circuit."
        ],
        adult: true
      },
      {
        h: 'One-shots',
        p: [
          'A held button is true for many scans. A one-shot (ONS) passes power for exactly one scan when its input goes from false to true. That is how a single button can toggle a lamp, or how you avoid adding 1 to a counter 500 times a second.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'What keeps the motor running after START is released in a seal-in?',
        ['The MOTOR contact in parallel with START', 'The START button spring', 'The STOP button'],
        "The coil's own contact holds the rung true."
      ),
      q(
        'Which instruction switches a bit on and leaves it on?',
        ['OTL (latch)', 'OTE', 'XIC'],
        'OTL sets a bit and it stays set until OTU.'
      ),
      q(
        'What is an interlock for?',
        ['To stop two actions from happening together', 'To make the PLC faster', 'To count items'],
        'For example, forward and reverse at once.'
      ),
      q(
        'A one-shot (ONS) passes power for…',
        ['One scan after the input turns on', 'As long as the input is on', 'Ten minutes'],
        'It detects a rising edge.'
      ),
      q(
        'Why is it risky for a latched bit to survive a power cut?',
        ['The machine might restart unexpectedly', 'The bit gets lonely', 'The program gets deleted'],
        'Unexpected restart is a hazard.'
      )
    ],
    resources: [R.plcacademy, R.myplc4, R.ytLadder],
    terms: [
      ['Seal-in', 'A contact of the output in parallel with START so the output holds itself on.'],
      ['OTL / OTU', 'Latch (set) and unlatch (reset) instructions.'],
      ['Interlock', 'A condition that blocks one action while another is active.'],
      ['ONS', 'One-shot: true for a single scan on a rising edge.']
    ]
  },
  /* 7 ------------------------------------------------------------ */
  {
    id: 'timers',
    stage: 'prog',
    title: 'Timers',
    level: 'Intermediate',
    minutes: 25,
    big: {
      kids: "A timer is the PLC's stopwatch. It can wait 5 seconds before doing something, or keep a fan going for a while after the machine stops.",
      adult:
        'Timers measure time while a rung is true. The on-delay (TON) delays turning on, the off-delay (TOF) delays turning off, and the retentive timer (RTO) accumulates time across interruptions. Each has a preset, an accumulated value and done/timing status bits.'
    },
    labs: [
      {
        id: 'ladder',
        presets: ['ton', 'tof', 'rto', 'flasher'],
        start: 'ton',
        intro: 'Turn the input on and off and watch the accumulated time on the timing diagram.'
      }
    ],
    sections: [
      {
        h: 'The three timers',
        table: {
          head: ['Timer', 'Counts when…', 'DN bit turns on…', 'Typical use'],
          rows: [
            [
              'TON on-delay',
              'rung is true',
              'after the preset is reached',
              'Wait 3 s after start before the conveyor runs'
            ],
            [
              'TOF off-delay',
              'rung goes false',
              'is on while true, then stays on for the preset after it goes false',
              'Fan run-on after the motor stops'
            ],
            [
              'RTO retentive',
              'rung is true, keeps its value when false',
              'when the total reaches the preset',
              'Hours meter, service interval'
            ]
          ]
        }
      },
      {
        h: 'Timer parts',
        list: [
          'PRE (preset): the time you want, such as 3 s.',
          'ACC (accumulated): how much time has passed.',
          'EN: the timer rung is enabled.',
          'TT: timer timing (still counting).',
          'DN: done (preset reached).'
        ],
        note: {
          kind: 'tip',
          text: 'A timer that "does nothing" is usually not slow. Its rung is false. Look at ACC: if it stays at zero, find the false contact.'
        }
      },
      {
        h: 'A flasher from two timers',
        p: [
          'Two timers can feed each other to make a square wave: T1 times the on half, T2 the off half, and each restarts the other. Try it in the lab and compare with the timing diagram.'
        ],
        code: {
          title: 'Flasher',
          text: 'XIC(ENABLE) XIO(T2.DN) TON(T1,500ms)\nXIC(T1.DN) TON(T2,500ms)\nXIC(ENABLE) XIC(T1.DN) OTE(LAMP)'
        },
        adult: true
      },
      {
        h: 'Cautions',
        list: [
          'Scan time limits resolution: a 100 ms scan cannot time 10 ms accurately.',
          'Use timers for convenience, not for safety. A safety delay (for example a guard-lock release) needs certified safety hardware.',
          'Do not let one rung reset a timer you are also using elsewhere; use a different timer for each job.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'A TON timer starts counting when…',
        ['Its rung becomes true', 'Its rung becomes false', 'The PLC powers up'],
        'On-delay counts while the rung is true.'
      ),
      q(
        'What happens to a TON accumulated value if its rung goes false before the preset?',
        ['It resets to zero', 'It keeps counting', 'It doubles'],
        'TON resets when the rung drops.'
      ),
      q(
        'Which timer is best for a cooling fan that keeps running after the motor stops?',
        ['TOF (off-delay)', 'TON (on-delay)', 'CTU'],
        'The off-delay timer stretches the output after the input drops.'
      ),
      q(
        'Which timer remembers its time when the rung goes false?',
        ['RTO (retentive)', 'TON', 'TOF'],
        'RTO needs an explicit reset.'
      ),
      q(
        "A timer's ACC stays at 0 even though you expect it to run. The most likely cause?",
        ['Its rung is false', 'The preset is too big', 'The timer is broken'],
        'ACC counts only while the rung is true.'
      )
    ],
    resources: [R.plcacademy, R.myplc4, R.solis],
    terms: [
      ['TON', 'On-delay timer.'],
      ['TOF', 'Off-delay timer.'],
      ['RTO', 'Retentive timer.'],
      ['Preset (PRE)', 'The time the timer counts to.'],
      ['Accumulated (ACC)', 'The time counted so far.'],
      ['DN', 'Done bit: the timer reached its preset.']
    ]
  },
  /* 8 ------------------------------------------------------------ */
  {
    id: 'counters',
    stage: 'prog',
    title: 'Counters',
    level: 'Intermediate',
    minutes: 20,
    big: {
      kids: 'A counter adds one every time something happens, like a box passing a sensor. When it reaches the number you chose, it tells the PLC to do a job.',
      adult:
        'Counters (CTU, CTD, CTUD) count rising edges of their input. They have a preset, an accumulated value and a done bit, and are cleared with a reset instruction. Because they count edges, a held input counts only once.'
    },
    labs: [
      {
        id: 'ladder',
        presets: ['ctu'],
        start: 'ctu',
        intro: 'Tap the sensor five times, then reset. Hold the sensor down: it counts only once.'
      },
      {
        id: 'conveyor',
        intro: 'Now see a counter at work: it counts the boxes and tells the PLC when a carton is full.'
      }
    ],
    sections: [
      {
        h: 'Count up, count down',
        list: [
          'CTU counts up on each false-to-true transition. DN turns on when ACC reaches PRE.',
          "CTD counts down from a preset; used to track stock leaving. Its done bit is set when the count reaches zero (check your PLC's documentation).",
          'CTUD counts both ways: parts in minus parts out.',
          'RES (reset) sets ACC back to zero.'
        ],
        note: {
          kind: 'tip',
          text: 'Counters count edges, not time. If a dirty sensor stays on, the counter sees only one edge and stops counting.'
        }
      },
      {
        h: 'The batch pattern',
        p: [
          'The conveyor lab uses the most common counter pattern: count items, when the count reaches the batch size do a job (swap the carton), then reset the counter.'
        ],
        code: {
          title: 'Count 3 boxes, then reset',
          text: 'XIC(EYE) ONS(S1) CTU(C1,3)\nXIC(C1.DN) TON(T1,2s)\nXIC(C1.DN) OTE(SWAP)\nXIC(T1.DN) RES(C1)'
        }
      },
      {
        h: 'Common mistakes',
        list: [
          'Forgetting the reset, so the counter stays done forever.',
          'Counting a signal that bounces (a mechanical switch can flicker): filter it or use a short timer.',
          'A 16-bit counter wraps around after 32,767. For long counts use a 32-bit counter.',
          'Counting the same box twice because the sensor sees it on two lines.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'A CTU adds one when its input…',
        ['Goes from off to on', 'Is on', 'Is off'],
        'Counters count rising edges.'
      ),
      q(
        'A sensor is held on for 10 seconds. How many counts is that?',
        ['One', 'Ten', 'None'],
        'One rising edge makes one count.'
      ),
      q(
        'What does the RES instruction do to a counter?',
        ['Sets its accumulated value to zero', 'Doubles the preset', 'Turns the PLC off'],
        'RES clears the count.'
      ),
      q(
        "A counter's DN bit turns on when…",
        ['ACC reaches the preset', 'The PLC starts', 'The input is off'],
        'DN means done.'
      ),
      q(
        'Why might a counter count too many?',
        ['A bouncing switch makes extra edges', 'The scan is too short', 'The preset is too high'],
        'Bounce creates false edges.'
      )
    ],
    resources: [R.plcacademy, R.myplc4, R.community],
    terms: [
      ['CTU', 'Count-up counter.'],
      ['CTD', 'Count-down counter.'],
      ['Rising edge', 'The moment a signal goes from 0 to 1.'],
      ['RES', 'Reset instruction.'],
      ['Batch', 'A set number of items counted together.']
    ]
  },
  /* 9 ------------------------------------------------------------ */
  {
    id: 'data',
    stage: 'prog',
    title: 'Data, tags and math',
    level: 'Intermediate',
    minutes: 25,
    big: {
      kids: 'Computers store numbers in bits, tiny switches that are on or off. A PLC uses them for counts, times and temperatures, and the number has a limit.',
      adult:
        'PLC memory holds BOOL, INT, DINT, REAL, TIME and STRING data in named tags. Math and compare instructions work on them. Integer ranges are limited: a 16-bit INT wraps from 32767 to −32768, so scaling must be done carefully.'
    },
    labs: [
      {
        id: 'data',
        intro:
          'Break a 16-bit number on purpose, scale a 4–20 mA signal the careless way and the right way, and convert between binary, hex and BCD.'
      }
    ],
    sections: [
      {
        h: 'Data types',
        table: {
          head: ['Type', 'Size', 'Holds', 'Example'],
          rows: [
            ['BOOL', '1 bit', 'true or false', 'START button'],
            ['INT', '16 bits', '−32,768 to 32,767', 'Raw analog count'],
            ['DINT', '32 bits', '±2.1 billion', 'Total parts made'],
            ['REAL', '32-bit float', 'Decimal numbers', 'Temperature 21.5 °C'],
            ['TIME', '32 bits', 'Durations', 'T#3s']
          ]
        }
      },
      {
        h: 'Tags and addresses',
        p: [
          'Older PLCs used fixed addresses such as I:0/1 or %Q0.3. Modern PLCs use symbolic tags (START_PB, TANK_LEVEL) that you name, and map them to the physical I/O. Descriptive tag names make programs readable; user-defined types group related data (a motor with its run, fault and speed).'
        ],
        adult: true
      },
      {
        h: 'Compare and math',
        list: [
          'Compare: EQU, NEQ, GRT, GEQ, LES, LEQ act as contacts that pass power when the comparison is true.',
          'Math: ADD, SUB, MUL, DIV store a result in a destination tag.',
          'MOV copies a value; many programs MOV a recipe or setpoint into place.',
          'Divide by zero is a fault, so check the divisor first.'
        ],
        note: {
          kind: 'tip',
          text: 'Always put the multiplication before the division when using integers, but in a data type big enough to hold the intermediate result. The lab shows what goes wrong otherwise.'
        }
      },
      {
        h: 'Number systems',
        p: [
          "Binary has two digits (1 and 0), the PLC's own language. Hexadecimal (base 16) packs four bits in one digit and is a handy shorthand. BCD (binary-coded decimal) stores each decimal digit in four bits and appears on thumbwheel switches and displays."
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'What is the largest positive value of a 16-bit signed INT?',
        ['32,767', '65,535', '16'],
        'Signed 16-bit: −32768 to 32767.'
      ),
      q(
        'What happens when a 16-bit INT holding 32,767 has 1 added?',
        ['It wraps around to −32,768', 'It becomes 32,768', 'The PLC adds a bit'],
        'Integer overflow wraps around.'
      ),
      q(
        'Which data type is used for decimal values such as 21.5 °C?',
        ['REAL', 'BOOL', 'INT'],
        'REAL is floating point.'
      ),
      q(
        'Why use descriptive tag names?',
        ['So people can read and fix the program', 'The PLC runs faster', 'They use less memory'],
        'Readability matters for maintenance.'
      ),
      q(
        'Which scaling order risks a 16-bit overflow?',
        ['Multiply by 100 first in 16-bit integers', 'Using REAL math', 'Using 32-bit DINT'],
        'The intermediate result gets too big.'
      )
    ],
    resources: [R.kuphaldt, R.plcopen, R.solis],
    terms: [
      ['Tag', 'A named piece of PLC memory.'],
      ['BOOL', 'A one-bit true/false value.'],
      ['INT / DINT', '16-bit and 32-bit whole numbers.'],
      ['REAL', 'A decimal (floating-point) number.'],
      ['Overflow', 'A result too large for its data type, so it wraps around.'],
      ['BCD', 'Binary-coded decimal: four bits per decimal digit.']
    ]
  },
  /* 10 ----------------------------------------------------------- */
  {
    id: 'analog',
    stage: 'real',
    title: 'Analog signals and control',
    level: 'Intermediate',
    minutes: 30,
    big: {
      kids: 'Some things are not just on or off: how full is the tank? The PLC listens to a signal that goes up and down, and can keep the water at the right level by itself.',
      adult:
        'Analog inputs convert 4–20 mA (or 0–10 V) signals to counts that the program scales to engineering units. Control can be simple on/off with hysteresis or a PID loop that adjusts an analog output to hold a setpoint.'
    },
    labs: [
      {
        id: 'tank',
        intro:
          'Control the tank two ways. Break the transmitter wire and see why 4 mA, not 0 mA, means empty.'
      }
    ],
    sections: [
      {
        h: '4–20 mA: the industry favorite',
        p: [
          'A transmitter varies the current in a loop: 4 mA for the bottom of the range and 20 mA for the top. Current is not weakened by long cables, and noise matters less than with voltage. The "live zero" of 4 mA means a broken wire (0 mA) is clearly different from "empty" (4 mA), so the PLC can raise a fault.'
        ],
        table: {
          head: ['Signal', 'Meaning', 'Raw counts (example 0–20 mA = 0–32,000)'],
          rows: [
            ['0 mA', 'Broken wire', '0'],
            ['4 mA', '0 % of range', '6,400'],
            ['12 mA', '50 %', '19,200'],
            ['20 mA', '100 % of range', '32,000']
          ]
        }
      },
      {
        h: 'Scaling',
        p: [
          'The module reports counts. The program converts them to units: % = (raw − 6400) × 100 ÷ (32000 − 6400). Use REAL math, or beware overflow. Filter noisy signals with an averaging or first-order filter, but remember that filtering delays the response.'
        ],
        adult: true
      },
      {
        h: 'ON/OFF control and hysteresis',
        p: [
          'The simplest controller switches the pump on below a low limit and off above a high limit. The gap between the limits is the hysteresis (deadband). A wide gap means few starts but big swings; a narrow gap holds the level tightly but starts the pump often and wears it.'
        ]
      },
      {
        h: 'PID: smooth control',
        list: [
          'P (proportional): output grows with the error (setpoint minus measurement). Alone it leaves an offset.',
          'I (integral): adds up the error over time, which removes the offset but can overshoot.',
          'D (derivative): reacts to how fast the error changes; damps oscillation but amplifies noise.',
          'Tuning means choosing the gains so the loop settles quickly without oscillating.'
        ],
        note: {
          kind: 'safety',
          text: 'An analog value must never be the only protection against overflow, overpressure or overheating. Keep independent high-level or high-pressure switches and relief devices.'
        },
        adult: true
      }
    ],
    quiz: [
      q(
        'At what current does a 4–20 mA transmitter read 0 % of its range?',
        ['4 mA', '0 mA', '20 mA'],
        '4 mA is the bottom of the range.'
      ),
      q(
        'What does a reading of 0 mA usually mean?',
        ['A broken wire or failed transmitter', 'Empty tank', 'Full tank'],
        'The live zero lets the PLC see a fault.'
      ),
      q(
        'What is hysteresis in ON/OFF control?',
        ['The gap between the switch-on and switch-off points', 'The pump speed', 'A kind of sensor'],
        'It prevents rapid cycling.'
      ),
      q(
        'Which PID term removes a steady offset?',
        ['Integral', 'Proportional', 'Derivative'],
        'Integral action accumulates the error until it is zero.'
      ),
      q(
        'Why keep a separate high-level float switch even with an analog level sensor?',
        [
          'A scaling or sensor fault must not cause an overflow',
          'Float switches are faster',
          'The PLC requires one'
        ],
        'Independent protection survives analog faults.'
      )
    ],
    resources: [R.kuphaldt, R.wikiLoop, R.wikiPID, R.kuphaldtArchive],
    terms: [
      ['4–20 mA', 'A standard analog signal: 4 mA is 0 % and 20 mA is 100 %.'],
      ['Scaling', 'Converting raw counts to engineering units.'],
      ['Hysteresis', 'The gap between switch-on and switch-off points.'],
      ['PID', 'Proportional-integral-derivative control.'],
      ['Setpoint', 'The value the controller tries to hold.'],
      ['Live zero', 'Starting a range at 4 mA so a broken wire (0 mA) is detectable.']
    ]
  },
  /* 11 ----------------------------------------------------------- */
  {
    id: 'languages',
    stage: 'real',
    title: 'The five PLC languages (IEC 61131-3)',
    level: 'Intermediate',
    minutes: 25,
    big: {
      kids: 'There are different ways to write the same instructions for a PLC: pictures, boxes, or words. They all mean the same thing.',
      adult:
        'IEC 61131-3 defines five languages: Ladder Diagram (LD), Function Block Diagram (FBD), Structured Text (ST), Sequential Function Chart (SFC) and Instruction List (IL, deprecated). Each fits different problems, and many projects mix them.'
    },
    labs: [
      {
        id: 'languages',
        intro:
          'Pick an example and flip the inputs. See the same logic as a ladder, a function block diagram, Structured Text and a boolean equation.'
      }
    ],
    sections: [
      {
        h: 'Which language, when?',
        table: {
          head: ['Language', 'Style', 'Best for'],
          rows: [
            ['Ladder (LD)', 'Graphical, relay-like', 'Discrete logic, interlocks, easy to read on site'],
            ['Function Block (FBD)', 'Graphical, signal flow', 'Process control, analog, reusable blocks'],
            ['Structured Text (ST)', 'Text, like Pascal', 'Math, loops, data handling, complex algorithms'],
            ['Sequential Function Chart (SFC)', 'Steps and transitions', 'Sequences and batch processes'],
            ['Instruction List (IL)', 'Assembler-like text', 'Deprecated in the standard']
          ]
        }
      },
      {
        h: 'Structured Text in a minute',
        code: {
          title: 'The same seal-in in ST',
          text: 'MOTOR := (START OR MOTOR) AND STOP AND OVL;\n\nIF LEVEL < 30.0 THEN PUMP := TRUE; END_IF;\nIF LEVEL > 70.0 THEN PUMP := FALSE; END_IF;\n\nFOR i := 0 TO 9 DO\n  total := total + readings[i];\nEND_FOR;'
        },
        p: [
          'ST handles loops and arrays far more compactly than ladder. Use ladder for the logic that technicians must read on site, and ST for the calculations.'
        ],
        adult: true
      },
      {
        h: 'Function blocks and good structure',
        list: [
          'A function block packages logic plus its own memory, such as a motor starter with its tags. Use one block many times.',
          'Name things clearly and comment the purpose, not the obvious.',
          'Keep a version history. A change to a running machine should be reviewed, tested and recorded.',
          'Test offline in a simulator first, then on the real machine with the safe state in mind.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'Which language looks like relay wiring diagrams?',
        ['Ladder Diagram', 'Structured Text', 'Instruction List'],
        'LD copies relay logic.'
      ),
      q(
        'Which language is best for loops and heavy math?',
        ['Structured Text', 'Ladder Diagram', 'SFC'],
        'ST is a text language with loops.'
      ),
      q(
        'Which language organizes a machine into steps and transitions?',
        ['Sequential Function Chart', 'Function Block Diagram', 'Ladder'],
        'SFC models sequences.'
      ),
      q(
        'What is a function block for?',
        ['Packaging logic and its data so it can be reused', 'Blocking functions', 'Making coils smaller'],
        'Reuse and structure.'
      ),
      q(
        'Which of the five languages is deprecated in the standard?',
        ['Instruction List', 'Ladder Diagram', 'Structured Text'],
        'IL is deprecated in the newer editions.'
      )
    ],
    resources: [R.plcopen, R.fbd, R.codesys, R.openplc],
    terms: [
      ['IEC 61131-3', 'The international standard for PLC programming languages.'],
      ['LD', 'Ladder Diagram.'],
      ['FBD', 'Function Block Diagram.'],
      ['ST', 'Structured Text.'],
      ['SFC', 'Sequential Function Chart.'],
      ['Function block', 'A reusable unit of logic with its own memory.']
    ]
  },
  /* 12 ----------------------------------------------------------- */
  {
    id: 'sequence',
    stage: 'real',
    title: 'Sequences and state machines',
    level: 'Intermediate',
    minutes: 25,
    big: {
      kids: 'Some jobs happen in order: first this, then that. The PLC keeps track of which step it is on and moves to the next one when the time is up, like traffic lights.',
      adult:
        'A sequence is a series of steps; exactly one step is active, each performs actions, and a transition condition moves to the next. In ladder this is done with step bits, timers and set/reset coils. SFC expresses the same idea graphically.'
    },
    labs: [
      {
        id: 'traffic',
        intro:
          'This traffic-light controller is a four-step sequencer. Find the rungs that hand control from one step to the next.'
      }
    ],
    sections: [
      {
        h: 'Steps, actions and transitions',
        list: [
          'A step is a state the machine can be in ("North–south green").',
          'Actions are what the step does (turn the green lamp on).',
          'A transition is the condition to move on (the 6 s timer is done, or a sensor sees a car).',
          'Only one step is active at a time. That makes the machine easy to reason about.'
        ],
        note: {
          kind: 'tip',
          text: 'Draw the steps and transitions on paper first. Writing ladder without a plan is how tangled programs are born.'
        }
      },
      {
        h: 'Making steps in ladder',
        p: [
          "Give each step a bit (S1, S2, …). A step turns on when the previous step's transition is true, and turns itself off. The order of the two rungs matters: set the NEXT step first, then clear the current one. If you clear the current step first, the set-next rung is no longer true and the sequence stalls."
        ],
        code: {
          title: 'One handover',
          text: 'XIC(T1.DN) OTL(S2)   // set the next step first\nXIC(T1.DN) OTU(S1)   // then clear this one'
        },
        adult: true
      },
      {
        h: 'Safe starts and fault handling',
        list: [
          'Define a safe start step (all outputs off) and force the sequence back to it on a stop or fault.',
          'Check feedback: if a step expects a cylinder to extend, watch for its limit switch, and time out with an alarm if it never arrives.',
          'Never let two steps be active at once; add a check that raises an alarm if more than one step bit is on.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'In a step sequence, how many steps are normally active at once?',
        ['One', 'All of them', 'None'],
        'One active step keeps the logic clear.'
      ),
      q(
        'What moves a sequence from one step to the next?',
        ['A transition condition (such as a timer finishing)', 'A random number', 'The weather'],
        'Transitions are the conditions to move on.'
      ),
      q(
        'Why set the next step before clearing the current step?',
        [
          'Because rungs run in order and the clear would otherwise stop the set',
          'It looks neater',
          'The PLC likes it'
        ],
        'Clearing first makes the set rung false.'
      ),
      q(
        'What should a sequence do when STOP is pressed?',
        ['Return to a safe start step with outputs off', 'Skip to the last step', 'Ignore it'],
        'A safe state is the rule.'
      ),
      q(
        'What does SFC stand for?',
        ['Sequential Function Chart', 'Safe Function Control', 'Simple Fault Count'],
        'It is the step-and-transition language.'
      )
    ],
    resources: [R.plcopen, R.plcacademyHome, R.kuphaldt],
    terms: [
      ['Step', 'A state a sequence can be in.'],
      ['Transition', 'The condition to move to the next step.'],
      ['State machine', 'A system that is always in one of a set of states.'],
      ['Sequencer', 'Logic that runs steps in order.']
    ]
  },
  /* 13 ----------------------------------------------------------- */
  {
    id: 'motors',
    stage: 'real',
    title: 'Controlling motors',
    level: 'Intermediate',
    minutes: 30,
    big: {
      kids: 'A PLC does not switch a big motor itself. It tells a heavy-duty switch called a contactor, and the contactor does the heavy work. A spinning magnetic field pulls the motor around.',
      adult:
        "A PLC output energizes a contactor coil, and the contactor switches the motor's three-phase supply. Starting methods trade starting current against torque: direct on line, star-delta, soft starter or variable-frequency drive. The three-phase supply creates a rotating magnetic field that drags the rotor."
    },
    labs: [
      {
        id: 'starter',
        intro:
          'Start the motor direct on line, then star-delta. Switch off the interlock to see why it matters. Drag the 3D view to look inside the motor.'
      }
    ],
    sections: [
      {
        h: 'Contactors, overloads and the control circuit',
        p: [
          'A contactor is a relay for big currents. Its coil takes a small control signal; its power contacts carry the motor current. An overload relay protects the motor from sustained over-current, and its contact is wired into the control circuit so that a trip drops the contactor. The PLC output only drives the coil, never the motor directly.'
        ],
        list: [
          'Main circuit: three-phase supply → breaker → contactor → overload → motor.',
          'Control circuit: START/STOP, PLC output, overload contact, then the contactor coil.'
        ]
      },
      {
        h: 'The rotating magnetic field',
        p: [
          'Three-phase currents peak one third of a cycle apart. Three coil pairs placed 120° apart therefore create a magnetic field that rotates. The rotor conductors cut that field, currents are induced in the rotor and the rotor follows the field a little slower (slip). Swap any two supply wires and the field, and the motor, runs the other way.'
        ]
      },
      {
        h: 'Starting methods',
        table: {
          head: ['Method', 'Starting current', 'Starting torque', 'Notes'],
          rows: [
            ['Direct on line (DOL)', 'About 6–8× rated', 'Full', 'Simple, used for small motors'],
            [
              'Star-delta',
              'About 1/3 of DOL',
              'About 1/3 of DOL',
              'Needs 6 motor leads; open transition; light loads'
            ],
            ['Soft starter', 'Adjustable', 'Adjustable', 'Voltage ramp; smooth start/stop'],
            ['VFD (drive)', 'Up to ~rated', 'High, even at low speed', 'Controls speed; PLC sends a setpoint']
          ]
        },
        note: {
          kind: 'tip',
          text: 'Star-delta start: connect the windings in star (each sees 58 % of the line voltage) to start gently, then switch to delta for running. The program needs a timer and interlocked contactors.'
        },
        adult: true
      },
      {
        h: 'Interlocks matter',
        p: [
          'If the star and delta contactors are ever closed together, the supply is shorted through them. The PLC program therefore blocks one while the other is on and waits for a small dead time. Use auxiliary-contact feedback so the PLC knows the contactor has really opened, and add a mechanical interlock in the hardware. Software alone is not enough for something that can cause a short circuit.'
        ],
        note: {
          kind: 'safety',
          text: 'Motor circuits carry lethal voltages and currents. Isolate and lock out before touching anything. This lab is a simulation, not a wiring guide.'
        },
        adult: true
      }
    ],
    quiz: [
      q(
        'What does a PLC output normally drive for a big motor?',
        ['A contactor coil', 'The motor windings directly', 'The motor shaft'],
        'The contactor switches the heavy current.'
      ),
      q(
        'What is the purpose of an overload relay?',
        ['Protect the motor from sustained over-current', 'Make the motor faster', 'Count revolutions'],
        'It trips the contactor on over-current.'
      ),
      q(
        'Why is star-delta starting used?',
        ['It reduces the starting current', 'It increases the speed', 'It saves wire'],
        'About a third of the DOL starting current.'
      ),
      q(
        'What happens if the star and delta contactors close together?',
        ['A short circuit between the phases', 'The motor runs faster', 'Nothing'],
        'The supply is shorted.'
      ),
      q(
        'How do you reverse a three-phase motor?',
        ['Swap any two phases', 'Turn it upside down', 'Add a battery'],
        'Swapping two phases reverses the field.'
      )
    ],
    resources: [R.wikiInduction, R.wikiContactor, R.kuphaldt, R.autodirect],
    terms: [
      ['Contactor', 'A relay for switching heavy loads such as motors.'],
      ['Overload relay', 'A device that trips on sustained over-current.'],
      ['DOL', 'Direct on line: connect the motor straight to the supply.'],
      ['Star-delta', 'A reduced-voltage start using two winding connections.'],
      ['Slip', 'How much slower the rotor turns than the rotating field.'],
      ['VFD', 'Variable-frequency drive: controls motor speed.']
    ]
  },
  /* 13b ---------------------------------------------------------- */
  {
    id: 'well',
    stage: 'real',
    title: 'Three-phase water well pumps',
    level: 'Intermediate',
    minutes: 40,
    big: {
      kids: 'Deep under the ground a long thin pump sits in the water. A motor spins it and pushes water up a pipe into a tank. A switch watches the pressure and turns the pump on and off by itself.',
      adult:
        'A three-phase submersible system is a motor and multistage pump in the well, a drop pipe and cable, a pressure tank and pressure switch (or transducer), and a control panel: disconnect, short-circuit protection, contactor, Class 10 quick-trip overload, control transformer, Hand-Off-Auto, phase monitor and dry-run protection.'
    },
    labs: [
      {
        id: 'well',
        intro:
          'The whole system in 3D with a live HMI. Watch the pressure switch cycle the pump, then break things: a waterlogged tank, a low-yield well, swapped motor leads, a lost phase.'
      },
      {
        id: 'ladder',
        presets: ['wellpump'],
        start: 'wellpump',
        intro:
          'The same pump control done by a PLC with a pressure transducer: hysteresis, a minimum rest time to limit starts, and permissives from the phase monitor, the dry-run relay and the overload.'
      }
    ],
    sections: [
      {
        h: 'The parts of a well system',
        list: [
          'Submersible motor and pump at the bottom of the drop pipe, under water. The motor is long and thin to fit the well casing and is cooled by the water flowing past it.',
          'Drop pipe and drop cable (three conductors and a ground for three-phase), with a check valve at the pump.',
          'Pitless adapter: where the pipe leaves the casing underground, below the frost line.',
          'Pressure tank: a captive-air tank that stores a little water under pressure so the pump does not start every time a tap opens.',
          'Pressure switch (for example 40/60 psi): closes at the cut-in pressure, opens at the cut-out pressure. In a three-phase panel it switches the contactor coil, not the motor.',
          'Control panel: everything that switches and protects the motor.'
        ]
      },
      {
        h: 'Inside the pump control panel',
        p: [
          'A pump panel has four jobs. First, a disconnect isolates the pump: it is lockable in OFF and interlocked with the door, so the door cannot be opened while the power is on. Second, short-circuit protection (fuses or a breaker) is the weak link that opens on a short. Third, a contactor switches the motor on and off when the control device asks. Fourth, overload relays in every leg protect the motor from overheating.'
        ],
        table: {
          head: ['Part', 'Job', 'Well-pump detail'],
          rows: [
            [
              'Main breaker / fused disconnect',
              'Isolation and short-circuit protection',
              'Lockable OFF, door-interlocked'
            ],
            ['Contactor', 'Switches the three motor leads', 'Coil fed from the 120 V control circuit'],
            [
              'Overload relay',
              'Protects the motor from overheating, and from single-phasing',
              'Must be Class 10 quick-trip, set to nameplate amps'
            ],
            [
              'Control transformer',
              '480 V down to 120 V for the control circuit',
              'Primary and secondary fused; X2 bonded to ground'
            ],
            [
              'Hand-Off-Auto selector',
              'Manual run, off, or automatic',
              'Hand bypasses the pressure switch, never the protection'
            ],
            [
              'Phase monitor relay',
              'Stops starts on a lost phase, low voltage, unbalance or reversal',
              'Its contact is in series with the coil'
            ],
            [
              'Dry-run (underload) relay',
              'Stops the pump when the current drops, meaning no water',
              'Senses current with a current transformer'
            ],
            [
              'Surge arrestor',
              'Clamps lightning and switching surges',
              'Grounded, close to the motor circuit'
            ],
            [
              'Pilot lights, hour meter',
              'Tell the operator what is happening',
              'RUN fed from a contactor auxiliary contact'
            ]
          ]
        }
      },
      {
        h: 'Why submersible motors need Class 10 overloads',
        p: [
          'A submersible motor has no fan: the water flowing past cools it. With no flow it heats up very quickly. Franklin Electric, the largest submersible motor maker, requires properly sized, ambient-compensated Class 10 quick-trip overloads: they trip within 10 seconds at 500 % of the set current. A standard Class 20 overload is too slow. The overload must be in every leg so that a lost phase is caught, because a three-phase motor on two phases draws locked-rotor current and burns.'
        ],
        note: {
          kind: 'tip',
          text: 'Set the overload to the nameplate full-load amps from the motor\'s data, not "a bit higher to stop nuisance trips". If it trips, find out why.'
        }
      },
      {
        h: 'Commissioning checks the manufacturers ask for',
        list: [
          "Insulation (megger) test before and after installing. Franklin's guide: a new motor alone reads 200 MΩ or more; a new motor in the well with its drop cable 2 MΩ or more; 0.5 to 2 MΩ is a motor in good condition in the well; under 0.5 MΩ means insulation damage.",
          'Voltage within ±10 % of the motor rating, measured with the pump running.',
          'Rotation: run it both ways (swap any two leads) and keep the direction that pumps the most water. A centrifugal pump turning backwards still pumps a little, so you cannot tell by listening.',
          'Current unbalance: measure all three leads. Add them, divide by 3 for the average, find the lead furthest from the average, divide that difference by the average. Roll all three leads one position (keeping the rotation) and measure again; keep the hook-up with the lowest unbalance. Franklin asks for no more than 5 % at maximum load.',
          'Cooling flow past the motor: at least 0.25 ft/s for 4-inch motors and 0.5 ft/s for 6- and 8-inch motors, or fit a flow-inducer sleeve (shroud).'
        ],
        code: {
          title: 'Current unbalance, worked example',
          text: 'Leads read 9.4 A, 9.9 A, 9.5 A\nAverage = (9.4 + 9.9 + 9.5) / 3 = 9.6 A\nFurthest from average: 9.9 A, difference 0.3 A\nUnbalance = 0.3 / 9.6 = 3.1 %   (under 5 %: acceptable)'
        },
        adult: true
      },
      {
        h: 'Short cycling and starts per day',
        p: [
          'Every start heats the motor with five or six times its running current. If the tank loses its air charge (waterlogged) or a check valve leaks back, the pressure swings fast and the pump starts and stops again and again. Manufacturers limit starts: Franklin lists, for example, 300 starts per 24 hours for small three-phase motors and 100 for larger ones. A PLC can enforce a minimum off time, and an HMI can count starts per hour.'
        ],
        adult: true
      },
      {
        h: 'Constant pressure with a VFD',
        p: [
          "Many modern systems replace the pressure switch with a pressure transducer (4–20 mA) and a variable-frequency drive running a PID loop: the pump speeds up and slows down to hold, say, 55 psi. That means smaller tanks, steady showers and soft starts. Franklin's guide asks that a submersible motor on a drive reaches 30 Hz within one second and never runs below 30 Hz, because the thrust bearing needs speed to lubricate and the motor needs cooling flow."
        ],
        adult: true
      },
      {
        note: {
          kind: 'safety',
          text: 'Well panels are 240–480 V three-phase and well cables run a long way. Switch off, lock out, and prove the circuit dead with a tested meter before touching anything. A tripped pump may restart on its own when the pressure drops.'
        }
      }
    ],
    quiz: [
      q(
        'What does the pressure switch in a three-phase pump panel usually switch?',
        ['The contactor coil (control circuit)', 'The three motor leads directly', 'The tank air valve'],
        'It is a pilot device: the contactor does the heavy switching.'
      ),
      q(
        'Why must a submersible motor have a Class 10 quick-trip overload?',
        [
          'It is cooled by water flow and overheats fast without it',
          'Class 10 is cheaper',
          'So it never trips'
        ],
        'Franklin requires tripping within 10 s at 500 % of the setting.'
      ),
      q(
        'How do you reverse a three-phase pump motor that is running backwards?',
        ['Swap any two of the three motor leads', 'Swap all three leads', 'Reverse the pressure switch'],
        'Swapping any two leads reverses the rotating field.'
      ),
      q(
        'Leads read 9 A, 10 A and 11 A. What is the current unbalance?',
        ['10 %', '2 %', '33 %'],
        'Average 10 A; the furthest lead is 1 A away; 1 / 10 = 10 %, which is too high.'
      ),
      q(
        'A waterlogged pressure tank causes what?',
        ['Short cycling: the pump starts and stops very often', 'No pressure at all', 'A blown control fuse'],
        'With no air cushion the pressure swings between cut-in and cut-out in seconds.'
      )
    ],
    resources: [R.franklinAIM, R.driller, R.schematron, R.wikiSub, R.accSim],
    terms: [
      ['Submersible pump', 'A long pump and motor that run under water at the bottom of a well.'],
      ['Drop pipe', 'The pipe that carries water up from the pump.'],
      ['Pitless adapter', 'The fitting where the pipe leaves the well casing below the frost line.'],
      ['Cut-in / cut-out', 'The pressures where the pressure switch starts and stops the pump.'],
      [
        'Class 10 overload',
        'An overload that trips within 10 s at a heavy overload; required for submersible motors.'
      ],
      ['Phase monitor', 'A relay that blocks the motor on a lost phase, low voltage, unbalance or reversal.'],
      ['Short cycling', 'Starting and stopping too often, which overheats the motor.']
    ]
  },

  /* 14 ----------------------------------------------------------- */
  {
    id: 'networks',
    stage: 'pro',
    title: 'Networks, HMI and SCADA',
    level: 'Advanced',
    minutes: 30,
    big: {
      kids: 'Machines talk to each other over cables, like messages between friends. A touch screen shows the operator what the machine is doing.',
      adult:
        'Modern PLCs exchange data over industrial networks: Modbus, EtherNet/IP, PROFINET, OPC UA and MQTT. An HMI is the local operator screen; SCADA collects and displays data from many controllers across a plant.'
    },
    labs: [
      {
        id: 'network',
        intro: 'Pick a protocol and watch the messages. Click a device to learn what it does.'
      }
    ],
    sections: [
      {
        h: 'Who talks to whom',
        list: [
          "HMI: the operator's touch screen at the machine. It reads and writes PLC tags.",
          'SCADA: supervisory control and data acquisition. A plant-wide view with alarms, trends and history.',
          'Remote I/O: input/output modules near the sensors, connected by one network cable instead of many wires.',
          'Drives (VFDs) and smart devices: take setpoints and send status over the network.',
          'Historian and cloud: long-term data, analytics and reports.'
        ]
      },
      {
        h: 'The protocols',
        table: {
          head: ['Protocol', 'Style', 'Typical use', 'Notes'],
          rows: [
            [
              'Modbus RTU/TCP',
              'Request/response',
              'Simple devices, meters, drives',
              'Very simple and universal; TCP port 502; no built-in security'
            ],
            [
              'EtherNet/IP',
              'Cyclic + explicit',
              'I/O and drives on Allen-Bradley and others',
              'CIP over Ethernet; ports 44818 and 2222'
            ],
            [
              'PROFINET',
              'Cyclic real-time',
              'I/O and drives on Siemens and others',
              'Real-time Ethernet; safety profile available'
            ],
            [
              'OPC UA',
              'Client/server, subscribe',
              'PLC to SCADA, MES, cloud',
              'Secure, platform independent; port 4840'
            ],
            ['MQTT', 'Publish/subscribe', 'IIoT, cloud', 'Broker-based; ports 1883 and 8883 (TLS)']
          ]
        },
        adult: true
      },
      {
        h: 'Reliability and security',
        list: [
          'Control networks have to be dependable first: keep them separate from office networks with firewalls and segmentation.',
          'Never expose a PLC directly to the internet.',
          'Change default passwords, disable unused services, keep firmware up to date and back up programs.',
          'A network fault should leave the machine safe. Do not rely on a network message to stop something dangerous.'
        ],
        note: {
          kind: 'safety',
          text: 'Cybersecurity is machine safety: a compromised controller can hurt people and plants.'
        }
      }
    ],
    quiz: [
      q(
        'What is an HMI?',
        ["The operator's screen at the machine", 'A kind of motor', 'A sensor'],
        'Human-machine interface.'
      ),
      q(
        'Which protocol works by a client asking and a server answering?',
        ['Modbus', 'MQTT', 'PROFINET cyclic'],
        'Modbus is request/response.'
      ),
      q(
        'Which protocol pushes data only when it changes, with security built in?',
        ['OPC UA', 'Modbus RTU', 'Serial RS-232'],
        'OPC UA subscriptions with encryption.'
      ),
      q(
        'Why use remote I/O?',
        [
          'It replaces long bundles of wires with one network cable',
          'It makes the CPU faster',
          'It removes the need for sensors'
        ],
        'Fewer, shorter field wires.'
      ),
      q(
        'Should a control network be connected straight to the internet?',
        ['No: use segmentation and firewalls', 'Yes, always', 'Only on Fridays'],
        'It exposes the controller to attack.'
      )
    ],
    resources: [R.wikiModbus, R.wikiOPC, R.wikiMQTT, R.modbus, R.opcf, R.profinet, R.odva, R.mqtt],
    terms: [
      ['HMI', 'Human-machine interface: the operator screen.'],
      ['SCADA', 'Supervisory control and data acquisition.'],
      ['Modbus', 'A simple request/response industrial protocol.'],
      ['OPC UA', 'A secure industrial data protocol.'],
      ['MQTT', 'A publish/subscribe messaging protocol.'],
      ['Remote I/O', 'I/O modules placed near the field devices and linked by a network.']
    ]
  },
  /* 15 ----------------------------------------------------------- */
  {
    id: 'safety',
    stage: 'pro',
    title: 'Machine safety',
    level: 'Advanced',
    minutes: 30,
    big: {
      kids: 'Emergency stop buttons are very important. They use two wires so that, even if one breaks, the machine still stops.',
      adult:
        'Safety functions such as emergency stop and guard interlocking must be built from redundant, monitored, certified components. Ordinary PLC logic is not safe on its own. A safety relay or safety PLC checks both channels, detects faults and fails safe.'
    },
    labs: [
      {
        id: 'safety',
        intro:
          'Compare a one-channel and a two-channel E-stop. Weld a contact closed and see which one still protects the operator.'
      }
    ],
    sections: [
      {
        h: 'The key ideas',
        list: [
          'Fail-safe: a fault leads to a safe state (usually stopped, energy removed).',
          'Redundancy: two independent channels, so one failure does not defeat the function.',
          'Monitoring: the safety device checks the channels and detects a stuck or shorted contact.',
          'Certified hardware: safety relays, safety PLCs and safety I/O that are assessed to a performance level or SIL.'
        ],
        note: {
          kind: 'safety',
          text: 'An ordinary PLC output is never the only thing between a person and a hazard. Standard logic can fail dangerously.'
        }
      },
      {
        h: 'Typical safety devices',
        list: [
          'Emergency stop buttons (red mushroom on yellow), latching, twist or pull to release.',
          'Guard-door interlock switches and locking switches.',
          'Light curtains and safety laser scanners.',
          'Two-hand controls and enabling switches.',
          'Safety relays or safety PLCs that evaluate them.'
        ]
      },
      {
        h: 'Standards in one paragraph',
        p: [
          'Machine safety is guided by standards. ISO 12100 describes risk assessment; ISO 13849-1 defines performance levels (PL a to e) and categories (B, 1, 2, 3, 4); IEC 62061 and IEC 61508 use safety integrity levels (SIL). IEC 60204-1 covers electrical equipment of machines and the stop categories. Choose the required level by risk assessment, not by guess. Local rules vary, so always check what applies where you work.'
        ],
        adult: true
      },
      {
        h: 'Lockout / tagout',
        p: [
          'Stopping a machine is not the same as making it safe to work on. Before maintenance the energy sources (electrical, pneumatic, hydraulic, stored) must be isolated, locked and verified. A PLC input, an E-stop or an output LED is never proof of isolation.'
        ],
        note: {
          kind: 'safety',
          text: 'Lock-out/tag-out belongs to trained workers following your site procedure and the applicable rules.'
        }
      }
    ],
    quiz: [
      q(
        'Why do E-stop circuits usually have two channels?',
        ['One failure must not stop the stop from working', 'It looks nicer', 'It uses less wire'],
        'Redundancy.'
      ),
      q(
        'What does "fail-safe" mean?',
        ['A fault leads to a safe state', 'Nothing can ever fail', 'The system is safe from fire only'],
        'The failure mode is safe.'
      ),
      q(
        'Is ordinary PLC logic, on its own, good enough for a safety function?',
        ['No, use certified safety hardware', 'Yes, always', 'Only on small machines'],
        'It is not designed or assessed for safety.'
      ),
      q(
        'Is a pressed E-stop proof the machine is isolated for maintenance?',
        ['No, you still lock out and verify', 'Yes', 'Yes, if the LED is off'],
        'Isolation is a separate procedure.'
      ),
      q(
        'What does a safety relay do with the two channels?',
        ['Checks that they agree and detects faults', 'Ignores one channel', 'Counts the presses'],
        'Monitoring finds stuck or shorted contacts.'
      )
    ],
    resources: [R.loto, R.wikiLoto, R.kuphaldt, R.plcopen],
    terms: [
      ['E-stop', 'Emergency stop: a latching control to stop the machine quickly.'],
      ['Fail-safe', 'A design where a fault leads to a safe condition.'],
      ['Redundancy', 'Duplicated parts so one failure does not defeat the function.'],
      ['Safety relay', 'A certified device that monitors safety inputs and switches safely.'],
      ['Performance level', 'A measure of how reliably a safety function performs (ISO 13849-1).'],
      ['Lockout/tagout', 'Isolating and locking energy sources before work.']
    ]
  },
  /* 15b ---------------------------------------------------------- */
  {
    id: 'panels',
    stage: 'pro',
    title: 'Control cabinets: build and troubleshoot',
    level: 'Advanced',
    minutes: 50,
    big: {
      kids: 'A control cabinet is a metal box full of switches, fuses and wires that run a machine. You will build one in 3D, choosing the right parts and connecting the wires, then become a detective and fix broken ones with a meter.',
      adult:
        'Build a three-phase pump panel in 3D from its schematic (select parts, mount, wire through the duct, commission), then troubleshoot eight ready-built panels with a simulated multimeter, clamp meter and megohmmeter, using the voltage-tracing method.'
    },
    labs: [
      {
        id: 'cabinet-build',
        intro:
          'Step 1: choose the right parts from the bin (some are wrong for the job) and mount them. Step 2: wire the panel from the schematic. Step 3: power up and commission it. The simulator runs your actual wiring.'
      },
      {
        id: 'cabinet-fix',
        intro:
          'Eight faulty cabinets. Reproduce the symptom, trace the voltage with the meter, choose a diagnosis, repair it and prove it works.'
      }
    ],
    sections: [
      {
        h: 'Enclosures',
        p: [
          'The enclosure protects people from the live parts and the parts from the environment. North American NEMA types and international IP codes describe what it keeps out.'
        ],
        table: {
          head: ['Rating', 'Typical use'],
          rows: [
            ['NEMA 1', 'Indoor, clean, dry'],
            ['NEMA 3R', 'Outdoor, rain and ice; common for pump panels'],
            ['NEMA 4 / 4X', 'Hose-down and wet areas; 4X is corrosion resistant (stainless or fibreglass)'],
            ['NEMA 12', 'Indoor industrial: dust, dripping oil'],
            ['IP65 / IP66', 'Dust-tight and protected against water jets (international)']
          ]
        }
      },
      {
        h: 'Layout: how a good panel is arranged',
        list: [
          'Power flows top to bottom: incoming disconnect at the top, motor and field terminals at the bottom.',
          'Components on DIN rails; every wire runs in slotted wire duct; leave about 20 % spare space and spare terminals.',
          'Keep high voltage (480 V), control (120 V) and low-voltage signal (24 V DC, 4–20 mA) apart, or at least on separate terminal groups.',
          'Field wiring lands on a terminal strip, never directly on a device. The door devices come in on a harness to the strip.',
          'Mind the heat: a drive or transformer may need ventilation or an air conditioner.'
        ]
      },
      {
        h: 'Wire colours and labels (North American practice)',
        table: {
          head: ['Colour', 'Common meaning in a panel'],
          rows: [
            ['Black', 'Line-voltage power (AC and DC)'],
            ['Red', 'AC control (120 V)'],
            ['Blue', 'DC control (24 V)'],
            ['White or grey', 'Grounded conductor (neutral, X2)'],
            ['Green or green/yellow', 'Equipment ground (PE)'],
            [
              'Orange or yellow',
              'Interlock circuits powered from outside the panel (stay live with the disconnect off)'
            ]
          ]
        },
        p: [
          "This follows the convention in NFPA 79 (industrial machinery). Always follow the drawings, the local code and the customer's standard. Label both ends of every wire with the number from the drawing. Industrial control panels in the US are commonly built to UL 508A."
        ],
        adult: true
      },
      {
        h: 'Building it: the professional order',
        list: [
          "Read the schematic and the bill of materials. Check every part's rating: voltage, current, coil voltage, overload class and range.",
          'Mount rails, duct and parts; fit end stops and markers.',
          'Wire power, then control, then signals. Strip to the right length, use ferrules on stranded wire, tighten to the torque on the device, then tug-test every wire.',
          'Point-to-point check against the drawing with the power off. Megger the motor circuit.',
          'Power up in stages: control circuit first (motor leads lifted or breaker off), check every function, then the motor. Check rotation and current.'
        ]
      },
      {
        h: 'Troubleshooting with a meter',
        list: [
          'Start where the energy comes in: the line side of the disconnect. Then follow the circuit towards the load, one device at a time. Where the voltage disappears, the fault is just before that point.',
          'Measure ACROSS a load (coil A1 to A2), not only from one terminal to ground: a load with voltage on one side only has an open return path.',
          'Voltage across a closed contact should be about 0 V; full voltage across a contact that should be closed means it is open.',
          'Resistance and continuity only with the power OFF and proven dead. A megohmmeter tests insulation, not continuity.',
          'Fix the cause, not the symptom: a blown fuse or tripped overload is a message.'
        ],
        note: {
          kind: 'safety',
          text: "Live troubleshooting is energized electrical work. It needs training, a CAT III/IV meter you have tested on a known live source, the right PPE and an energized work permit under your site's arc-flash program (in the US, NFPA 70E). When in doubt, lock it out."
        }
      }
    ],
    quiz: [
      q(
        'Where do field wires (motor, pressure switch) normally land in a panel?',
        ['On the terminal strip', 'Directly on the contactor', 'On the door'],
        'Field wiring lands on terminals so devices can be changed without disturbing it.'
      ),
      q(
        'A coil reads 120 V from A1 to ground but 0 V from A1 to A2. What does that tell you?',
        ['The return path from A2 is open', 'The coil is fine and energized', 'The fuse is blown'],
        'Voltage on one side only: measure across the load.'
      ),
      q(
        'In North American panels, red control wiring usually means…',
        ['120 V AC control', '480 V power', 'Ground'],
        'Red is the common colour for AC control circuits.'
      ),
      q(
        'When may you measure resistance on a control circuit?',
        ['Only with the power off and proven dead', 'Any time', 'Only while the motor runs'],
        'An ohmmeter on a live circuit is dangerous and gives wrong readings.'
      ),
      q(
        'Which overload is right for a 9.6 A submersible motor?',
        ['Class 10, range 7–10 A, set to 9.6 A', 'Class 20, range 7–10 A', 'Class 10, range 1–1.6 A'],
        'Quick-trip class, and a range that includes the nameplate current.'
      )
    ],
    resources: [R.driller, R.franklinAIM, R.loto, R.kuphaldt, R.solis],
    terms: [
      ['Enclosure rating', 'What an enclosure keeps out: NEMA type or IP code.'],
      ['Wire duct', 'Slotted plastic channel that carries the panel wiring.'],
      ['Terminal strip', 'A row of terminal blocks where field and door wiring lands.'],
      ['Ferrule', 'A metal sleeve crimped on stranded wire before it goes into a terminal.'],
      ['Point-to-point check', 'Testing every wire against the drawing with the power off.'],
      ['Megohmmeter (megger)', 'A tester that applies a high DC voltage to measure insulation resistance.']
    ]
  },

  /* 15c ---------------------------------------------------------- */
  {
    id: 'station',
    stage: 'pro',
    title: 'Real well panels: autotransformer and soft starter',
    level: 'Advanced',
    minutes: 55,
    big: {
      kids: 'Big town wells have motors as strong as a few cars. Switching one straight on would make the lights in the street flicker, so the panel starts it gently with a special transformer, then switches it to full power. You can look inside a real one in 3D and find what is wrong when it stops.',
      adult:
        'A tour of a real municipal well panel with a closed-transition (Korndorfer) autotransformer starter: what every part does, the start sequence step by step, backspin and chemical-feed interlocks, and a troubleshooting method you can use on a panel like this, with eleven simulated call-outs.'
    },
    labs: [
      {
        id: 'station',
        intro:
          'Tour: click any part. Start sequence: watch 1S, 2S and RUN do their jobs while the chart shows motor and line current. Troubleshoot: eleven real-world call-outs. Measure, lock out, repair and prove.'
      },
      {
        id: 'softstart',
        intro:
          'A second site: the same job done by a solid-state soft starter with a MAIN (isolation) contactor and a BYPASS contactor. Watch the current-limited ramp, the bypass and the soft stop, then work through eleven call-outs for this kind of panel.'
      }
    ],
    sections: [
      {
        h: 'What is in this panel',
        list: [
          'Power: a main breaker where the 480 V service lands, and a motor breaker with a handle on the door.',
          'The starter: three large contactors marked 2-S, 1-S and RN (run), a copper bar across the top of 1-S, and a three-coil autotransformer at the bottom. Heavy cables carry phase tape (brown, orange, yellow is the usual 480 V colour code in North America).',
          'Control: a 500 VA control transformer with fuses, a phase monitor, a backspin timer (TR-1), a chlorinator timer (TR-3), a transition timer, a 7-day time clock and an electronic board.',
          'Chemical feed: small starters for the fluoride and chlorine pumps, with a motor protector and breakers.',
          'Auxiliary: a dry-type transformer for 120/240 V, a receptacle breaker and a neutral bus.'
        ],
        note: {
          kind: 'tip',
          text: 'The 3D lab is modelled on a photo of a real panel. The roles of a few parts are inferred from the labels that could be read. On your own panel, the drawings in the door pocket are the authority.'
        }
      },
      {
        h: 'Why start a big motor gently?',
        p: [
          'Started straight across the line, an induction motor draws about six times its full-load current until it is near speed. For a 200 hp well motor that is well over a thousand amps: the voltage sags for everyone on the line, the utility may not allow it, and the sudden torque shocks the shaft, couplings and the water column.',
          'An autotransformer lowers the voltage at the motor during the start. The trick is that it also transforms the current: on the 65 % tap the motor gets 65 % voltage and draws 65 % of its full-voltage starting current, but the line supplies only 0.65 × 0.65 ≈ 42 % of it. Torque also falls to about 42 %, which is plenty for a centrifugal pump.'
        ],
        table: {
          head: ['Tap', 'Motor voltage', 'Motor current', 'Line current', 'Starting torque'],
          rows: [
            ['50 %', '50 %', '50 %', '25 %', '25 %'],
            ['65 %', '65 %', '65 %', '42 %', '42 %'],
            ['80 %', '80 %', '80 %', '64 %', '64 %']
          ]
        }
      },
      {
        h: 'The start sequence (closed transition)',
        list: [
          'Permissives: control power, phase monitor contact, overload, autotransformer thermal switch, backspin timer clear, and a call (HAND, or AUTO with the time clock and telemetry).',
          '1S closes first. Its copper bar joins the three winding ends into a star (wye) point. Nothing turns yet.',
          'A 1S auxiliary contact closes 2S. The line feeds the windings and the motor starts on the tap.',
          'The transition timer times out at about 80–90 % speed. 1S opens. 2S stays in, so part of each winding acts as a series reactor and the motor is never disconnected.',
          'With 1S proven open, RUN closes: full voltage. A RUN auxiliary contact then drops 2S, and the autotransformer is idle until the next start.'
        ],
        note: {
          kind: 'tip',
          text: 'Closed transition is the point of this design: an open transition (motor disconnected for a moment) causes a current and torque spike when it reconnects.'
        }
      },
      {
        h: 'Backspin and chemical interlocks',
        p: [
          'When a well pump stops, the water standing in the column runs back down through the pump and spins it backwards, often for several minutes. Starting the motor then can break a shaft or a coupling. The backspin timer blocks a restart until the column has drained.',
          'Chlorine and fluoride must only go into flowing water. Here the chemical pump starters are fed through a RUN auxiliary contact and a delay timer (TR-3). A jumper across that interlock, or a starter stuck closed, can pump concentrated chemical into a stopped line.'
        ],
        note: {
          kind: 'safety',
          text: "A chemical feed that runs with the well off is a water-quality emergency at a public water system. Stop the feed, isolate it, and follow your utility's overfeed procedure and reporting rules."
        }
      },
      {
        h: 'The other way: a soft starter with a bypass',
        p: [
          'Many well sites use a solid-state soft starter instead. Six thyristors (SCRs, two per phase back to back) switch on part-way through each half-cycle. Switching on later gives a lower average voltage; the starter ramps it up from about 30 % to 100 %, holding the current at or below a limit such as 3.5 times the motor full-load current.',
          'Unlike an autotransformer, a soft starter does not transform current: line current equals motor current. In exchange it gives a smooth ramp with no steps, a soft stop that reduces water hammer, and built-in motor protection.',
          'A MAIN (isolation) contactor connects the starter to the line only when the well runs. A BYPASS contactor closes at full speed so the motor runs straight off the line and the thyristors stay cool. If the bypass fails to close, the thyristors carry the full current and the starter overheats.'
        ],
        table: {
          head: ['', 'Autotransformer starter', 'Soft starter with bypass'],
          rows: [
            [
              'How it lowers the voltage',
              'Transformer taps (50/65/80 %)',
              'Thyristors switching part of each half-cycle'
            ],
            [
              'Line current while starting',
              'Tap² × locked-rotor current',
              'Equal to motor current, held at a limit'
            ],
            ['Acceleration', 'One step, then a transition', 'A smooth ramp'],
            ['Stopping', 'Coasts', 'Can ramp down (soft stop)'],
            [
              'Typical failure to look for',
              'Transition never happens; contactor coils',
              'Bypass not closing; shorted thyristor; settings'
            ]
          ]
        }
      },
      {
        h: 'How to troubleshoot a panel like this',
        list: [
          'Ask first: what happened, when, after what (a storm, an outage, recent work)? Read the alarm history and the telemetry trends.',
          'Look before you touch: tripped breakers or overloads, timer and phase monitor LEDs, contactor windows, burn marks, discoloured lugs, a hot or burnt smell from the autotransformer.',
          'Split the problem: does it run in HAND but not AUTO? Then the starter works and the fault is in the call, the time clock or telemetry.',
          'Follow the energy: line side of the main breaker, then the motor breaker, the control transformer (primary, secondary, after each fuse), then each contact in the permissive chain. 120 V across a contact means that contact is open; about 0 V means it is closed.',
          'A coil with 120 V across it that does not pull in: lock out and measure its resistance. OL means an open coil.',
          'Starts but drops out: watch which contactors are in when it drops (stuck on the tap? RUN never closing?) and which device opened (overload, thermal switch, phase monitor).',
          'Runs but something is wrong: clamp all three motor leads, work out the unbalance, check lug temperatures with an infrared thermometer.',
          'Breaker trips the moment it starts: lock out and megger the motor and cable before any reset.',
          'Fix the cause, then prove it: a full start sequence in AUTO, currents balanced, chemical feed only with the well running. Write down what you found.'
        ],
        note: {
          kind: 'safety',
          text: 'This is a 480 V panel with a 400 A supply: an arc flash here can kill. Only trained, qualified people work in it, with arc-rated PPE, a tested CAT III/IV meter and an energized-work permit where live testing is needed (NFPA 70E in the US). The line side of the main breaker stays live with it off. Lock out and prove dead before you touch anything.'
        }
      },
      {
        h: 'Symptom → where to look first',
        table: {
          head: ['Symptom', 'Look at first'],
          rows: [
            ['Nothing lit, breakers on', 'Control transformer fuses (F1, F2, F3)'],
            ['Phase monitor fault light', 'Line side of the main breaker, phase by phase'],
            ['Never restarts after a stop', 'Backspin timer contact and setting'],
            ['Growls on the tap, then drops out', 'Transition timer; autotransformer heat'],
            ['Call present, no contactor closes', '1S coil and the start permissive chain'],
            ['Drops out after the transition', 'RUN coil, RUN auxiliary contacts'],
            ['Runs, currents unbalanced', 'Lugs and connections; supply voltage balance'],
            ['Runs in HAND, not in AUTO', 'Time clock program and output; telemetry call'],
            ['Chemical pumps run with the well off', 'Interlock wiring: jumpers, welded starters'],
            ['Motor breaker trips on start', 'Insulation test of motor and cable'],
            ['Soft starter overheats after a few minutes', 'Bypass contactor coil and its command'],
            ['Soft starter: shorted thyristor', 'Ohms across each L–T pair, locked out'],
            ['Soft start groans and stalls', 'Current limit and ramp settings']
          ]
        }
      },
      {
        h: 'Numbers worth knowing',
        list: [
          'A 200 hp, 460 V motor has a full-load current of about 240 A (NEC Table 430.250); starting it across the line draws roughly 1,400 A.',
          'Voltage unbalance above 1 % already causes several percent current unbalance; investigate current unbalance above 5 %.',
          'Autotransformers are short-time rated: a limited number of starts per hour. A starter that never transfers to RUN is a classic way to burn one.',
          'Trend motor insulation readings over the years with the same test voltage; a steady fall matters more than a single number.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'On the 65 % tap, about how much of the full-voltage starting current does the line supply?',
        ['About 42 % (0.65 × 0.65)', 'About 65 %', 'About 100 %'],
        'The autotransformer transforms both voltage and current, so line current falls with the square of the tap.'
      ),
      q(
        'What does 1S do in a closed-transition autotransformer starter?',
        [
          'It joins the winding ends into a star point, and it opens first at the transition',
          'It connects the motor to full voltage',
          'It is the overload relay'
        ],
        'The copper bar on its line terminals is the star point.'
      ),
      q(
        'Why does a well panel have a backspin timer?',
        [
          'To stop a restart while the water column spins the pump backwards',
          'To slow the pump down when it stops',
          'To make the chlorine pump wait'
        ],
        'Starting a motor that is turning backwards can break the shaft.'
      ),
      q(
        'With the control circuit live, you measure 120 V across one contact in the start chain and 0 V across the others. What does it tell you?',
        ['That contact is open', 'That contact is welded closed', 'The control fuse is blown'],
        'Voltage across a contact means it is open; a closed contact has no voltage across it.'
      ),
      q(
        'The well runs in HAND but never in AUTO. Where do you look first?',
        ['The time clock and the telemetry call', 'The autotransformer', 'The RUN contactor'],
        'HAND bypasses the call and the clock, so the starter itself is working.'
      )
    ],
    resources: [R.suncamRV, R.wikiKorn, R.franklinAIM, R.loto, R.kuphaldt],
    terms: [
      [
        'Autotransformer starter',
        'A reduced-voltage starter that feeds the motor from taps on a single-winding transformer during the start.'
      ],
      ['Closed transition', 'Changing from starting to running without ever disconnecting the motor.'],
      ['Tap', 'A connection part-way along a winding: 50, 65 or 80 % of the voltage.'],
      ['Backspin', 'A pump turning backwards after it stops, driven by water running back down the column.'],
      ['Permissive', 'A condition that must be true before a machine may start.'],
      ['Arc flash', 'An explosive release of energy from an electrical fault through air.']
    ]
  },

  /* 16 ----------------------------------------------------------- */
  {
    id: 'troubleshoot',
    stage: 'pro',
    title: 'Commissioning and troubleshooting',
    level: 'Advanced',
    minutes: 30,
    big: {
      kids: 'When a machine stops, a good helper is a detective. They look at the clues, find where the story stops making sense, and fix the real cause.',
      adult:
        'Troubleshooting starts at the symptom, uses the online view to compare what the program thinks with what the field is doing, and works from the program outwards. Commissioning tests I/O and logic in a safe order, with documentation and backups.'
    },
    labs: [
      {
        id: 'troubleshoot',
        intro: 'Six faulty machines. Read the symptom, study the live ladder, and choose the cause.'
      }
    ],
    sections: [
      {
        h: 'A troubleshooting method',
        list: [
          '1. Understand the symptom. What should happen, what happens, when did it start?',
          '2. Make it safe. Do not put hands where a machine could move.',
          '3. Look at the online view: which rung is false and which contact stops it?',
          "4. Compare the PLC's idea with reality: input LEDs, output LEDs, a meter at the terminals.",
          '5. Change one thing at a time, then test.',
          '6. Record the cause and the fix, and restore any forces you used.'
        ],
        note: {
          kind: 'tip',
          text: 'Many faults are in field devices and wiring rather than in the logic, and many of the rest follow a recent program change. Always ask "what changed?"'
        }
      },
      {
        h: 'Forces: powerful and dangerous',
        p: [
          'PLC software can force an input or output to a value regardless of reality. It helps testing, but forces can hide faults, defeat interlocks and start machinery unexpectedly. Use them sparingly, warn everyone nearby, remove them when done, and never force a safety function.'
        ],
        note: {
          kind: 'safety',
          text: 'Forcing an output can start a machine. Make sure nobody is in danger before you do it.'
        },
        adult: true
      },
      {
        h: 'Commissioning in order',
        list: [
          'Check the wiring against the drawings with power isolated.',
          'Test every input and output on its own (point-to-point check) before running logic.',
          'Check motor rotation direction and safety functions with the machine locked out from motion where possible.',
          'Run the sequence slowly, then at speed. Test fault cases, not just the happy path.',
          'Back up the final program and keep the drawings and the program version together.'
        ],
        adult: true
      },
      {
        h: 'Good habits',
        list: [
          'Comment rungs and name tags well.',
          'Keep a change log and use version control.',
          'Make alarm messages say what is wrong and what to check.',
          'Test in a simulator before you touch the real machine.'
        ],
        adult: true
      }
    ],
    quiz: [
      q(
        'A technician sees the output LED lit but the valve does not move. Where should they look first?',
        ['The output wiring, fuse and valve', 'The program logic', 'The input wiring'],
        'The program already commanded ON.'
      ),
      q(
        "In the online view, a timer's accumulated value stays at 0. What does that tell you?",
        ['Its rung is false', 'The timer is too slow', 'The scan is too long'],
        'Find the false contact in the timer rung.'
      ),
      q(
        'Why are forces dangerous?',
        [
          'They can hide faults and start machinery unexpectedly',
          'They make the PLC slower',
          'They erase the program'
        ],
        'They override reality.'
      ),
      q(
        'What is the best first question for an intermittent fault?',
        ['What changed recently?', 'Who installed it?', 'What color is the PLC?'],
        'Recent changes are the usual cause.'
      ),
      q(
        'What should you do after fixing a fault?',
        ['Record the cause and the fix and remove any forces', 'Nothing', 'Delete the program'],
        'Documentation helps the next time.'
      )
    ],
    resources: [R.kuphaldt, R.solis, R.autodirect, R.myplc4],
    terms: [
      ['Online view', 'Watching the running program live in the programming software.'],
      ['Force', 'Overriding an input or output to a set value.'],
      ['Commissioning', 'Testing and starting up a new or modified machine.'],
      ['Point-to-point check', 'Testing each input and output wire individually.']
    ]
  },
  /* 17 ----------------------------------------------------------- */
  {
    id: 'capstone',
    stage: 'pro',
    title: 'Capstone projects and next steps',
    level: 'Advanced',
    minutes: 45,
    big: {
      kids: 'Now you can build your own mini machines in the practice lab. Try the challenges, then try inventing your own.',
      adult:
        'Apply everything: write, simulate and test programs for small plants from a specification, then plan your route onwards with free software, standards and hardware.'
    },
    labs: [
      {
        id: 'ladder',
        start: 'blank',
        intro:
          'Use the workbench to write your solutions. Every instruction from this course is available. Check the timing diagram against the specification.'
      }
    ],
    sections: [
      {
        h: 'The five steps of PLC program development',
        list: [
          '1. Define the task: what must the machine do, in plain words, including what happens on a fault and after a power cut.',
          '2. Define the inputs and outputs: list every sensor, button and actuator with its tag name and address.',
          '3. Develop a logical sequence: a flowchart, a sequence table or an SFC.',
          '4. Write the PLC program from the sequence.',
          '5. Test it: in a simulator first, then on the machine, including every fault case.'
        ],
        p: [
          'This method is taught by ACC Automation in its EasyPLC series. Using it on the projects below saves a lot of rewriting.'
        ]
      },
      {
        h: 'Project 1: Garage door light',
        p: [
          'Spec: a light turns on when the door opens (input DOOR). It stays on for 20 s after the door closes, then switches off. If the door opens again the timer restarts.'
        ],
        code: {
          title: 'Hint',
          text: '// TOF holds an output after its input drops\nXIC(DOOR) TOF(T1,20s)\nXIC(T1.DN) OTE(LIGHT)'
        },
        adult: true
      },
      {
        h: 'Project 2: Pump with alarms',
        p: [
          'Spec: start the pump when LOW is true, stop it when HIGH is true. If the pump runs for more than 10 s without LEVEL rising (use a TON on the pump), raise an alarm and stop the pump until RESET is pressed.'
        ],
        adult: true
      },
      {
        h: 'Project 3: Parking counter',
        p: [
          'Spec: one sensor counts cars in and another counts cars out. Show FULL when 5 are inside. Count must not go below 0.'
        ],
        adult: true
      },
      {
        h: 'Project 4: Three-lamp chaser',
        p: [
          'Spec: lamps L1, L2, L3 light one at a time for 1 s each, in a loop, while RUN is on. When RUN goes off all lamps go off. Use step bits, as in the traffic lab.'
        ],
        adult: true
      },
      {
        h: 'Project 5: Two-hand start',
        p: [
          'Spec: a press may start only when BOTH start buttons are pressed within 0.5 s of each other, and it must stop if either is released. This is a learning exercise; real two-hand controls use certified safety devices.'
        ],
        note: { kind: 'safety', text: 'Do not use ordinary PLC logic for real safety functions.' },
        adult: true
      },
      {
        h: 'Kid challenges',
        list: [
          'Make a lamp that turns on only when A AND B are on.',
          'Make a lamp that turns on when A OR B is on.',
          'Make a button that starts a motor and keeps it running until STOP.',
          'Make a lamp that blinks.'
        ],
        kids: true
      },
      {
        h: 'Where to go next',
        list: [
          'Install OpenPLC (free) and run a real runtime on a PC or Raspberry Pi.',
          'Try a simulator such as a 3D factory trainer to see your logic move a plant.',
          'Pick one vendor ecosystem (Siemens, Rockwell, Mitsubishi, Omron, Beckhoff, Schneider, CODESYS-based) and learn its software well; the ideas transfer.',
          'Read the free instrumentation textbook for the analog and process side.',
          'Learn electrical safety and lock-out/tag-out; they are not optional.',
          'Practise reading drawings and documentation. They are half the job.'
        ]
      }
    ],
    quiz: [
      q(
        'Which instruction type keeps a light on for a while after the door closes?',
        ['TOF', 'TON', 'CTU'],
        'Off-delay.'
      ),
      q(
        'A counter must not go below zero. What helps?',
        ['Compare ACC > 0 before counting down', 'Use more timers', 'Nothing'],
        'Guard the count-down with a compare.'
      ),
      q(
        'When writing a program from a specification, what is a good first step?',
        ['List the inputs, outputs and conditions', 'Start typing rungs', 'Buy a PLC'],
        'Understand the problem first.'
      ),
      q(
        'Should a real two-hand safety control use ordinary PLC logic?',
        ['No, use certified safety devices', 'Yes', 'Only with timers'],
        'Safety functions need certified hardware.'
      ),
      q(
        'Which is a free way to practise on a real runtime?',
        ['OpenPLC', 'A calculator', 'A paper clip'],
        'OpenPLC is free and open source.'
      )
    ],
    resources: [
      R.openplc,
      R.openplcGit,
      R.accSim,
      R.accSeries,
      R.factoryio,
      R.codesys,
      R.kuphaldt,
      R.realpars
    ],
    terms: [
      ['Specification', 'A written description of what the machine must do.'],
      ['Simulator', 'Software that mimics a PLC or a plant for testing.'],
      ['IIoT', 'Industrial internet of things.']
    ]
  }
];

const PLC_RESOURCE_GROUPS = [
  ['Start here (free courses)', [R.plcacademyHome, R.myplc1, R.autodirect, R.solis, R.community, R.realpars]],
  ['Videos', [R.ytIntro, R.ytLadder]],
  ['Practice for free', [R.openplc, R.openplcGit, R.codesys]],
  ['3D simulation', [R.accSim, R.accSeries, R.factoryio]],
  [
    'Water well pumps and control panels',
    [R.franklinAIM, R.driller, R.schematron, R.wikiSub, R.suncamRV, R.wikiKorn]
  ],
  ['Free textbooks and standards', [R.kuphaldt, R.kuphaldtArchive, R.plcopen]],
  [
    'Reference',
    [
      R.wikiPLC,
      R.wikiLadder,
      R.wikiModbus,
      R.wikiOPC,
      R.wikiMQTT,
      R.modbus,
      R.opcf,
      R.profinet,
      R.odva,
      R.mqtt
    ]
  ],
  ['Safety and lock-out', [R.loto, R.wikiLoto]]
];
if (typeof module !== 'undefined') module.exports = { PLC_MODULES, PLC_STAGES, PLC_RESOURCE_GROUPS };
