// The "explain it better" layer. For every lesson: one big idea (Kids and Adults wording),
// an everyday comparison, a common mix-up with the correction, key words in plain language,
// and a caption for the lesson picture (drawn in diagrams.js). For every lab: a three-step
// guide. For every unit: a one-line description. tests-all.cjs checks that nothing is missing.
const LESSON_EXTRAS = {
  safety: {
    idea: {
      kids: 'Electricity can hurt you badly, so we only experiment with pretend circuits on this screen.',
      adults:
        'Electrical hazards are invisible and fast. This course builds understanding; it does not make anyone qualified to do electrical work.'
    },
    analogy:
      'Think of a flight simulator. You can crash a pretend plane and learn from it, but that does not make you a pilot. The labs here are the simulator.',
    myth: 'If a machine is switched off or stopped, it is safe to touch inside.',
    truth:
      'Off is not the same as isolated. Power can still be connected and energy can still be stored. Only trained people using proper lockout and testing methods can make equipment safe to work on.',
    terms: [
      ['Shock', 'Electric current passing through a body.'],
      ['Arc flash', 'A violent burst of heat and light when electricity jumps through air.'],
      [
        'Isolation',
        'Fully disconnecting equipment from every energy source and proving it, done by qualified people.'
      ]
    ],
    cap: 'The only safe plan when something electrical looks damaged.'
  },
  single: {
    idea: {
      kids: 'Wall-outlet electricity is a push that swings back and forth, smoothly, 60 times every second.',
      adults:
        'Single-phase AC is one sine-wave voltage. Its size is usually given as RMS and its speed as frequency in hertz.'
    },
    analogy:
      'Picture a playground swing. It moves forward, stops, comes back, and repeats at a steady rhythm. AC voltage swings positive and negative the same way, only far faster.',
    myth: 'Single-phase means the power arrives on a single wire.',
    truth:
      'Single-phase means one voltage waveform. A circuit still needs at least two conductors to make a complete path.',
    terms: [
      ['AC', 'Alternating current: electricity whose direction keeps reversing.'],
      ['Cycle', 'One complete swing of the wave: up, down, and back to the start.'],
      ['Hertz (Hz)', 'Cycles per second. Power in the US is 60 Hz.'],
      ['RMS voltage', 'The working value of an AC voltage. 120 V RMS heats a resistor the same as 120 V DC.']
    ],
    cap: 'One cycle of an AC voltage wave: positive, then negative, then it repeats.'
  },
  transformer: {
    idea: {
      kids: 'A transformer uses two coils and a changing magnet to make the push of electricity bigger or smaller.',
      adults:
        'Voltage follows the turns ratio and current follows its inverse, so an ideal transformer changes voltage without creating power.'
    },
    analogy:
      'Think of bicycle gears. A low gear gives a strong push at low speed, and a high gear gives speed with a weaker push, but your legs supply the same power. A transformer trades voltage and current the same way.',
    myth: 'A step-up transformer gives you extra power for free.',
    truth:
      'Higher voltage comes with lower current. Power out is never more than power in, and real transformers lose a little as heat.',
    terms: [
      ['Primary', 'The coil connected to the supply.'],
      ['Secondary', 'The coil that delivers power to the load.'],
      ['Turns ratio', 'Secondary turns divided by primary turns. It sets how the voltage changes.']
    ],
    cap: 'More turns on the supply side than on the load side: a step-down transformer.'
  },
  split: {
    idea: {
      kids: 'A home gets two hot wires and a neutral. One hot gives 120 volts. Both hots together give 240 volts.',
      adults:
        'A center-tapped transformer winding gives two 120 V legs of opposite polarity, so 240 V is available between them. It is still single-phase.'
    },
    analogy:
      'Imagine a seesaw with the neutral as the pivot in the middle. When one end is up, the other end is down by the same amount. Measure from the middle to one end and you get one unit; measure end to end and you get two.',
    myth: 'A house with both 120 V and 240 V has two-phase power.',
    truth:
      'Both voltages come from one transformer winding with a tap at its middle. That is single-phase, three-wire.',
    terms: [
      ['Hot', 'A conductor that has voltage on it compared with neutral and ground.'],
      ['Neutral', 'The grounded conductor from the center tap. It carries return current in normal use.'],
      ['Center tap', 'A connection at the midpoint of a transformer winding.']
    ],
    cap: 'One winding, tapped in the middle: 120 V from either end to neutral, 240 V end to end.'
  },
  ground: {
    idea: {
      kids: 'A ground wire is an emergency path. If something breaks inside a machine, it lets electricity rush back so the breaker shuts off fast.',
      adults:
        'The equipment grounding conductor gives fault current a low-impedance path back to the source so the overcurrent device opens quickly. The earth itself is not what clears the fault.'
    },
    analogy:
      'Think of a fire exit. Nobody uses it on a normal day, but in an emergency it has to be wide and clear. The ground wire carries nothing on a normal day, and during a fault it has to carry a large current easily.',
    myth: 'Electricity wants to go into the dirt, so a ground rod is what trips the breaker.',
    truth:
      'Current returns to its source. Soil is a poor conductor, so a rod alone cannot pass enough current to trip a breaker. The wired grounding path back to the source does that.',
    terms: [
      ['Fault', 'An unintended connection, such as a hot wire touching a metal case.'],
      ['Bonding', 'Joining metal parts so they stay at the same voltage and can carry fault current.'],
      ['GFCI', 'A device that shuts power off quickly when it senses current leaking off its normal path.']
    ],
    cap: 'A hot wire touches the case. The ground wire carries the fault current back and the breaker opens.'
  },
  fuses: {
    idea: {
      kids: 'Fuses and breakers are guards for wires. When too much electricity flows, they cut the power before the wires overheat.',
      adults:
        'Overcurrent devices protect conductors. They open on sustained overloads and, much faster, on short circuits. They are sized to the wire.'
    },
    analogy:
      'Think of the weakest link in a chain, put there on purpose. A fuse is designed to give way first, in a safe place, so nothing else in the circuit is damaged.',
    myth: 'If a breaker keeps tripping, a bigger breaker fixes the problem.',
    truth:
      'The breaker is sized to protect the wire. A bigger one lets the wire overheat. The cause of the tripping has to be found and fixed by a qualified person.',
    terms: [
      ['Overload', 'More current than a circuit is rated for, lasting for a while.'],
      ['Short circuit', 'A very low-resistance path that lets a huge current flow almost instantly.'],
      ['Rating', 'The current a fuse or breaker is made to carry continuously, in amperes.']
    ],
    cap: 'Current above the rating opens the device and stops the flow.'
  },
  vdrop: {
    idea: {
      kids: 'Long, skinny wires use up some of the push before it reaches the lamp. Shorter or thicker wires waste less.',
      adults:
        'Wire resistance times load current is voltage lost in the wire. The drop grows with length and current and shrinks with larger conductors.'
    },
    analogy:
      'Think of a long garden hose. The longer and narrower the hose, the weaker the stream at the far end, even though the tap has not changed.',
    myth: 'Wire is a perfect conductor, so the voltage is the same everywhere along it.',
    truth:
      'Every wire has some resistance. With current flowing, a little voltage is lost along the way and becomes heat in the wire.',
    terms: [
      ['Voltage drop', 'Voltage lost along a conductor while current flows through it.'],
      ['AWG', 'American Wire Gauge. Smaller numbers mean thicker wire.'],
      ['Conductor', 'Something that carries current, such as a copper wire.']
    ],
    cap: 'Some of the 120 V is lost in the long wires, so the load sees less.'
  },
  circuit: {
    idea: {
      kids: 'Electricity needs a complete loop. Break the loop anywhere and everything in that loop stops.',
      adults:
        'A source maintains a potential difference. Current flows only around a complete conducting path, delivering energy to the load.'
    },
    analogy:
      'Think of a bicycle chain. The chain already goes all the way around. When you pedal, the whole chain moves at once and carries your effort to the back wheel. Cut the chain and nothing moves.',
    myth: 'The lamp uses up the electricity, so less comes back to the battery.',
    truth:
      'The same current flows into the lamp and out of it. What the lamp takes is energy, which leaves as light and heat.',
    terms: [
      ['Voltage', 'The electrical push between two points, measured in volts.'],
      ['Current', 'The flow of electric charge, measured in amperes (amps).'],
      ['Load', 'The part that uses electrical energy, such as a lamp or a motor.']
    ],
    cap: 'Close the switch and current flows around the whole loop at once.'
  },
  ohm: {
    idea: {
      kids: 'More push makes more flow. More resistance makes less flow.',
      adults: 'For an ohmic resistor, current equals voltage divided by resistance: I = V ÷ R.'
    },
    analogy:
      'Think of a playground slide. A steeper slide (more voltage) makes you go faster. A rough, sticky slide (more resistance) slows you down.',
    myth: 'A battery or an outlet pushes out a fixed amount of current.',
    truth: 'A source sets the voltage. The current depends on what is connected: I = V ÷ R.',
    terms: [
      ['Resistance', 'How strongly a part opposes current, measured in ohms (Ω).'],
      ["Ohm's law", 'V = I × R, for parts whose resistance stays constant.'],
      ['Milliampere (mA)', 'One thousandth of an ampere.']
    ],
    cap: 'Three ways to write the same rule: V = I × R, I = V ÷ R, R = V ÷ I.'
  },
  networks: {
    idea: {
      kids: 'In series there is one path and everything shares it. In parallel each part gets its own path.',
      adults:
        'Series parts carry the same current and split the voltage. Parallel branches see the same voltage and split the current.'
    },
    analogy:
      'Think of checkout lanes. One lane for everyone is series, and the line moves slowly. Opening more lanes is parallel: more people get through at once, so the total flow goes up.',
    myth: 'Adding another resistor always reduces the current.',
    truth:
      'Only in series. Adding a branch in parallel gives current another path, so total resistance falls and total current rises.',
    terms: [
      ['Series', 'Parts connected end to end in a single path.'],
      ['Parallel', 'Parts connected across the same two points, each in its own branch.'],
      ['Equivalent resistance', 'The single resistance that would draw the same current as the whole group.']
    ],
    cap: 'Series: one path. Parallel: a path for each part.'
  },
  batteries: {
    idea: {
      kids: 'Batteries end to end add up their push. Batteries side by side last longer.',
      adults:
        'Series cells add voltage at the same capacity. Parallel cells add capacity at the same voltage. Energy is roughly volts × ampere-hours.'
    },
    analogy:
      'Think of water tanks. Stack one tank on top of another and the pressure at the bottom doubles: that is series. Put two tanks side by side and the pressure stays the same, but the water lasts twice as long: that is parallel.',
    myth: 'A bigger battery always has a higher voltage.',
    truth:
      'Voltage comes from the chemistry and the number of cells in series. Size mostly sets capacity: how long the battery can keep delivering current.',
    terms: [
      ['Cell', 'A single chemical unit that makes a voltage. A battery is one or more cells.'],
      ['Capacity', 'How much charge a battery can deliver, in ampere-hours (Ah).'],
      ['Watt-hour (Wh)', 'A unit of energy: one watt for one hour.']
    ],
    cap: 'Series adds voltage. Parallel adds running time.'
  },
  solar: {
    idea: {
      kids: 'A solar panel turns light into electricity. More direct sunlight means more power.',
      adults:
        'PV output scales with irradiance and with the cosine of the angle to the sun, and falls with heat and shade. An inverter turns the DC into AC.'
    },
    analogy:
      'Think of catching rain in a tray. Hold the tray flat under the rain and it fills fast. Tilt it, or stand under a tree, and you catch much less.',
    myth: 'Solar panels are only live when they are switched on.',
    truth:
      'A panel makes voltage whenever light falls on it. It cannot be switched off like a lamp, which is one reason only trained people work on solar systems.',
    terms: [
      ['Photovoltaic (PV)', 'Making electricity directly from light.'],
      ['Inverter', 'A device that converts DC into AC.'],
      ['Irradiance', 'How much sunlight power lands on each square meter.']
    ],
    cap: 'Sunlight makes DC in the panel. An inverter turns it into AC.'
  },
  power: {
    idea: {
      kids: 'Power is how fast energy is being used. Energy is the total used over time.',
      adults: 'P = V × I gives the rate in watts. Energy is power × time, in watt-hours or joules.'
    },
    analogy:
      'Think of a car trip. Speed tells how fast you are going right now. Distance is how far you went in total. Watts are like speed, and watt-hours are like distance.',
    myth: 'Kilowatts and kilowatt-hours are the same thing.',
    truth:
      'A kilowatt is a rate. A kilowatt-hour is an amount: one kilowatt used for one hour. The electric bill counts kilowatt-hours.',
    terms: [
      ['Power', 'The rate at which energy is transferred or converted.'],
      ['Watt (W)', 'The unit of power: one joule of energy each second.'],
      ['Kilowatt-hour (kWh)', 'The energy used by a 1,000 W load running for one hour.']
    ],
    cap: 'Power is a rate. Multiply it by time to get energy.'
  },
  meter: {
    idea: {
      kids: 'A meter shows what our eyes cannot see: how big the push is, how much is flowing, or how hard it is to flow.',
      adults:
        'Voltmeters connect across a part (parallel). Ammeters connect in line (series). Ohmmeters are used only on de-energized, isolated parts.'
    },
    analogy:
      'Think of checking a river. To measure the drop between two spots, you compare the height at both spots: that is voltage, measured across. To measure the flow, the water has to pass through your gauge: that is current, measured in line.',
    myth: 'You measure current the same way as voltage, by touching the probes across the part.',
    truth:
      'An ammeter has almost no resistance. Put it across a source and it acts like a short circuit. Current is measured in series, and real measurements are for trained people.',
    terms: [
      ['Voltmeter', 'Measures voltage. It connects across the part.'],
      ['Ammeter', 'Measures current. It connects in series so the current flows through it.'],
      ['Continuity', 'A check that a complete path exists, done with the power off.']
    ],
    cap: 'Voltmeter across the part. Ammeter in line with it.'
  },
  magnets: {
    idea: {
      kids: 'Electric current makes magnetism. Coil the wire around iron and you get a magnet you can turn on and off.',
      adults:
        'The field of a coil scales with ampere-turns, and an iron core multiplies it until the iron saturates.'
    },
    analogy:
      'Think of a rowing team. One rower helps a little. Line up many rowers pulling the same way and the boat really moves. Each loop of wire is a rower adding its pull to the same magnetic field.',
    myth: 'Only special magnet metals can make a magnetic field.',
    truth:
      'Any wire carrying current has a magnetic field around it. Coiling the wire and adding iron makes that field much stronger.',
    terms: [
      ['Electromagnet', 'A magnet made by current in a coil. It turns off when the current stops.'],
      ['Pole', 'One end of a magnet: north or south.'],
      ['Ampere-turns', 'Current multiplied by the number of loops. It sets the strength of a coil.']
    ],
    cap: 'Current in a coil around iron makes a magnet with a north and a south pole.'
  },
  led: {
    idea: {
      kids: 'An LED is a one-way street for electricity that glows when current goes the right way.',
      adults:
        'A diode conducts in the forward direction above its forward voltage. An LED needs its current limited, usually by a series resistor.'
    },
    analogy:
      'Think of a turnstile. It lets people through in one direction and locks in the other. A diode does that for current.',
    myth: 'An LED is a tiny light bulb, so it can connect straight to a battery either way round.',
    truth:
      'It lights in one direction only, and without something to limit the current it can overheat and fail in an instant.',
    terms: [
      ['Diode', 'A part that lets current pass mainly in one direction.'],
      ['Forward voltage', 'The voltage across a diode while it conducts: about 2 V for many red LEDs.'],
      ['Anode and cathode', 'The two ends of a diode. Current flows in at the anode and out at the cathode.']
    ],
    cap: 'Current passes one way through the LED. The resistor keeps it small.'
  },
  capacitor: {
    idea: {
      kids: 'A capacitor fills up with electrical energy, fast at first and then slower, like a bucket nearing the top.',
      adults:
        'A capacitor stores energy in an electric field. Through a resistor it charges along an exponential curve with time constant RC.'
    },
    analogy:
      'Think of filling a bucket from a tank through a narrow hose. At first the water pours in quickly. As the two levels get closer, the flow slows to a trickle. The resistor is the narrow hose.',
    myth: 'A capacitor is just a small battery.',
    truth:
      'A battery makes its energy from a chemical reaction and holds a fairly steady voltage. A capacitor only stores charge, so its voltage rises and falls as it fills and empties. It can still hold a dangerous charge after the power is off.',
    terms: [
      ['Capacitance', 'How much charge a capacitor stores for each volt, in farads (F).'],
      [
        'Time constant (RC)',
        'Resistance × capacitance. After one time constant a charging capacitor reaches about 63%.'
      ],
      ['Discharge', 'Releasing the energy stored in a capacitor.']
    ],
    cap: 'Charging is fast at first and then slows. After one RC it has reached about 63%.'
  },
  transistor: {
    idea: {
      kids: 'A transistor is a switch with no moving parts. A tiny signal tells it to turn a bigger current on or off.',
      adults:
        'In a MOSFET, gate-to-source voltage controls whether the channel conducts, so a small signal controls a much larger current.'
    },
    analogy:
      'Think of a water tap. A light twist of your fingers controls a strong flow of water. Your small effort does not supply the water; it only controls it.',
    myth: 'The small control signal is turned into the big current.',
    truth:
      'The big current comes from the power supply. The transistor only controls how much of it is allowed through.',
    terms: [
      ['Transistor', 'An electronic part that switches or controls current with no moving parts.'],
      ['Gate', 'The control terminal of a MOSFET.'],
      ['MOSFET', 'A common type of transistor controlled by the voltage on its gate.']
    ],
    cap: 'A small signal at the gate controls a larger current through the load.'
  },
  three: {
    idea: {
      kids: 'Three-phase power is three waves taking turns, so there is always one pushing hard.',
      adults:
        'Three equal voltages 120° apart sum to zero at every instant, deliver steady power, and can make a rotating magnetic field.'
    },
    analogy:
      'Think of three people pedaling one crank, spaced evenly around the turn. As one finishes a push, the next is already pushing, so the wheel turns smoothly.',
    myth: 'Three-phase is just three separate single-phase circuits.',
    truth:
      'The three voltages are locked 120° apart. That timing is what gives steady power and lets motors start and turn by themselves.',
    terms: [
      ['Phase', 'One of the alternating voltages in a system, or its timing compared with the others.'],
      ['120 degrees', 'One third of a cycle: the spacing between the three phases.'],
      ['Balanced', 'All three phases have equal size and equal spacing.']
    ],
    cap: 'Three waves, each one third of a cycle after the last.'
  },
  connections: {
    idea: {
      kids: 'Three coils can be joined in a Y shape or in a triangle. The shape changes which voltages you get.',
      adults:
        'A wye gives two voltages (line-to-line is √3 × line-to-neutral). A delta has no neutral point; its line voltage equals its winding voltage.'
    },
    analogy:
      'Think of three friends holding ropes. In a wye they all hold one shared knot in the middle. In a delta each friend holds the ends of two ropes, making a triangle with no middle.',
    myth: 'Wye and delta are different kinds of electricity.',
    truth:
      'They are two ways of connecting the same three windings. The connection sets how winding and line voltages and currents relate.',
    terms: [
      ['Wye (Y)', 'Three windings joined at one common point, which can serve as the neutral.'],
      ['Delta (Δ)', 'Three windings joined end to end in a triangle.'],
      ['Line voltage', 'The voltage between any two of the three line conductors.']
    ],
    cap: 'A wye has a center point. A delta is a closed triangle.'
  },
  voltages: {
    idea: {
      kids: 'Big buildings get three-phase power with two voltages in one system: a smaller one for lights and a bigger one for motors.',
      adults:
        'In a wye system, line-to-line voltage is √3 (about 1.73) times line-to-neutral: 120 V gives 208 V, and 277 V gives 480 V.'
    },
    analogy:
      'Think of a clock with hands at 12, 4 and 8. From the center to a tip is one hand length. From tip to tip is longer, but not double, because the hands are 120° apart. It works out to about 1.73 hand lengths.',
    myth: 'Two 120 V lines always make 240 V.',
    truth:
      'Only when they are exact opposites, as in a home. In a three-phase wye the lines are 120° apart, so two 120 V lines give 208 V.',
    terms: [
      ['Line-to-neutral', 'The voltage from one line conductor to the neutral point.'],
      ['Line-to-line', 'The voltage between two line conductors.'],
      ['208Y/120', 'A wye system with 208 V line-to-line and 120 V line-to-neutral.']
    ],
    cap: 'Center to line is 120 V. Line to line is 208 V, about 1.73 times more.'
  },
  pfactor: {
    idea: {
      kids: 'Power factor tells how much of the electricity flowing is doing useful work.',
      adults:
        'Power factor is real power ÷ apparent power. A low power factor means more current for the same useful watts.'
    },
    analogy:
      'Think of a glass of root beer. The liquid is the real power you wanted. The foam takes up room in the glass but does not quench your thirst. The full glass is the apparent power the wires have to carry.',
    myth: 'Reactive power is energy that gets used up and wasted.',
    truth:
      'Reactive power moves back and forth between the source and the load without being used up. Its cost is the extra current it puts on wires and transformers.',
    terms: [
      ['Real power (W)', 'Power that does work or makes heat.'],
      ['Apparent power (VA)', 'Voltage × current: what the supply has to carry.'],
      ['Reactive power (VAR)', 'Power that swings back and forth in magnetic and electric fields.']
    ],
    cap: 'Real and reactive power are the two legs. Apparent power is the long side.'
  },
  motors: {
    idea: {
      kids: 'A motor uses magnets made by electricity to pull a rotor around and around.',
      adults:
        'Three-phase stator currents make a magnetic field that rotates at synchronous speed, 120 × f ÷ poles. An induction rotor follows slightly slower.'
    },
    analogy:
      'Think of someone walking in a circle holding a carrot in front of a donkey. The donkey keeps following but never quite catches up. The rotor chases the rotating field the same way, and the small gap is called slip.',
    myth: "An induction motor's rotor turns at exactly the speed of the rotating field.",
    truth:
      'It has to turn a little slower. If it caught up, nothing would induce current in the rotor and it would make no torque.',
    terms: [
      ['Stator', 'The stationary part of a motor, which holds the windings.'],
      ['Rotor', 'The part of a motor that turns.'],
      ['Slip', 'How much slower the rotor turns than the rotating field, as a percentage.']
    ],
    cap: 'Three sets of coils take turns, so the magnetic field sweeps around.'
  },
  controls: {
    idea: {
      kids: 'A contactor is a big switch worked by a small electromagnet, so a small signal can turn a big machine on and off.',
      adults:
        "A contactor's coil closes its power contacts. Separate devices handle overload, short-circuit and ground-fault protection."
    },
    analogy:
      'Think of a doorbell button and a garage door opener. A light press sends a small signal, and a separate, stronger mechanism does the heavy lifting.',
    myth: 'Pressing stop makes a machine safe to work on.',
    truth:
      'A stop button only changes a control signal. Power is still present at the equipment. Making it safe takes proper isolation and lockout by trained people.',
    terms: [
      ['Contactor', 'An electrically operated switch for power circuits.'],
      ['Coil', "The electromagnet that moves a contactor's contacts."],
      ['Overload relay', 'A device that stops a motor if it draws too much current for too long.']
    ],
    cap: 'A small coil current closes contacts that carry the large motor current.'
  },
  plc: {
    idea: {
      kids: 'A PLC is a computer brain for machines. Over and over it looks at its inputs, decides, and then sets its outputs.',
      adults:
        'A PLC repeats a scan: read inputs, execute the program, write outputs. Series contacts are AND; parallel branches are OR.'
    },
    analogy:
      'Think of a turn in a board game: look at the board, decide your move, move your piece, then do it again. A PLC takes that same turn many times every second.',
    myth: 'A PLC output changes the instant its input changes.',
    truth:
      'In the simple scan model, inputs are read at one point and outputs are written at another, so a change takes effect on a later step of the scan.',
    terms: [
      ['PLC', 'Programmable logic controller: an industrial computer that runs machines.'],
      ['Scan', 'One pass of reading inputs, running the program, and writing outputs.'],
      ['Ladder logic', 'A way of drawing PLC programs as rungs of contacts and coils.']
    ],
    cap: 'The scan repeats: read, decide, write.'
  },
  seal: {
    idea: {
      kids: 'A seal-in is how a machine remembers. Tap START once and it holds itself on until STOP breaks the loop.',
      adults:
        'A contact from the output, placed in parallel with START, keeps the rung true after START is released. A normally closed STOP in series breaks it.'
    },
    analogy:
      'Think of a door with a latch. One push closes it and the latch holds it; you do not have to keep pushing. Pressing STOP is lifting the latch.',
    myth: 'You have to keep holding START for the motor to keep running.',
    truth:
      "The motor's own contact takes over as soon as the output turns on. START only has to be pressed briefly.",
    terms: [
      ['Seal-in', 'A contact that keeps its own coil energized after the start signal is gone.'],
      ['Normally open (NO)', 'A contact that is open until it is operated.'],
      ['Normally closed (NC)', 'A contact that is closed until it is operated.']
    ],
    cap: 'START turns the coil on. The MOTOR contact beside START keeps it on.'
  },
  counters: {
    idea: {
      kids: 'A PLC counter adds one each time something new arrives, and acts when it reaches the number you set.',
      adults:
        'A CTU counts false-to-true transitions. At the preset its done bit turns on, and a reset clears it.'
    },
    analogy:
      'Think of the counter on a turnstile. It clicks once as each person goes through, not over and over while someone stands in it.',
    myth: 'The counter keeps adding for as long as the sensor stays on.',
    truth:
      'It counts the change from off to on. The sensor has to turn off and on again before the next count.',
    terms: [
      ['Preset (PRE)', 'The target count.'],
      ['Accumulated value (ACC)', 'The count so far.'],
      ['Done bit (DN)', 'A signal that turns on when the count reaches the preset.']
    ],
    cap: 'Each new box makes one off-to-on change, so the count goes up by one.'
  },
  faults: {
    idea: {
      kids: 'Troubleshooting is detective work: collect clues, make a guess, and test one thing at a time.',
      adults:
        'Start from the symptom and how the system should work, form a hypothesis, and test it. A good diagnosis explains every observation.'
    },
    analogy:
      'Think of a doctor. They do not guess from one symptom. They ask questions, form an idea, run a test, and check whether the result fits everything they know.',
    myth: 'Good troubleshooters swap parts until the problem goes away.',
    truth:
      'Swapping parts at random can hide the real cause or add new faults. Gather evidence first, then change one thing at a time.',
    terms: [
      ['Symptom', 'What you can observe going wrong.'],
      ['Hypothesis', 'A possible cause that you can test.'],
      ['Open circuit', 'A break in the path, so no current flows.']
    ],
    cap: 'Clue, idea, test. Repeat until one explanation fits every clue.'
  }
};

