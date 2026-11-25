/* Panel designs for the cabinet workshop and the water-well lab: the reference wiring of a three-phase
   submersible pump panel, where each part sits in the enclosure, the parts bin (with wrong-spec parts to
   catch), and the faulty cabinets to troubleshoot. Plain data, so it can be tested without a browser. */
const PanelDesigns = (() => {
  /* ---------------------------------------------------------------- layout
     Three.js units inside the enclosure (1 unit = 10 cm). x right, y up, origin at the enclosure center.
     `model` is the Blender asset; `slot` parts are mounted by the student in the build mission. */
  const LAYOUT = {
    Q1: { model: 'breaker3p', pos: [-3.3, 5.0], slot: true, name: 'Q1 main breaker' },
    F1: { model: 'fuse1p', pos: [-1.3, 5.0], slot: true, name: 'F1 primary fuse' },
    F2: { model: 'fuse1p', pos: [-0.65, 5.0], slot: true, name: 'F2 primary fuse' },
    PM1: { model: 'phase_monitor', pos: [0.6, 5.0], slot: true, name: 'PM1 phase monitor' },
    F3: { model: 'fuse1p', pos: [1.6, 5.0], slot: true, name: 'F3 control fuse' },
    TR1: { model: 'transformer', pos: [3.4, 4.9], slot: true, name: 'TR1 control transformer' },
    K1: { model: 'contactor', pos: [-3.3, 0.9], slot: true, name: 'K1 motor contactor' },
    OL1: { model: 'overload', pos: [-3.3, -0.55], slot: true, name: 'OL1 overload relay' },
    PR1: { model: 'pump_relay', pos: [0.4, 0.6], slot: true, name: 'PR1 dry-run relay', advanced: true },
    // terminal strip X1 along the bottom rail
    TBPE: { model: 'tblock_pe', pos: [-4.1, -4.4], name: 'PE' },
    TBU: { model: 'tblock', pos: [-3.6, -4.4], name: 'U' },
    TBV: { model: 'tblock', pos: [-3.1, -4.4], name: 'V' },
    TBW: { model: 'tblock', pos: [-2.6, -4.4], name: 'W' },
    TBN: { model: 'tblock', pos: [-1.6, -4.4], name: 'N (X2)' },
    TBC: { model: 'tblock', pos: [-0.8, -4.4], name: 'HOA C' },
    TBH: { model: 'tblock', pos: [-0.3, -4.4], name: 'HOA H' },
    TBA: { model: 'tblock', pos: [0.2, -4.4], name: 'HOA A' },
    TBR: { model: 'tblock', pos: [0.9, -4.4], name: 'RUN lamp' },
    TBF: { model: 'tblock', pos: [1.4, -4.4], name: 'FAULT lamp', advanced: true },
    TBP1: { model: 'tblock', pos: [2.2, -4.4], name: 'PS 1' },
    TBP2: { model: 'tblock', pos: [2.7, -4.4], name: 'PS 2' }
  };
  /* wire ducts (centre y or x, extent) and DIN rails (y, from x, to x) */
  const DUCTS = {
    h: [
      [6.4, -5.2, 5.2],
      [3.2, -5.2, 5.2],
      [-2.4, -5.2, 5.2],
      [-6.0, -5.2, 5.2]
    ],
    v: [
      [-5.0, -6.0, 6.4],
      [5.0, -6.0, 6.4]
    ]
  };
  const RAILS = [
    [5.0, -4.7, 2.3],
    [0.9, -4.7, 1.6],
    [-4.4, -4.7, 3.4]
  ];

  /* ---------------------------------------------------------------- components */
  const baseComponents = adv => {
    const c = [
      { id: 'SUP', type: 'supply3' },
      { id: 'Q1', type: 'breaker3p' },
      { id: 'F1', type: 'fuse1p' },
      { id: 'F2', type: 'fuse1p' },
      { id: 'F3', type: 'fuse1p' },
      { id: 'TR1', type: 'transformer', params: { ratio: 4 } },
      { id: 'PM1', type: 'phase_monitor' },
      { id: 'K1', type: 'contactor', params: { coilV: 120 } },
      { id: 'OL1', type: 'overload', params: { set: 9.6 } },
      { id: 'S1', type: 'hoa', params: { pos: 'O' } },
      { id: 'PL1', type: 'pilot' },
      { id: 'PS1', type: 'pswitch' },
      { id: 'M1', type: 'motor3' }
    ];
    ['TBPE', 'TBU', 'TBV', 'TBW', 'TBN', 'TBC', 'TBH', 'TBA', 'TBR', 'TBP1', 'TBP2'].forEach(id =>
      c.push({ id, type: 'tblock' })
    );
    if (adv) {
      c.push({ id: 'PR1', type: 'pump_relay' }, { id: 'PL2', type: 'pilot' }, { id: 'TBF', type: 'tblock' });
    }
    return c;
  };

  /* ---------------------------------------------------------------- wires
     fixed wires are already there: incoming service, the motor cable, the pressure-switch cable, the door
     harness (HOA and lamps) and the overload's pins that plug straight into the contactor. */
  const W = (a, b, color, fixed, note) => ({ a, b, color, fixed: !!fixed, note });
  const fixedWires = adv => {
    const w = [
      W('SUP.L1', 'Q1.L1', 'black', true, 'incoming service'),
      W('SUP.L2', 'Q1.L2', 'black', true, 'incoming service'),
      W('SUP.L3', 'Q1.L3', 'black', true, 'incoming service'),
      W('SUP.PE', 'TBPE.top', 'green', true, 'incoming ground'),
      W('K1.T1', 'OL1.L1', 'pin', true, 'overload plugs into the contactor'),
      W('K1.T2', 'OL1.L2', 'pin', true, 'overload plugs into the contactor'),
      W('K1.T3', 'OL1.L3', 'pin', true, 'overload plugs into the contactor'),
      W('TBU.bot', 'M1.T1', 'cable', true, 'drop cable to the well'),
      W('TBV.bot', 'M1.T2', 'cable', true, 'drop cable to the well'),
      W('TBW.bot', 'M1.T3', 'cable', true, 'drop cable to the well'),
      W('TBPE.bot', 'M1.PE', 'green', true, 'drop cable ground'),
      W('TBP1.bot', 'PS1.1', 'cable', true, 'pressure-switch cable'),
      W('TBP2.bot', 'PS1.2', 'cable', true, 'pressure-switch cable'),
      W('TBC.bot', 'S1.C', 'red', true, 'door harness'),
      W('TBH.bot', 'S1.H', 'red', true, 'door harness'),
      W('TBA.bot', 'S1.A', 'red', true, 'door harness'),
      W('TBR.bot', 'PL1.X1', 'red', true, 'door harness'),
      W('PL1.X2', 'TBN.bot', 'white', true, 'door harness')
    ];
    if (adv)
      w.push(
        W('TBF.bot', 'PL2.X1', 'red', true, 'door harness'),
        W('PL2.X2', 'TBN.bot', 'white', true, 'door harness')
      );
    return w;
  };
  /** The wires the student makes. Colors follow common North American practice for a 480 V panel:
      black power, red 120 V AC control, white grounded (X2) conductor, green ground. */
  const studentWires = adv => {
    const w = [
      W('Q1.T1', 'K1.L1', 'black'),
      W('Q1.T2', 'K1.L2', 'black'),
      W('Q1.T3', 'K1.L3', 'black'),
      W('OL1.T1', 'TBU.top', 'black'),
      W('OL1.T2', 'TBV.top', 'black'),
      W('OL1.T3', 'TBW.top', 'black'),
      W('Q1.T1', 'PM1.L1', 'black'),
      W('Q1.T2', 'PM1.L2', 'black'),
      W('Q1.T3', 'PM1.L3', 'black'),
      W('Q1.T1', 'F1.1', 'black'),
      W('Q1.T2', 'F2.1', 'black'),
      W('F1.2', 'TR1.H1', 'black'),
      W('F2.2', 'TR1.H2', 'black'),
      W('TR1.X1', 'F3.1', 'red'),
      W('TR1.X2', 'TBN.top', 'white'),
      W('TBN.bot', 'TBPE.top', 'green'),
      W('F3.2', 'PM1.11', 'red'),
      W('PM1.14', 'TBC.top', 'red'),
      W('TBH.top', 'OL1.95', 'red'),
      W('TBA.top', 'TBP1.top', 'red'),
      W('TBP2.top', 'OL1.95', 'red'),
      W('K1.A2', 'TBN.top', 'white'),
      W('F3.2', 'K1.13', 'red'),
      W('K1.14', 'TBR.top', 'red')
    ];
    if (adv) {
      w.push(
        W('OL1.96', 'PR1.11', 'red'),
        W('PR1.12', 'K1.A1', 'red'),
        W('F3.2', 'PR1.A1', 'red'),
        W('PR1.A2', 'TBN.top', 'white')
      );
      w.push(W('F3.2', 'OL1.97', 'red'), W('OL1.98', 'TBF.top', 'red'));
    } else w.push(W('OL1.96', 'K1.A1', 'red'));
    return w;
  };

  const design = (adv = false) => ({
    name: adv ? 'Well pump panel with dry-run protection' : 'Three-phase well pump panel',
    advanced: adv,
    fla: 9.6,
    components: baseComponents(adv),
    fixed: fixedWires(adv),
    student: studentWires(adv),
    get wires() {
      return this.fixed.concat(this.student);
    }
  });

  /* ---------------------------------------------------------------- parts bin for the build mission */
  const PARTS = [
    { id: 'p-breaker', type: 'breaker3p', name: '3-pole breaker, 15 A, 480 V', ok: ['Q1'] },
    {
      id: 'p-breaker1',
      type: 'breaker1p-wrong',
      name: '1-pole breaker, 15 A',
      wrong:
        'A three-phase motor needs all three lines switched and protected together. A 1-pole breaker leaves two live lines.'
    },
    {
      id: 'p-fuse',
      type: 'fuse1p',
      name: 'Fuse holder with 2 A time-delay fuse',
      ok: ['F1', 'F2', 'F3'],
      count: 3
    },
    { id: 'p-pm', type: 'phase_monitor', name: 'Phase monitor relay, 480 V', ok: ['PM1'] },
    { id: 'p-tr', type: 'transformer', name: 'Control transformer 480 V to 120 V, 150 VA', ok: ['TR1'] },
    {
      id: 'p-k120',
      type: 'contactor',
      name: 'Contactor 18 A, 120 V AC coil',
      ok: ['K1'],
      params: { coilV: 120 }
    },
    {
      id: 'p-k24',
      type: 'contactor',
      name: 'Contactor 18 A, 24 V DC coil',
      params: { coilV: 24 },
      wrong:
        'This panel controls the coil from the 120 V transformer. A 24 V coil on 120 V burns out in seconds.'
    },
    {
      id: 'p-ol10',
      type: 'overload',
      name: 'Overload relay Class 10, 7–10 A',
      ok: ['OL1'],
      params: { set: 9.6, cls: 10 }
    },
    {
      id: 'p-ol20',
      type: 'overload',
      name: 'Overload relay Class 20, 7–10 A',
      params: { set: 9.6, cls: 20 },
      wrong:
        'Submersible motors are cooled by the water flowing past them and heat up fast. Manufacturers require quick-trip Class 10 protection (it trips within 10 s at 500 % of the setting). Class 20 is too slow.'
    },
    {
      id: 'p-olsmall',
      type: 'overload',
      name: 'Overload relay Class 10, 1–1.6 A',
      params: { set: 1.6, cls: 10 },
      wrong:
        "Its range is 1 to 1.6 A, so it cannot be set to the motor's 9.6 A full-load current. It would trip as soon as the pump started."
    },
    { id: 'p-pr', type: 'pump_relay', name: 'Dry-run (underload) pump relay', ok: ['PR1'], advanced: true }
  ];

  /* ---------------------------------------------------------------- faulty cabinets */
  const FAULTS = [
    {
      id: 'f3',
      title: 'Nothing happens in Hand or Auto',
      symptom: 'The breaker is on. The pump does not start in Hand or Auto, and the RUN lamp stays dark.',
      apply: p => p.set('F3', { blown: true }),
      options: [
        'The motor is seized',
        'The control fuse F3 has blown, so there is no 120 V control power',
        'The pressure switch is broken',
        'The phase monitor is set wrong'
      ],
      correct: 1,
      fix: { label: 'Replace fuse F3', target: 'F3', do: p => p.set('F3', { blown: false }) },
      explain:
        'TR1 X1 to X2 reads 120 V, but F3 terminal 2 to X2 reads 0 V: the fuse is open. Before replacing it, look for why it blew: a pinched control wire or a shorted coil. Hand mode bypasses only the pressure switch, so it fails too.',
      hint: 'Start at the transformer and follow the 120 V through each device until it disappears.'
    },
    {
      id: 'auto-wire',
      title: 'Works in Hand, never in Auto',
      symptom: 'In Hand the pump runs. In Auto it never starts, even with the tank pressure at zero.',
      apply: p => (p.wires.find(w => w.a === 'TBA.top' && w.b === 'TBP1.top').open = true),
      options: [
        'The overload is tripped',
        'The contactor coil is burned out',
        'An open wire between the HOA Auto terminal and the pressure switch',
        'The motor is wired backwards'
      ],
      correct: 2,
      fix: {
        label: 'Re-terminate the wire TBA → TBP1',
        target: 'wire:TBA.top|TBP1.top',
        do: p => (p.wires.find(w => w.a === 'TBA.top' && w.b === 'TBP1.top').open = false)
      },
      explain:
        'Hand works, so the supply, F3, the overload and K1 are all fine. With the HOA in Auto, TBA has 120 V to X2 but TBP1 has 0 V. The wire between them is broken or loose. A loose terminal is one of the most common panel faults: always tug-test your terminations.',
      hint: 'Compare what is different between Hand and Auto: only the Auto contact and the pressure switch.'
    },
    {
      id: 'ol-low',
      title: 'Runs a few minutes, then stops',
      symptom:
        "The pump starts, runs for a while, then stops. The overload's orange trip flag is showing. Pressing reset lets it run again for a while.",
      apply: p => p.set('OL1', { set: 7.0 }),
      options: [
        "The overload dial is set below the motor's full-load current",
        'Low water in the well',
        'The pressure switch is chattering',
        'A phase is missing'
      ],
      correct: 0,
      fix: {
        label: 'Set the overload dial to the motor FLA (9.6 A)',
        target: 'OL1',
        do: p => p.set('OL1', { set: 9.6, tripped: false, heat: 0 })
      },
      explain:
        'A clamp meter shows about 9.6 A on each lead, which is normal for this motor, but the overload dial is at 7 A. It slowly heats and trips. Set the overload to the nameplate full-load amps as the motor manual says. Never raise it above that to "stop nuisance trips": find the real cause first.',
      hint: 'Clamp each motor lead and compare the current with the overload setting.'
    },
    {
      id: 'reverse',
      title: 'Pump runs and runs, pressure stays low',
      symptom:
        'The pump runs continuously. The tank never reaches cut-out pressure and the flow at the tap is weak. The amps are a bit below normal.',
      apply: p => {
        const u = p.wires.find(w => w.a === 'OL1.T1' && w.b === 'TBU.top');
        const v = p.wires.find(w => w.a === 'OL1.T2' && w.b === 'TBV.top');
        u.b = 'TBV.top';
        v.b = 'TBU.top';
      },
      options: [
        'The pump is turning backwards: two motor leads are swapped',
        'The pressure switch is set too high',
        'A blown control fuse',
        'The overload is set too low'
      ],
      correct: 0,
      fix: {
        label: 'Swap two motor leads (U and V) at the terminal strip',
        target: 'wire:OL1.T1',
        do: p => {
          const u = p.wires.find(w => w.a === 'OL1.T1');
          const v = p.wires.find(w => w.a === 'OL1.T2');
          u.b = 'TBU.top';
          v.b = 'TBV.top';
        }
      },
      explain:
        'A centrifugal pump turning backwards still pumps a little water, so it is easy to miss. Swapping any two of the three leads reverses a three-phase motor. Manufacturers say to check rotation on every new install: run it both ways and keep the direction that gives the most flow.',
      hint: 'The voltage and the current are fine, but the water is not. Think about which way the motor turns.'
    },
    {
      id: 'phase-loss',
      title: 'Will not start, phase monitor fault light on',
      symptom: "Nothing starts. The phase monitor's red light is on.",
      apply: p => (p.utility.lost = 'L3'),
      options: [
        'The control transformer is open',
        'One incoming phase is missing (single-phasing) and the phase monitor is protecting the motor',
        'The HOA switch is broken',
        'The contactor is welded'
      ],
      correct: 1,
      fix: {
        label: 'Restore the missing phase upstream (utility or service fuse)',
        target: 'SUP',
        do: p => (p.utility.lost = null)
      },
      explain:
        'Line-to-line voltage at Q1: L1–L2 reads 480 V, but L2–L3 and L3–L1 read low or zero. A motor running on two phases overheats fast. The phase monitor opened its contact so K1 cannot pull in. The fix is upstream: a blown service fuse or a utility problem. Call the utility or the electrician responsible for the service.',
      hint: 'Measure the three line-to-line voltages at the main breaker.'
    },
    {
      id: 'coil',
      title: '120 V at the coil, contactor will not pull in',
      symptom:
        'In Hand you can hear nothing from the contactor and the pump does not start. The phase monitor shows OK.',
      apply: p => p.set('K1', { burnt: true }),
      options: [
        'The coil of K1 is open (burned out)',
        'The overload is tripped',
        'There is no control power',
        'The motor leads are swapped'
      ],
      correct: 0,
      fix: { label: 'Replace the contactor coil (K1)', target: 'K1', do: p => p.set('K1', { burnt: false }) },
      explain:
        'K1 A1 to A2 reads 120 V, so the control circuit is doing its job. With the power locked off, the ohmmeter across A1–A2 reads OL instead of about 28 Ω: the coil is open. Replace the coil or the contactor, and check why it failed (wrong coil voltage, a voltage surge, or heat).',
      hint: 'If the coil has the right voltage across it and still does nothing, test the coil itself with the power off.'
    },
    {
      id: 'neutral',
      title: 'Control voltage everywhere, still no run',
      symptom: 'The pump will not start. A1 of K1 has 120 V to ground, but nothing happens.',
      apply: p => (p.wires.find(w => w.a === 'K1.A2' && w.b === 'TBN.top').open = true),
      options: [
        'The coil return (A2 to X2) is open',
        'The control fuse is blown',
        'The overload is tripped',
        'The motor is grounded'
      ],
      correct: 0,
      fix: {
        label: 'Re-terminate the wire K1.A2 → TBN',
        target: 'wire:K1.A2|TBN.top',
        do: p => (p.wires.find(w => w.a === 'K1.A2' && w.b === 'TBN.top').open = false)
      },
      explain:
        'A1 to ground reads 120 V, but A1 to A2 reads 0 V: the coil has voltage on one side only. The return path from A2 back to X2 is open. Always measure ACROSS a load (A1 to A2), not just from one side to ground.',
      hint: 'Measure across the coil, not only from one terminal to ground.'
    },
    {
      id: 'ground',
      title: 'The breaker trips the moment the pump starts',
      symptom: 'Switch to Hand: the main breaker trips instantly.',
      apply: p => (p.plant.groundFault = true),
      options: [
        'The overload is set too low',
        'Insulation failure in the motor or drop cable (a ground fault)',
        'Low voltage',
        'The pressure switch is welded shut'
      ],
      correct: 1,
      fix: {
        label: 'Pull the pump and replace the damaged drop cable / motor',
        target: 'M1',
        do: p => (p.plant.groundFault = false)
      },
      explain:
        "With the power locked off and the motor leads disconnected, a megohmmeter from each motor lead to ground reads under 0.5 MΩ. Franklin Electric's guide treats less than 0.5 MΩ on a motor in the well as insulation damage. Water has got into a splice or the cable jacket is cut.",
      hint: 'Instant trips point to a short. Test the insulation of the motor circuit with the megohmmeter (power off).'
    }
  ];

  return { LAYOUT, DUCTS, RAILS, design, PARTS, FAULTS };
})();
if (typeof module !== 'undefined') module.exports = { PanelDesigns };
