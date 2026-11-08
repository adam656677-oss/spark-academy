// Kids question banks: six per lesson, in plain words. Each row is
// [question, [choices], index of the right choice, why]. Answers are shuffled when shown.
const KPOOLS_RAW = {
  safety: [
    [
      'You see a cord with bare copper showing. What do you do?',
      ['Stay away and tell a grown-up', 'Wrap it in a wet towel', 'Plug it in to test it'],
      0,
      'Damaged cords can shock you. Leave it and tell an adult.'
    ],
    [
      'Where is it OK to experiment with electricity?',
      ['In the pretend lab on this website', 'Inside a wall outlet', 'Inside a breaker panel'],
      0,
      'The virtual lab is safe. Real outlets and panels are not.'
    ],
    [
      'Someone is stuck touching a live wire. What should you do?',
      ['Do not touch them; get an adult and call for help', 'Grab their hand and pull', 'Pour water on them'],
      0,
      'You could get shocked too. Stay back and get help.'
    ],
    [
      'Does finishing this course make you an electrician?',
      ['No', 'Yes', 'Only on weekends'],
      0,
      'Electricians train for years. This course is just a start.'
    ],
    [
      'A machine stopped. Is it safe to stick your hand inside?',
      ['No, it may still have power', 'Yes, stopped means safe', 'Yes, if it is quiet'],
      0,
      'Stopped is not the same as safe.'
    ],
    [
      'What smell can mean an electrical problem?',
      ['A burning or hot plastic smell', 'Fresh cookies', 'Flowers'],
      0,
      'A burning smell is a warning sign. Tell an adult.'
    ]
  ],
  single: [
    [
      'What kind of electricity comes from a wall outlet?',
      ['AC, which keeps switching direction', 'Battery power', 'Static from a balloon'],
      0,
      'Outlets give AC, which goes back and forth.'
    ],
    [
      'What shape is the AC wave on a graph?',
      ['A smooth up-and-down wave', 'A straight flat line', 'A circle'],
      0,
      'AC looks like a smooth wave.'
    ],
    [
      'How many times a second does US electricity go back and forth?',
      ['60', '1', '1,000,000'],
      0,
      'It does 60 cycles every second: 60 hertz.'
    ],
    [
      'What is one full trip up and back down called?',
      ['A cycle', 'A volt', 'A switch'],
      0,
      'One full wave is a cycle.'
    ],
    [
      'What does hertz measure?',
      ['How many cycles happen each second', 'How heavy a wire is', 'How bright a lamp is'],
      0,
      'Hertz counts cycles per second.'
    ],
    [
      'Can you see the electricity wiggling in a lamp cord?',
      ['No, it is far too fast and invisible', 'Yes, it glows blue', 'Only in the dark'],
      0,
      'Electricity in wires is invisible.'
    ]
  ],
  split: [
    ['How many hot wires come into most US homes?', ['Two', 'Ten', 'None'], 0, 'Two hots and a neutral.'],
    [
      'Which voltage does a phone charger use?',
      ['120 volts', '240 volts', '480 volts'],
      0,
      'Small things use 120 volts.'
    ],
    [
      'Which of these usually uses 240 volts?',
      ['A clothes dryer', 'A night light', 'A phone charger'],
      0,
      'Big appliances use both hots for 240 volts.'
    ],
    [
      'What is the third wire with the two hots called?',
      ['Neutral', 'Rubber', 'Antenna'],
      0,
      'The neutral is the center wire.'
    ],
    [
      'Where does a house get its power from?',
      ['A transformer outside', 'A big battery in the attic', 'The TV'],
      0,
      'A transformer on a pole or a box outside feeds the house.'
    ],
    [
      'Why does a dryer have a different outlet?',
      ['It uses the bigger 240 volts', 'It is just for looks', 'It uses no electricity'],
      0,
      'Different outlets stop the wrong things being plugged in.'
    ]
  ],
  transformer: [
    [
      'What is inside a transformer?',
      ['Two coils of wire around iron', 'Water and sand', 'A tiny engine'],
      0,
      'Two coils and an iron core.'
    ],
    [
      'Do the two coils in a transformer touch each other?',
      ['No, a changing magnet links them', 'Yes, they are glued together', 'Only on Tuesdays'],
      0,
      'The changing magnetic field passes energy across.'
    ],
    [
      'More loops on the second coil means…',
      ['More voltage', 'Less voltage', 'No change'],
      0,
      'More loops on the output coil steps the voltage up.'
    ],
    [
      'Does a transformer work with steady battery power?',
      ['No, it needs changing electricity', 'Yes, best with batteries', 'Only with AA batteries'],
      0,
      'Transformers need AC.'
    ],
    [
      'What does a phone charger transformer do?',
      ['Makes the wall voltage much smaller', 'Makes it bigger', 'Stores the electricity'],
      0,
      'It steps the voltage down for the phone.'
    ],
    [
      'Where can you often see big transformers?',
      ['On utility poles or in green boxes outside', 'In your sock drawer', 'In a fish tank'],
      0,
      'Utility transformers sit on poles or pads.'
    ]
  ],
  ground: [
    [
      'What is the round third prong on some plugs for?',
      ['Ground, a safety path', 'Decoration', 'Making it louder'],
      0,
      'The ground prong is a safety path.'
    ],
    [
      'Is it OK to break off the third prong to fit an old outlet?',
      ['No, that removes the safety path', 'Yes, always', 'Yes, if it is wobbly'],
      0,
      'Never remove the ground prong.'
    ],
    [
      'If a broken wire touches a metal case, what does the ground wire do?',
      ['Gives the electricity an easy path so the breaker turns off', 'Makes the case glow', 'Nothing'],
      0,
      'The big flow trips the breaker fast.'
    ],
    [
      'What can happen if there is no ground wire?',
      ['A person could become the path and get shocked', 'The machine runs faster', 'It saves money'],
      0,
      'You never want to be the path.'
    ],
    [
      'Which special outlet turns off fast if electricity leaks through a person?',
      ['A GFCI outlet', 'A USB port', 'A light switch'],
      0,
      'GFCIs trip on tiny leaks.'
    ],
    [
      'Where do you often find GFCI outlets?',
      ['Kitchens, bathrooms, and outside', 'Inside the fridge', 'In the car tires'],
      0,
      'GFCIs go where water is nearby.'
    ]
  ],
  fuses: [
    [
      'What does a circuit breaker do when there is too much electricity?',
      ['Flips off to stop it', 'Makes more electricity', 'Plays music'],
      0,
      'It switches off to protect the wires.'
    ],
    [
      'What happens inside a fuse when there is too much electricity?',
      ['A tiny wire melts', 'It grows bigger', 'It turns into a magnet'],
      0,
      'The thin metal melts and breaks the path.'
    ],
    [
      'Who should reset a breaker?',
      ['A grown-up, after the problem is fixed', 'A pet', 'Nobody ever'],
      0,
      'An adult resets it after fixing the cause.'
    ],
    [
      'What do fuses and breakers mainly protect?',
      ['The wires from getting too hot', 'The paint on the walls', 'The TV picture'],
      0,
      'They keep wires from overheating.'
    ],
    [
      'Lots of things are plugged into one outlet and the breaker clicks off. Why?',
      ['Too much electricity was flowing', 'The outlet was lonely', 'It was bedtime'],
      0,
      'Too many things on one circuit can overload it.'
    ],
    [
      'Is it OK to put a bigger fuse in so it stops blowing?',
      ['No, the wires could overheat', 'Yes, always', 'Yes, if it is shiny'],
      0,
      'The size is chosen to protect the wire.'
    ]
  ],
  vdrop: [
    [
      'What happens to some of the push in a very long wire?',
      ['It gets used up as heat in the wire', 'It doubles', 'It turns into light in the wire'],
      0,
      'Long wires use up some push as heat.'
    ],
    [
      'Which wire pushes back less?',
      ['A thick wire', 'A thin wire', 'A painted wire'],
      0,
      'Thicker wire has less resistance.'
    ],
    [
      'A lamp on a very long skinny cord may look…',
      ['A little dimmer', 'Purple', 'Twice as bright'],
      0,
      'Less push reaches the lamp.'
    ],
    [
      'Making a wire longer makes it push back…',
      ['More', 'Less', 'The same'],
      0,
      'Longer wire has more resistance.'
    ],
    [
      'Why can long extension cords get warm?',
      ['Electricity turns into heat in the wire', 'They are in the sun', 'They are magic'],
      0,
      'Resistance in the wire makes heat.'
    ],
    [
      'How can you get more push to a faraway lamp?',
      ['Use a thicker or shorter wire', 'Use a longer thinner wire', 'Paint the wire'],
      0,
      'Shorter or thicker wire loses less.'
    ]
  ],
  circuit: [
    [
      'What does a lamp need to light up?',
      ['A complete loop for electricity', 'A loop with a gap', 'Only one wire'],
      0,
      'Electricity needs a complete path.'
    ],
    [
      'What gives the push in a flashlight?',
      ['The batteries', 'The plastic case', 'The glass'],
      0,
      'Batteries provide the push.'
    ],
    [
      'What does opening a switch do?',
      ['Makes a gap so the light goes out', 'Makes the light brighter', 'Adds more batteries'],
      0,
      'An open switch breaks the loop.'
    ],
    [
      'What is a circuit?',
      ['A complete path for electricity', 'A kind of battery', 'A type of light bulb'],
      0,
      'A circuit is a loop electricity can follow.'
    ],
    [
      'What do wires do in a circuit?',
      ['Make a path for electricity', 'Store all the electricity', 'Make sound'],
      0,
      'Wires are the path.'
    ],
    [
      'Does a lamp use up the electricity inside the wires?',
      [
        'No, it uses the energy, and the electricity keeps flowing around',
        'Yes, the wires go empty',
        'Only on cold days'
      ],
      0,
      'The lamp turns energy into light; the charges keep going around.'
    ]
  ],
  ohm: [
    ['More push (voltage) means…', ['More flow', 'Less flow', 'No flow'], 0, 'More push makes more current.'],
    ['More resistance means…', ['Less flow', 'More flow', 'More push'], 0, 'Resistance slows the flow.'],
    [
      'In the hose idea, squeezing the hose is like…',
      ['Resistance', 'A battery', 'A light'],
      0,
      'Squeezing makes it harder to flow.'
    ],
    [
      'What is current?',
      ['How much electricity is flowing', 'How big the battery is', 'How long the wire is'],
      0,
      'Current is the amount of flow.'
    ],
    ['What unit measures resistance?', ['Ohms', 'Inches', 'Pounds'], 0, 'Resistance is measured in ohms.'],
    ['What unit measures the push?', ['Volts', 'Ohms', 'Gallons'], 0, 'Push is measured in volts.']
  ],
  networks: [
    ['In a series circuit, how many paths are there?', ['One', 'Two', 'Ten'], 0, 'Series means one path.'],
    [
      'One bulb goes out in a series line. What happens to the others?',
      ['They all go out', 'They get brighter', 'Nothing'],
      0,
      'The one path is broken.'
    ],
    [
      'In a parallel circuit, each bulb has…',
      ['Its own path', 'No path', 'The same single path'],
      0,
      'Parallel gives each part its own path.'
    ],
    [
      'The lights in a house are wired in…',
      ['Parallel', 'One long series line', 'Water pipes'],
      0,
      'That is why one can be off while others stay on.'
    ],
    [
      'One bulb in parallel goes out. The others…',
      ['Stay on', 'All go out', 'Turn blue'],
      0,
      'Their paths are still complete.'
    ],
    [
      'Which is more like a single-lane road?',
      ['Series', 'Parallel', 'Neither'],
      0,
      'Series has one lane for everything.'
    ]
  ],
  batteries: [
    [
      'Where does a battery keep its energy?',
      ['In chemicals inside it', 'In the label', 'In the air around it'],
      0,
      'Batteries store chemical energy.'
    ],
    [
      'Two 1.5 volt batteries end to end give…',
      ['3 volts', '1.5 volts', '0 volts'],
      0,
      'End to end, the pushes add.'
    ],
    [
      'Batteries side by side give…',
      ['The same push but last longer', 'Double the push', 'No push'],
      0,
      'Parallel batteries last longer.'
    ],
    [
      'A battery is swollen or leaking. What do you do?',
      ['Do not touch it; tell an adult', 'Squeeze it', 'Put it in your pocket'],
      0,
      'Damaged batteries can burn or leak chemicals.'
    ],
    [
      'Should you ever put a small coin battery in your mouth?',
      ['Never, it is very dangerous if swallowed', 'Yes, to test it', 'Only if it is new'],
      0,
      'Swallowed button batteries can cause serious injuries. Get help right away.'
    ],
    [
      'Why not mix old and new batteries?',
      ['The old ones can leak or get hot', 'They will turn into magnets', 'New ones get jealous'],
      0,
      'Mismatched batteries can be damaged.'
    ]
  ],
  solar: [
    [
      'What does a solar panel turn into electricity?',
      ['Sunlight', 'Wind', 'Noise'],
      0,
      'Solar panels turn light into electricity.'
    ],
    [
      'What happens when a cloud covers the sun?',
      ['The panel makes less electricity', 'It makes more', 'It turns into a battery'],
      0,
      'Less light means less electricity.'
    ],
    [
      'How should a panel point for the most power?',
      ['Toward the sun', 'Away from the sun', 'At the ground'],
      0,
      'Facing the sun catches the most light.'
    ],
    [
      'Can a solar panel make electricity at night?',
      ['No, it needs light', 'Yes, more at night', 'Only on weekends'],
      0,
      'No light, no solar electricity.'
    ],
    [
      'Why do only trained people work on solar panels?',
      [
        'Panels make electricity whenever light hits them',
        'They are too heavy to look at',
        'They are made of glass only'
      ],
      0,
      'You cannot switch off the sun.'
    ],
    [
      'What is a solar calculator’s dark strip?',
      ['A tiny solar panel', 'A speaker', 'A magnet'],
      0,
      'It powers the calculator from light.'
    ]
  ],
  power: [
    ['What is power measured in?', ['Watts', 'Inches', 'Miles'], 0, 'Power is measured in watts.'],
    [
      'What uses more energy?',
      ['A light left on all day', 'The same light on for one minute', 'A light that is off'],
      0,
      'Longer time means more energy.'
    ],
    [
      'A 10 watt light on for 2 hours uses…',
      ['20 watt-hours', '5 watt-hours', '12 watt-hours'],
      0,
      '10 × 2 = 20 watt-hours.'
    ],
    [
      'How can you save energy?',
      ['Turn off lights when you leave a room', 'Leave the fridge open', 'Turn on every light'],
      0,
      'Switching off saves energy.'
    ],
    [
      'Power tells you…',
      ['How fast energy is used', 'How heavy a wire is', 'What color a light is'],
      0,
      'Power is the speed of using energy.'
    ],
    [
      'Which usually uses more power?',
      ['A space heater', 'A phone charger', 'A night light'],
      0,
      'Heaters use a lot of power.'
    ]
  ],
  meter: [
    [
      'What does a meter do?',
      ['Measures electricity', 'Makes electricity', 'Stores electricity'],
      0,
      'Meters measure.'
    ],
    ['Which setting measures the push?', ['Volts', 'Amps', 'Ohms'], 0, 'The push is voltage.'],
    [
      'Which setting measures how much is flowing?',
      ['Amps', 'Volts', 'Degrees'],
      0,
      'Flow is current, measured in amps.'
    ],
    [
      'Who should use a meter on real house wiring?',
      ['Only trained adults', 'Anyone', 'Kids on their own'],
      0,
      'Real wiring can be deadly.'
    ],
    [
      'Where is it safe for you to practice with a meter?',
      ['In the virtual meter lab', 'On a wall outlet', 'In a breaker panel'],
      0,
      'The virtual lab is safe.'
    ],
    [
      'Which setting measures how hard it is to flow?',
      ['Ohms', 'Volts', 'Watts'],
      0,
      'Resistance is measured in ohms.'
    ]
  ],
  magnets: [
    [
      'What are the two ends of a magnet called?',
      ['North and south', 'Up and down', 'Hot and cold'],
      0,
      'Magnets have north and south poles.'
    ],
    ['What do two north ends do?', ['Push apart', 'Pull together', 'Glow'], 0, 'Matching ends push away.'],
    [
      'What do a north and a south end do?',
      ['Pull together', 'Push apart', 'Nothing'],
      0,
      'Opposite ends attract.'
    ],
    [
      'What can make a magnet you can switch on and off?',
      ['Electricity in a coil of wire', 'A rubber band', 'A glass of water'],
      0,
      'That is an electromagnet.'
    ],
    [
      'What makes an electromagnet stronger?',
      ['More loops of wire', 'Fewer loops', 'Taking out the iron'],
      0,
      'More loops and more current make it stronger.'
    ],
    [
      'Which of these sticks to a magnet?',
      ['An iron nail', 'A plastic cup', 'A wooden spoon'],
      0,
      'Magnets pull on iron.'
    ]
  ],
  led: [
    ['What is an LED?', ['A tiny light', 'A battery', 'A magnet'], 0, 'LEDs are small lights.'],
    [
      'What happens if you put an LED in backward?',
      ['It stays dark', 'It explodes into color', 'It gets brighter'],
      0,
      'LEDs only let electricity through one way.'
    ],
    [
      'Why does an LED need a resistor?',
      ['So too much electricity does not burn it out', 'To change its color', 'To make noise'],
      0,
      'The resistor limits the flow.'
    ],
    [
      'Compared with old bulbs, LEDs use…',
      ['Less energy', 'More energy', 'No energy at all'],
      0,
      'LEDs are very efficient.'
    ],
    [
      'Which way does electricity go through an LED?',
      ['Only one way', 'Any way', 'Sideways'],
      0,
      'It is a one-way part.'
    ],
    [
      'Where might you see an LED?',
      ['The little light on a charger', 'Inside a banana', 'In a rock'],
      0,
      'Many small indicator lights are LEDs.'
    ]
  ],
  capacitor: [
    [
      'What does a capacitor do?',
      ['Stores a little electricity', 'Makes music', 'Measures wind'],
      0,
      'It stores electrical energy.'
    ],
    [
      'How does a capacitor fill up?',
      ['Fast at first, then slower', 'Slow at first, then faster', 'All at once'],
      0,
      'It fills quickly, then slows down.'
    ],
    [
      'What uses a capacitor for a bright burst?',
      ['A camera flash', 'A pillow', 'A spoon'],
      0,
      'The flash empties a capacitor quickly.'
    ],
    [
      'Can a capacitor stay charged after unplugging?',
      ['Yes, so never open electronics', 'No, never', 'Only if it is red'],
      0,
      'Some stay charged and can shock.'
    ],
    [
      'A capacitor is like a…',
      ['Tiny bucket for electricity', 'Water hose', 'Light switch'],
      0,
      'It fills up and empties.'
    ],
    [
      'Is a capacitor the same as a battery?',
      ['No, it stores energy differently', 'Yes, exactly the same', 'It is a motor'],
      0,
      'Capacitors store energy in an electric field, not chemicals.'
    ]
  ],
  transistor: [
    [
      'What is a transistor?',
      ['A tiny switch with no moving parts', 'A big motor', 'A kind of wire'],
      0,
      'Transistors are electronic switches.'
    ],
    [
      'What tells a transistor to turn on?',
      ['A small signal', 'A loud noise', 'Sunlight only'],
      0,
      'A small signal controls it.'
    ],
    [
      'What uses billions of transistors?',
      ['Computers and phones', 'Rocks', 'Pencils'],
      0,
      'Chips are full of transistors.'
    ],
    [
      'Does a transistor make its own electricity?',
      ['No, it controls electricity from somewhere else', 'Yes, lots', 'Only when warm'],
      0,
      'It controls the flow; the power comes from a supply.'
    ],
    [
      'When a transistor is on, a bigger flow can…',
      ['Pass through', 'Disappear', 'Turn into water'],
      0,
      'On lets the bigger flow pass.'
    ],
    [
      'Why are transistors useful?',
      ['A small signal can control a bigger flow', 'They are heavy', 'They make noise'],
      0,
      'Small controls big.'
    ]
  ],
  three: [
    ['How many waves are in three-phase power?', ['Three', 'One', 'Ten'], 0, 'Three waves that take turns.'],
    [
      'What do the three waves do?',
      ['Take turns', 'All peak at the same time', 'Stop and start'],
      0,
      'They are spaced out to take turns.'
    ],
    [
      'Where is three-phase power often used?',
      ['Factories and big buildings', 'Flashlights', 'Toy cars'],
      0,
      'Big buildings and machines use it.'
    ],
    [
      'Why do big motors like three-phase power?',
      ['It gives a smooth, steady push', 'It is quieter than silence', 'It is purple'],
      0,
      'Taking turns keeps the push smooth.'
    ],
    [
      'Three friends pushing a merry-go-round one after another is like…',
      ['Three-phase power', 'A battery', 'A light switch'],
      0,
      'They take turns, like three phases.'
    ],
    [
      'Does a typical home use three-phase?',
      ['Usually not; homes usually use single-phase', 'Always', 'Only at night'],
      0,
      'Most homes use single-phase 120/240 V.'
    ]
  ],
  connections: [
    [
      'What shape is a wye connection?',
      ['Like the letter Y', 'A square', 'A circle'],
      0,
      'Wye looks like a Y.'
    ],
    [
      'What shape is a delta connection?',
      ['A triangle', 'A star with 10 points', 'A line'],
      0,
      'Delta is a triangle.'
    ],
    [
      'How many coils are joined in these connections?',
      ['Three', 'One', 'Seven'],
      0,
      'Three coils for three phases.'
    ],
    [
      'Who chooses which connection to use?',
      ['Trained electricians and engineers', 'Anyone', 'The weather'],
      0,
      'It takes training to choose.'
    ],
    [
      'Does the connection shape change the voltages?',
      ['Yes', 'No', 'Only on Mondays'],
      0,
      'Wye and delta give different voltages.'
    ],
    [
      'Delta is named after a Greek letter shaped like…',
      ['A triangle', 'A Y', 'A circle'],
      0,
      'The Greek letter delta is a triangle.'
    ]
  ],
  voltages: [
    [
      'Which is the bigger, more dangerous voltage?',
      ['480 volts', '120 volts', '1.5 volts'],
      0,
      '480 volts is much higher.'
    ],
    [
      'Who works on 480 volt equipment?',
      ['Only trained electricians', 'Anyone', 'Kids with gloves'],
      0,
      'High voltage is for trained people only.'
    ],
    [
      'What usually uses the bigger voltage?',
      ['Big motors', 'Phone chargers', 'Night lights'],
      0,
      'Big motors use the higher voltage.'
    ],
    [
      'Why are electrical rooms in big buildings locked?',
      ['The high voltage is dangerous', 'They store snacks', 'They are empty'],
      0,
      'Locked rooms keep people safe.'
    ],
    [
      'Do big buildings use three-phase power?',
      ['Often, yes', 'Never', 'Only on holidays'],
      0,
      'Stores, schools, and factories often do.'
    ],
    [
      'Which is a common smaller voltage for receptacles in some buildings?',
      ['120 volts', '480 volts', '10,000 volts'],
      0,
      '208Y/120 V systems give 120 V for outlets.'
    ]
  ],
  pfactor: [
    [
      'Pulling a wagon at an angle wastes some of your pull. Power factor is about…',
      ['How much of the electricity does useful work', 'How heavy the wagon is', 'The color of the rope'],
      0,
      'Power factor says how much is useful.'
    ],
    [
      'Which power factor is best?',
      ['Close to 1', 'Close to 0', 'Exactly 100'],
      0,
      'Closer to 1 means less waste.'
    ],
    [
      'What kind of machine often has a low power factor?',
      ['A motor', 'A toaster', 'A candle'],
      0,
      'Motors often do.'
    ],
    [
      'A low power factor means the wires carry…',
      ['Extra current', 'No current', 'Water'],
      0,
      'More current for the same work.'
    ],
    [
      'Pulling the rope straight ahead is like…',
      ['A power factor of 1', 'A power factor of 0', 'A broken rope'],
      0,
      'All your pull is useful.'
    ],
    [
      'Can engineers improve power factor?',
      ['Yes, often with capacitors', 'No, never', 'Only with glue'],
      0,
      'Capacitors help fix it.'
    ]
  ],
  motors: [
    [
      'What does a motor do?',
      ['Turns electricity into spinning', 'Turns light into sound', 'Stores water'],
      0,
      'Motors make motion.'
    ],
    [
      'What is inside a motor?',
      ['Coils that become magnets', 'Candy', 'Only air'],
      0,
      'Coils make magnetic fields.'
    ],
    ['Which of these uses a motor?', ['A fan', 'A pencil', 'A spoon'], 0, 'Fans spin with a motor.'],
    [
      'What makes the middle of a motor spin?',
      ['Magnets pushing and pulling', 'Wind', 'Water'],
      0,
      'Magnetic forces make it turn.'
    ],
    [
      'Do electric cars use motors?',
      ['Yes', 'No', 'Only toy ones'],
      0,
      'Electric cars are driven by motors.'
    ],
    [
      'Faster-changing electricity can make a motor field spin…',
      ['Faster', 'Slower', 'Backward always'],
      0,
      'Higher frequency means faster field.'
    ]
  ],
  controls: [
    [
      'What moves the big switch in a contactor?',
      ['An electromagnet', 'A spring only', 'A person inside'],
      0,
      'A coil pulls the contacts closed.'
    ],
    [
      'What is the click you hear when a big air conditioner starts?',
      ['A contactor closing', 'A bird', 'A door'],
      0,
      'That click is the contactor.'
    ],
    [
      'Does pressing stop make a machine safe to reach inside?',
      ['No', 'Yes', 'If it is quiet'],
      0,
      'Stop is not the same as safe.'
    ],
    [
      'A small signal controls a contactor that switches…',
      ['A big machine', 'Nothing', 'A pencil'],
      0,
      'Small controls big.'
    ],
    [
      'What protects a motor from getting too hot from working too hard?',
      ['An overload device', 'A paint job', 'A sticker'],
      0,
      'Overloads protect motors.'
    ],
    [
      'Who should open electrical control boxes?',
      ['Only trained adults', 'Anyone', 'Kids'],
      0,
      'They contain dangerous voltages.'
    ]
  ],
  plc: [
    [
      'What is a PLC?',
      ['A small computer that runs machines', 'A kind of battery', 'A light bulb'],
      0,
      'PLCs control machines.'
    ],
    [
      'What does a PLC do first?',
      ['Reads its inputs', 'Turns everything off', 'Sleeps'],
      0,
      'Read, then think, then act.'
    ],
    [
      'What are buttons and sensors to a PLC?',
      ['Inputs', 'Outputs', 'Food'],
      0,
      'They tell the PLC what is happening.'
    ],
    ['What are motors and lights to a PLC?', ['Outputs', 'Inputs', 'Batteries'], 0, 'The PLC switches them.'],
    [
      'How often does a PLC repeat its steps?',
      ['Over and over, very fast', 'Once a year', 'Never'],
      0,
      'It scans many times a second.'
    ],
    [
      'Start pressed AND box present. What does the PLC do?',
      ['Runs the conveyor', 'Stops forever', 'Plays a song'],
      0,
      'Both are true, so it runs.'
    ]
  ],
  seal: [
    [
      'You tap START and let go. What does the motor do?',
      ['Keeps running', 'Stops right away', 'Spins backward'],
      0,
      'The PLC remembers it is running.'
    ],
    [
      'What makes the motor stop?',
      ['Pressing STOP', 'Letting go of START', 'Waiting'],
      0,
      'STOP breaks the memory.'
    ],
    [
      'What does the PLC remember?',
      ['That the motor is on', 'Your name', 'The weather'],
      0,
      'It remembers the running state.'
    ],
    [
      'Why is remembering handy?',
      ['You do not have to hold START the whole time', 'It saves paper', 'It is louder'],
      0,
      'Tap once to start.'
    ],
    [
      'What else can stop the motor for safety?',
      ['An overload trip', 'A shadow', 'A sticker'],
      0,
      'Overloads stop it if it works too hard.'
    ],
    [
      'Is a STOP button the same as making a machine safe to touch?',
      ['No', 'Yes', 'Sometimes'],
      0,
      'Stopping is not the same as being safe.'
    ]
  ],
  counters: [
    [
      'What does a PLC counter count?',
      ['Things like boxes passing a sensor', 'Stars', 'Hours of sleep'],
      0,
      'It counts events like boxes.'
    ],
    [
      'A box stops in front of the sensor. How many times does it count?',
      ['Once', 'Again and again', 'Zero'],
      0,
      'One box, one count.'
    ],
    [
      'What happens when the count reaches the number you chose?',
      ['The PLC does a job', 'The PLC explodes', 'Nothing'],
      0,
      'Reaching the number triggers an action.'
    ],
    [
      'How does the counter start over?',
      ['It gets reset to zero', 'It counts backward slowly', 'You unplug the building'],
      0,
      'A reset sets it back to zero.'
    ],
    [
      'Six boxes fit in a carton. After box 6 the PLC…',
      ['Pushes the full carton away', 'Adds more boxes forever', 'Turns off the lights'],
      0,
      'Then it starts counting again.'
    ],
    [
      'What tells the PLC a box went by?',
      ['A sensor', 'A sandwich', 'A clock on the wall'],
      0,
      'Sensors are the PLC’s eyes.'
    ]
  ],
  faults: [
    [
      'What is the first thing a troubleshooter does?',
      ['Looks at the clues', 'Changes everything', 'Gives up'],
      0,
      'Start with the clues.'
    ],
    [
      'The best idea is the one that…',
      ['Explains all the clues', 'Sounds fanciest', 'Came first'],
      0,
      'A good answer fits every clue.'
    ],
    [
      'How many ideas should you test at once?',
      ['One', 'All of them', 'None'],
      0,
      'One at a time shows what worked.'
    ],
    [
      'Who fixes real broken electrical equipment?',
      ['Trained adults', 'Kids', 'Pets'],
      0,
      'Real faults are for trained people.'
    ],
    [
      'The lamp is off and the switch is open. What is the best guess?',
      ['The open switch', 'A broken battery', 'Aliens'],
      0,
      'The open switch explains it.'
    ],
    [
      'Should you ever skip a safety device to make something work?',
      ['Never', 'Always', 'Only if it is late'],
      0,
      'Safety devices protect people.'
    ]
  ]
};
const KPOOLS = Object.fromEntries(
  Object.entries(KPOOLS_RAW).map(([id, rows]) => [id, rows.map(([q, c, a, w]) => ({ q, c, a, w }))])
);
if (typeof module !== 'undefined') module.exports = { KPOOLS };
