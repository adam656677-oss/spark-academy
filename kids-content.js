// Kids view: simpler steps and examples for every lesson, and a short tip shown at the
// top of every lab. Adults keep the original steps and examples. Kid question banks are
// in kids-questions.js. tests-all.cjs checks that every lesson and lab is covered.
const KIDS_TEXT = {
  safety: {
    steps: [
      'Look for danger signs: broken cords, bare wires, sparks, smoke, or a burning smell.',
      'Stay back. Do not touch the thing, or a person who is still touching it.',
      'Get a grown-up right away. In an emergency, they call for help.',
      'Do all your experimenting here, in the pretend lab. It is safe to make mistakes here.'
    ],
    example:
      'You see a lamp cord with the plastic cracked and copper showing. The safe move: leave it alone, keep pets and little kids away, and tell an adult.'
  },
  single: {
    steps: [
      'The power from a wall outlet is called AC. It keeps switching direction.',
      'If you drew it on a graph, it would look like a smooth wave going up and down.',
      'One trip up and back down is called a cycle.',
      'In the US the wave does 60 cycles every second. That is called 60 hertz.'
    ],
    example:
      'Your heart beats about once a second. The electricity in your house wiggles back and forth 60 times in that same second. It is far too fast to see.'
  },
  split: {
    steps: [
      'A transformer on a pole or a box outside sends power to the house.',
      'Three wires come in: two "hot" wires and one "neutral" wire.',
      'A hot wire and the neutral give 120 volts for lamps, TVs, and phone chargers.',
      'Both hot wires together give 240 volts for big things like dryers and ovens.'
    ],
    example:
      'Your phone charger uses the 120 volt kind. The clothes dryer uses the 240 volt kind, so it gets a bigger, different-shaped outlet.'
  },
  transformer: {
    steps: [
      'A transformer has two coils of wire wrapped around a piece of iron.',
      'Changing electricity in the first coil makes a changing magnet in the iron.',
      'That changing magnet makes electricity in the second coil, without the coils touching.',
      'More loops on the second coil means more voltage. Fewer loops means less.'
    ],
    example:
      'A phone charger has a tiny transformer inside. It takes the big push from the wall and turns it into the small push your phone needs.'
  },
  ground: {
    steps: [
      'Electricity normally goes out on one wire and comes back on another.',
      'If a broken wire touches the metal outside of a machine, the metal can become dangerous.',
      'A ground wire gives that electricity an easy path back, so the breaker turns the power off fast.',
      'Without a ground wire, a person touching the metal could become the path. That is a shock.'
    ],
    example:
      'Many plugs have a third, round prong. That is the ground. Never break it off or use a plug that is missing it.'
  },
  fuses: {
    steps: [
      'Each thing you turn on adds to how much electricity flows in the wire.',
      'Wires can only carry so much before they get too hot.',
      'If there is too much, the fuse melts or the breaker flips off and stops the flow.',
      'A grown-up fixes the problem first, then resets the breaker or puts in the same size fuse.'
    ],
    example:
      'Running a hair dryer and a microwave on the same circuit can be too much. The breaker clicks off. That is it doing its job, not breaking.'
  },
  vdrop: {
    steps: [
      'Even good wires push back on electricity a tiny bit.',
      'The longer the wire, the more it pushes back.',
      'Some of the push gets used up in the wire and turns into heat.',
      'Thicker wire pushes back less, so more push reaches the lamp.'
    ],
    example:
      'Plug a lamp into a very long, skinny extension cord and it may look a little dimmer than plugging it in close by.'
  },
  circuit: {
    steps: [
      'A battery gives a push to the electricity.',
      'Wires make a path, like a race track, from the battery to the lamp and back.',
      'The path has to be a complete loop, with no gaps.',
      'A switch opens a gap to stop the flow, or closes it so the lamp lights.'
    ],
    example:
      'A flashlight is a circuit: batteries, a switch, a bulb, and metal strips that make a loop. Press the button and the loop is complete.'
  },
  ohm: {
    steps: [
      'Voltage is the push. Current is how much electricity flows.',
      'Resistance is how hard it is for electricity to get through.',
      'More push means more flow.',
      'More resistance means less flow.'
    ],
    example:
      'Think of a garden hose. Turning the tap up is more push. Squeezing the hose is more resistance, so less water comes out.'
  },
  networks: {
    steps: [
      'In a series circuit there is just one path, so everything is in a line.',
      'If one bulb in a series line goes out, they all go out.',
      'In a parallel circuit each thing has its own path back to the battery.',
      'If one bulb in parallel goes out, the others stay on.'
    ],
    example:
      'The lights in your house are in parallel. That is why you can turn off the kitchen light and the bedroom light stays on.'
  },
  batteries: {
    steps: [
      'A battery stores energy in chemicals inside it.',
      'When the circuit is complete, the chemicals push electricity around it.',
      'Batteries lined up end to end (series) give a bigger push.',
      'Batteries side by side (parallel) give the same push but last longer.'
    ],
    example:
      'A TV remote often uses two AA batteries end to end. Each gives 1.5 volts, so together they give 3 volts.'
  },
  solar: {
    steps: [
      'Sunlight is made of tiny bits of energy.',
      'When sunlight hits a solar panel, it knocks electricity loose inside.',
      'More sunlight makes more electricity.',
      'Shade, clouds, or pointing away from the sun make less.'
    ],
    example:
      'A solar calculator has a little dark strip. Cover it with your finger and the calculator may fade out.'
  },
  power: {
    steps: [
      'Power is how fast something uses energy.',
      'Power is measured in watts.',
      'Energy is how much gets used over time.',
      'A light left on for a long time uses more energy than one switched off quickly.'
    ],
    example:
      'A 10 watt light left on for 3 hours uses 30 watt-hours of energy. Switching it off when you leave the room saves energy.'
  },
  meter: {
    steps: [
      'A meter is a tool that measures electricity.',
      'One setting measures the push (volts).',
      'Another measures how much is flowing (amps).',
      'Another measures how hard it is to flow (ohms). Only trained adults use meters on real wiring.'
    ],
    example:
      'In the virtual meter lab you can measure a pretend battery safely. Electricians use real meters with special safety ratings.'
  },
  magnets: {
    steps: [
      'Every magnet has a north end and a south end.',
      'Opposite ends pull together. Matching ends push apart.',
      'Electricity flowing in a wire makes a magnet too.',
      'Wrap the wire in a coil around iron and you get a strong electromagnet you can switch on and off.'
    ],
    example:
      'Junkyards use giant electromagnets to lift old cars. Switch the electricity off and the car drops.'
  },
  led: {
    steps: [
      'An LED is a tiny light made from special material.',
      'It only lets electricity through one way.',
      'Put it in backward and it stays dark.',
      'It needs a helper called a resistor so too much electricity does not burn it out.'
    ],
    example:
      'The little glowing light on a TV or charger is often an LED. LEDs use much less energy than old light bulbs.'
  },
  capacitor: {
    steps: [
      'A capacitor stores a little bit of electricity, like a tiny bucket.',
      'It fills up quickly at first, then more slowly.',
      'When it is full, it can let the electricity out again.',
      'Big ones can stay charged after you unplug them, so never open electronics.'
    ],
    example:
      'A camera flash uses a capacitor. It fills up for a few seconds, then lets it all out at once for a bright flash.'
  },
  transistor: {
    steps: [
      'A transistor is a tiny switch with no moving parts.',
      'A small signal tells it to turn on or off.',
      'When it is on, a bigger flow of electricity can pass through.',
      'Computers and phones use billions of them to think.'
    ],
    example:
      'When you press a key on a keyboard, a tiny signal goes to transistors that switch on and tell the computer which key you pressed.'
  },
  three: {
    steps: [
      'Big buildings and factories often get three-phase power.',
      'That means three waves of electricity instead of one.',
      'The waves take turns, like three friends pushing a merry-go-round one after another.',
      'Taking turns gives a smooth, steady push that big motors love.'
    ],
    example:
      'Pedaling a bike with one leg is bumpy. Three people taking turns pushing a merry-go-round keeps it turning smoothly. That is the idea of three-phase power.'
  },
  connections: {
    steps: [
      'Three-phase equipment has three coils of wire.',
      'You can join the coils in a Y shape, called wye.',
      'Or in a triangle shape, called delta.',
      'The shape changes the voltages you get. Electricians choose the right one.'
    ],
    example:
      'Draw a Y and a triangle on paper. Those two shapes are how electricians picture the two ways of connecting three coils.'
  },
  voltages: {
    steps: [
      'Schools, stores, and factories often use three-phase power.',
      'Some buildings use a 208 volt system, and bigger ones often use 480 volts.',
      'Lights can use the smaller voltage, and big motors use the bigger one.',
      'Higher voltage is more dangerous, so only trained electricians work on it.'
    ],
    example:
      'The lights in a big store may run on 277 volts, much more than the 120 volts at home. That is why electrical rooms are locked.'
  },
  pfactor: {
    steps: [
      'Some machines, like motors, do not use electricity in a perfectly straight line.',
      'Part of the electricity does useful work.',
      'Part of it just sloshes back and forth.',
      'Power factor tells how much is useful. Closer to 1 is better.'
    ],
    example:
      'Pull a wagon with the rope straight ahead and all your pull moves it. Pull at an angle and some of your pull is wasted going sideways.'
  },
  motors: {
    steps: [
      'A motor turns electricity into spinning.',
      'Inside are coils of wire that become electromagnets.',
      'The magnets push and pull on the part in the middle.',
      'That makes it spin, which can turn fans, pumps, and wheels.'
    ],
    example:
      'Fans, washing machines, and electric cars all use motors. The faster the magnets take turns, the faster the motor can spin.'
  },
  controls: {
    steps: [
      'A contactor is a big switch moved by an electromagnet.',
      'A small control signal turns the electromagnet on.',
      'The magnet pulls the big switch closed so a machine can run.',
      'Pressing stop turns the machine off, but it does not make it safe to touch inside.'
    ],
    example:
      'When a big air conditioner turns on outside, you may hear a loud click. That is the contactor closing.'
  },
  plc: {
    steps: [
      'A PLC is a small computer that runs machines.',
      'First it reads its inputs, like buttons and sensors.',
      'Then it follows its program to decide what to do.',
      'Then it turns outputs on or off, like motors and lights. It does this over and over, very fast.'
    ],
    example:
      'A PLC on a conveyor reads: is the start button on, and is a box there? If both are yes, it turns the conveyor motor on.'
  },
  seal: {
    steps: [
      'You press START, and the PLC turns the motor on.',
      'The PLC remembers the motor is on.',
      'So when you let go of START, the motor keeps running.',
      'Pressing STOP makes the PLC forget, and the motor stops.'
    ],
    example:
      'It is like a light that you tap once to turn on and it stays on, instead of having to hold the button the whole time.'
  },
  counters: {
    steps: [
      'A sensor sees each box go by on the conveyor.',
      'The PLC adds one to its count for each box.',
      'A box that stops in front of the sensor only counts once.',
      'When the count reaches the number you chose, the PLC does a job, then starts counting again.'
    ],
    example:
      'Six boxes fit in a carton. After the sixth box, the PLC pushes the full carton away and starts counting from zero.'
  },
  faults: {
    steps: [
      'Look at the clues: what is working and what is not?',
      'Think of one reason that would explain all the clues.',
      'Test that one idea in the pretend lab.',
      'If it was not right, try the next idea. Real broken equipment is for trained adults only.'
    ],
    example:
      'The lamp is off. The battery is good and the switch is open. The best guess is the open switch, not a broken battery.'
  }
};