// One line about each unit, shown above its lessons. Keys are the lesson `group` names.
const UNIT_INFO = {
  'Start here': ['shield', 'Read this first. It takes two minutes.'],
  'Single-phase first': ['wave', 'The power in a home: where it comes from and how it is kept safe.'],
  Foundations: ['loop', 'Voltage, current, resistance and power: the ideas everything else is built on.'],
  Electronics: ['chip', 'Small parts that steer, store and switch electricity.'],
  'Three-phase systems': ['tri', 'The power that runs big buildings and factories.'],
  'Controls and automation': ['gear', 'Motors, contactors and the PLCs that tell machines what to do.'],
  Troubleshooting: ['search', 'Put it all together and think like a detective.']
};

// A three-step guide for every lab: do something, notice something, explain it.
const LAB_GUIDES = {
  circuit: [
    'Before you touch anything, predict: will the lamp light while the switch is open?',
    'Close the switch and watch the lamp and the readout. Then open it again.',
    'Say why in your own words: what did closing the switch change about the path?'
  ],
  parallel: [
    "Start with two bulbs. Predict what happens to bulb 2 when you open bulb 1's switch.",
    'Try it. Then add a third bulb and watch the battery current in the readout.',
    'Explain why each bulb keeps its brightness. Last, try the bare wire and read the warning.'
  ],
  battery: [
    'Read the pack voltage and the run time for the starting pack.',
    'Add cells in series, then add strings in parallel. Which number does each one change?',
    'Build a pack near 12 V that runs the 6 W light for 4 hours or more.'
  ],
  solar: [
    'Set the sunlight to its highest and the angle to 0°. Read the output.',
    'Tilt the panel away from the sun a little at a time. Does the output fall evenly, or faster and faster?',
    'Add shade. Then decide which of the three sliders matters most for reaching 300 W.'
  ],
  meter: [
    'Choose Voltage and connect across R1. Predict the reading first: 6 V is shared by 100 Ω and 200 Ω.',
    'Switch to Current and choose In series. Then try Current across the source and read the warning.',
    'Turn the circuit power off and measure Resistance. Explain why the power has to be off.'
  ],
  builder: [
    'Put a bulb in one empty gap and a wire in the other. Does the bulb light?',
    'Add a second bulb or a resistor. What happens to the brightness and the current?',
    'Finish the four challenges under the picture. Which one gave a warning, and why?'
  ],
  split: [
    'Slide the angle to 90°. Read Hot 1 and Hot 2.',
    'Keep sliding. Whenever Hot 1 is positive, Hot 2 is negative by the same amount.',
    'Explain why the voltage between the hots is always twice Hot 1.'
  ],
  ground: [
    'Leave the ground connected and read what the fault current does to the breaker.',
    'Disconnect the ground, then tick "A person touches the case". Read the result carefully.',
    'Turn on GFCI protection and compare. Explain what each kind of protection does.'
  ],
  fuse: [
    'Turn on appliances one at a time and watch the total current.',
    'Find a combination that opens the circuit. Did it open at once or after a while?',
    'Try the damaged cord. Explain why the protection reacts so differently.'
  ],
  vdrop: [
    'Read the voltage drop for the starting setup.',
    'Make the run longer, then pick a thicker wire (a smaller AWG number). Watch the percent drop.',
    'Find the thinnest wire that keeps a 16 A load at 150 ft under 3%.'
  ],
  transformer: [
    'Predict the secondary voltage for 500 primary turns and 100 secondary turns on 120 V.',
    'Change the turns until the secondary reads 24 V. Compare the current on each side.',
    'Explain why the side with the lower voltage has the higher current.'
  ],
  ohm: [
    'Predict the current at 6 V and 500 Ω, then check the readout.',
    'Hold the voltage and raise the resistance. Then hold the resistance and raise the voltage.',
    'Hit exactly 20 mA in two different ways.'
  ],
  network: [
    'Set both resistors to 100 Ω in series and read the source current.',
    'Switch to parallel without changing the resistors. What happened to the current?',
    'Explain why the parallel connection draws more from the source.'
  ],
  led: [
    'Read the LED current with forward polarity ticked.',
    'Untick Forward polarity. What happens? Tick it again and slide the resistor.',
    'Find the resistor that gives exactly 10 mA, and explain where the other 2 V went.'
  ],
  capacitor: [
    'Slide the time slowly up from 0 and watch how fast the bar fills at the start.',
    'Press "Jump to one time constant" and read the percentage.',
    'Raise the resistance. Explain what happens to the charging time.'
  ],
  magnet: [
    'Raise the current with no iron core and count the paper clips.',
    'Tick the iron core. Then try more turns in place of more current.',
    'Lift all 20 clips with as little current as you can. Then reverse the current: what changes?'
  ],
  phase: [
    'Stay on single-phase and slide the angle through one full cycle.',
    'Switch to three-phase. Stop anywhere and add up the three values in the readout.',
    'Explain why the three always add up to zero.'
  ],
  volts: [
    'Choose 208Y/120 V and slide the angle until the thick A-to-B line is at its peak.',
    'Compare that peak with the peak of a single phase.',
    'Switch to 480Y/277 V. Is the ratio between the two voltages the same?'
  ],
  pf: [
    'Read the current at a power factor of 0.7.',
    'Raise the power factor toward 1 without changing the real power.',
    'Explain why the current falls even though the useful watts stay the same.'
  ],
  motor: [
    'Slide the angle and watch the white arrow. Does its length change?',
    'Swap two phases and slide again. Which way does the arrow turn now?',
    'Change the poles and the frequency. Work out the synchronous speed before you read it.'
  ],
  plc: [
    'Tick both inputs, then press the step button three times: Read, Execute, Write.',
    'Untick an input straight after a Read. Predict when the conveyor will stop.',
    'Step through and check. Explain why the output did not change at once.'
  ],
  logic: [
    'Hold START A and run one scan at a time. Count the scans until the output turns on.',
    'Release A and hold B. Then hold STOP.',
    'Describe the rung in words using OR, AND and NOT.'
  ],
  counter: [
    'Block the sensor, run a scan, then clear it and run another scan.',
    'Leave the sensor blocked and run several scans. Does the count keep climbing?',
    'Fill a carton, then explain what the counter is really counting.'
  ],
  ladder: [
    'Hold START and run one scan. Is the motor on?',
    'Release START and run another scan. Is it still on?',
    'Hold STOP and scan. Then explain what kept the motor running in step 2.'
  ],
  fault: [
    'Read the case slowly. What is the symptom?',
    'Rule out any answer that leaves a clue unexplained.',
    'Pick the diagnosis, then read why it fits.'
  ],
  'game-conduct': [
    'Read the item in the box. Does electric current pass through it easily?',
    'Choose Conductor or Insulator. Read the reason, even when you are right.',
    'Answers in a row build a streak. Ten correct earns three stars.'
  ],
  'game-symbols': [
    'Every card hides a circuit symbol or a name. Turn over two cards.',
    'A symbol and its name make a pair and stay face up. Remember where the others were.',
    'Find all six pairs in as few turns as you can. Eight turns or fewer earns three stars.'
  ],
  'game-safe': [
    'Read what the person is doing.',
    'Decide: safe or unsafe? Then read the reason.',
    'Eight correct earns three stars. Tell someone at home one thing you learned.'
  ],
  'game-ohm': [
    'Read the question. On the Adults side, work it out with V = I × R before you look at the answers.',
    'Pick an answer and read the working.',
    'Eight questions. A streak of right answers means the rule has stuck.'
  ],
  'game-breaker': [
    'This circuit can carry 15 A. Each appliance shows the current it draws.',
    'Switch on as many as you can without going over, then press Lock it in.',
    'The closer you get to the best possible load without tripping, the more points you score.'
  ],
  'game-logic': [
    'Look at the rung. Contacts in a row are AND. Contacts stacked up are OR. NC contacts pass when their input is OFF.',
    'Trace a path from the left rail to the coil. Is there an unbroken way through?',
    'Answer ON or OFF, then read the reason.'
  ]
};

if (typeof module !== 'undefined') module.exports = { LESSON_EXTRAS, UNIT_INFO, LAB_GUIDES };
