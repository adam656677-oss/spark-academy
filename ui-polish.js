// Lab menu sections. Every lab id must appear in exactly one group (tests-all.cjs checks this).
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
  ['Games', ['game-conduct', 'game-symbols', 'game-safe']]
];
(function () {
  if (typeof document === 'undefined') return;
  const nav = document.getElementById('labNav');
  if (!nav) return;
  const GROUPS = LAB_GROUPS;
  const btns = [...nav.querySelectorAll('[data-lab]')],
    byId = Object.fromEntries(btns.map(b => [b.dataset.lab, b])),
    used = new Set();
  nav.style.display = 'block';
  const mk = (title, list) => {
    if (!list.length) return;
    const g = document.createElement('div');
    g.className = 'labgroup';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', title);
    g.style.margin = '14px 0';
    const h = document.createElement('div');
    h.className = 'eyebrow';
    h.textContent = title;
    const r = document.createElement('div');
    r.className = 'row';
    r.style.marginTop = '6px';
    list.forEach(b => r.appendChild(b));
    g.appendChild(h);
    g.appendChild(r);
    nav.appendChild(g);
  };
  GROUPS.forEach(([t, ids]) =>
    mk(
      t,
      ids
        .filter(i => byId[i])
        .map(i => {
          used.add(i);
          return byId[i];
        })
    )
  );
  mk(
    'More',
    btns.filter(b => !used.has(b.dataset.lab))
  );
})();
