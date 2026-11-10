// Lab menu sections, in menu order. Every lab id must appear in exactly one group
// (tests-all.cjs checks this). app.js builds the menu from this list.
const LAB_GROUPS = [
  [
    'Circuits and electronics',
    [
      'circuit',
      'meter',
      'builder',
      'ohm',
      'network',
      'parallel',
      'battery',
      'solar',
      'led',
      'capacitor',
      'magnet'
    ]
  ],
  ['AC power and motors', ['transformer', 'split', 'phase', 'volts', 'pf', 'motor', 'vdrop']],
  ['Electrical safety', ['ground', 'fuse']],
  ['Controls and PLCs', ['plc', 'ladder', 'logic', 'counter', 'fault']],
  ['Games', ['game-conduct', 'game-symbols', 'game-safe', 'game-ohm', 'game-breaker', 'game-logic']]
];
if (typeof module !== 'undefined') module.exports = { LAB_GROUPS };