// One short line shown above each lab in the Kids view.
const KIDS_LAB_TIPS = {
  circuit: 'Close the switch to make a complete loop. Does the lamp light?',
  split: 'Slide the angle and watch the two hot waves. When one goes up, the other goes down.',
  ohm: 'Change the push (volts) and the squeeze (ohms). Can you hit exactly 20 mA?',
  network: 'Try series, then parallel. Which way lets more electricity flow?',
  led: 'Flip the LED around. Which way does it light?',
  capacitor: 'Slide the time and watch the capacitor fill up like a bucket.',
  phase: 'Switch to three-phase and watch three waves take turns.',
  plc: 'Press the step button to watch the PLC read, think, and act.',
  fault: 'Be a detective! Pick the answer that explains all the clues.',
  builder: 'Pick parts for each spot. Can you light the bulb? Can you make it dim?',
  meter: 'Practice with a pretend meter. Real meters are only for trained adults.',
  parallel: 'Give each bulb its own path. Turn one off. Do the others stay on?',
  transformer: 'Change the number of loops on each coil and watch the voltage change.',
  ground: 'Turn the ground wire on and off. See how it keeps the metal case safe.',
  volts: 'Pick 208 or 480 and find where the line-to-line wave is highest.',
  motor: 'Watch the three coils take turns and spin the magnetic field.',
  ladder: 'Press START, then let go. Does the motor keep running?',
  logic: 'Either START button can start it. Run a few scans to finish the timer.',
  'game-conduct': 'Does electricity flow easily through it, or not?',
  'game-symbols': 'Flip two cards. Does the little picture match the name?',
  'game-safe': 'Safe or unsafe? Think before you tap!',
  'game-ohm': 'More push means more flow. More resistance means less flow.',
  'game-breaker': 'Add up the amps. Stay at 15 or under, or the breaker clicks off!',
  'game-logic': 'Follow the path with your finger. Can you get from the left side to the coil?',
  battery: 'Line batteries up end to end for more push, or side by side to last longer.',
  solar: 'Give the panel more sun, point it at the sun, and keep the shade away.',
  magnet: 'Add loops, add current, or put iron inside. How many paper clips can you lift?',
  fuse: 'Turn on appliances one at a time. How many can run before the breaker clicks off?',
  vdrop: 'Make the wire longer. Then make it thicker. Which helps the lamp more?',
  pf: 'Raise the power factor toward 1 and watch the current go down.',
  counter: 'Block and clear the sensor once for each box. Fill the carton!'
};

if (typeof module !== 'undefined') module.exports = { KIDS_TEXT, KIDS_LAB_TIPS };
