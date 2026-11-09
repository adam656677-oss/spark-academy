const Transformer = {
  calc: (vp, np, ns, r, eff) => {
    const vs = (vp * ns) / np,
      is = vs / r,
      ps = vs * is,
      pin = ps / (eff / 100),
      ip = pin / vp;
    return {
      vs,
      is,
      ps,
      pin,
      ip,
      loss: pin - ps,
      ratio: ns / np,
      type: ns > np ? 'step-up' : ns < np ? 'step-down' : 'isolation (1:1)'
    };
  }
};
const TRANSFORMER_LESSON = {
  id: 'transformer',
  title: 'Transformers: stepping voltage up and down',
  group: 'Single-phase first',
  kids: 'A transformer changes electricity from one voltage to another. It has two coils of wire around an iron core. Changing electricity in one coil makes electricity in the other coil. More turns on the second coil means a bigger voltage, and fewer turns means a smaller voltage. Transformers only work with changing electricity, not steady battery power.',
  adult:
    "A transformer moves energy between two windings that share a changing magnetic flux in a core. AC voltage on the primary makes a changing flux, which induces a voltage in the secondary (Faraday's law). For an ideal transformer, Vs/Vp = Ns/Np and Is/Ip = Np/Ns, so input power equals output power. A step-up transformer has more secondary turns (higher voltage, lower current) and a step-down transformer has fewer. Real transformers have losses in the windings and core, and steady DC on a primary does not keep inducing a secondary voltage. Utilities raise voltage for long-distance transmission because lower current means lower I²R line losses, then step it down near customers.",
  steps: [
    'AC in the primary winding makes a changing magnetic field in the core.',
    'The changing field passes through the secondary winding and induces a voltage there.',
    'The ratio of turns sets the voltage ratio: Vs = Vp × (Ns ÷ Np).',
    'In the ideal case energy is conserved, so if voltage goes up, current goes down by the same ratio.'
  ],
  example:
    'A transformer with 500 primary turns and 100 secondary turns on a 120 V supply gives Vs = 120 × 100 ÷ 500 = 24 V. If the load draws 2 A at 24 V (48 W), the ideal primary current is 48 W ÷ 120 V = 0.4 A.',
  question:
    'A transformer has 200 primary turns and 1,000 secondary turns. Compared with the primary voltage, the ideal secondary voltage is…',
  choices: ['Five times larger', 'Five times smaller', 'The same'],
  correct: 0,
  why: 'Vs/Vp = Ns/Np = 1,000/200 = 5.',
  lab: 'transformer',
  source:
    'https://www.allaboutcircuits.com/textbook/alternating-current/chpt-9/step-up-and-step-down-transformers/'
};
const TRANSFORMER_POOL = [
  {
    q: 'An ideal transformer steps voltage up by a factor of 10. The secondary current is…',
    c: [
      'One tenth of the primary current',
      'Ten times the primary current',
      'The same as the primary current'
    ],
    a: 0,
    w: 'Power is conserved in the ideal case, so ten times the voltage means one tenth of the current.'
  },
  {
    q: 'Why does a transformer not keep working with steady DC on the primary?',
    c: ['Induction needs a changing magnetic field', 'DC is always too weak', 'Cores cannot carry DC'],
    a: 0,
    w: 'Only a changing flux induces a voltage in the secondary.'
  },
  {
    q: 'Why do utilities use very high voltage for long-distance transmission?',
    c: [
      'Lower current means lower I²R losses in the lines',
      'It makes wires thicker',
      'It raises the frequency'
    ],
    a: 0,
    w: 'For the same power, higher voltage needs less current, and line loss grows with the square of current.'
  }
];
const TRANSFORMER_LAB = {
  id: 'transformer',
  title: 'Transformer turns ratio',
  after: 'split',
  render(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>Transformer turns ratio</h3><p class="challenge">Goal: get a 24 V secondary from a 120 V primary. Then predict what happens to the current on each side.</p><div class="controls"><label>Primary voltage<select id="tVp"><option value="120">120 V</option><option value="240">240 V</option><option value="480">480 V</option></select></label>${sl('tNp', 'Primary turns', 100, 1000, 500, 50)}${sl('tNs', 'Secondary turns', 100, 1000, 100, 50)}${sl('tR', 'Load resistance (Ω)', 1, 100, 12)}${sl('tEff', 'Efficiency (%)', 90, 100, 98)}</div><svg id="tSvg" class="visual" viewBox="0 0 900 260" role="img" aria-label="Two coils on a shared iron core with different numbers of turns"></svg><div class="readout" id="labResult" role="status"></div><p>Ideal-transformer model with an optional efficiency setting. Concept only, not a design tool. Real transformers need correct ratings, insulation, protection, and qualified installation.</p><p class="challenge"><b>Safety:</b> Both sides of a real transformer can carry dangerous voltages. Never open or probe one.</p>`;
    const u = () => {
      const vp = +$('tVp').value,
        np = +$('tNp').value,
        ns = +$('tNs').value,
        r = +$('tR').value,
        eff = +$('tEff').value,
        c = Transformer.calc(vp, np, ns, r, eff);
      $('tNpValue').textContent = np;
      $('tNsValue').textContent = ns;
      $('tRValue').textContent = r + ' Ω';
      $('tEffValue').textContent = eff + ' %';
      const loops = n => Math.max(2, Math.min(10, Math.round(n / 100)));
      let g =
        '<rect x="330" y="40" width="240" height="180" rx="10" fill="none" stroke="#8da2be" stroke-width="22"/>';
      const coil = (x, n, col) => {
        let s = '';
        const k = loops(n),
          step = 150 / k;
        for (let i = 0; i < k; i++) {
          const y = 55 + i * step;
          s += `<ellipse cx="${x}" cy="${(y + step / 2).toFixed(1)}" rx="26" ry="${(step / 2 - 1).toFixed(1)}" fill="none" stroke="${col}" stroke-width="4"/>`;
        }
        return s;
      };
      g += coil(330, np, '#82e8d0') + coil(570, ns, '#ffda75');
      g += `<text x="330" y="244" text-anchor="middle" fill="#82e8d0" font-size="15">Primary: ${np} turns, ${vp} V</text><text x="570" y="244" text-anchor="middle" fill="#ffda75" font-size="15">Secondary: ${ns} turns, ${c.vs.toFixed(1)} V</text><text x="450" y="135" text-anchor="middle" fill="#cfe0f2" font-size="15">${c.type}</text>`;
      $('tSvg').innerHTML = g;
      out(
        `Vs = ${vp} × ${ns} ÷ ${np} = ${c.vs.toFixed(2)} V (${c.type}, ratio ${c.ratio.toFixed(2)}:1). Load current = ${c.vs.toFixed(2)} ÷ ${r} = ${c.is.toFixed(3)} A, output power = ${c.ps.toFixed(1)} W. Input power = ${c.pin.toFixed(1)} W, so primary current = ${c.ip.toFixed(3)} A and losses = ${c.loss.toFixed(1)} W.` +
          (Math.abs(c.vs - 24) < 0.01 && vp === 120 ? ' Goal reached: 24 V from 120 V!' : '')
      );
    };
    ['tVp'].forEach(id => ($(id).onchange = u));
    ['tNp', 'tNs', 'tR', 'tEff'].forEach(id => ($(id).oninput = u));
    u();
  }
};
if (typeof EXTRA !== 'undefined') {
  EXTRA.push({ after: 'single', lesson: TRANSFORMER_LESSON });
  POOLS.transformer = TRANSFORMER_POOL;
}
if (typeof EXTRA_LABS !== 'undefined') EXTRA_LABS.push(TRANSFORMER_LAB);
if (typeof module !== 'undefined')
  module.exports = { Transformer, TRANSFORMER_LESSON, TRANSFORMER_POOL, TRANSFORMER_LAB };
