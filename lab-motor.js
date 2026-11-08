const Motor = {
  field: (deg, reverse) => {
    const r = Math.PI / 180,
      ph = reverse ? [0, 240, 120] : [0, 120, 240],
      i = ph.map(k => Math.sin((deg - k) * r));
    let x = 0,
      y = 0;
    [0, 120, 240].forEach((a, j) => {
      x += i[j] * Math.cos(a * r);
      y += i[j] * Math.sin(a * r);
    });
    return { i, x, y, mag: Math.hypot(x, y), ang: (Math.atan2(y, x) / r + 360) % 360 };
  },
  sync: (f, p) => (120 * f) / p,
  rotor: (ns, slipPct) => ns * (1 - slipPct / 100)
};
const MOTOR_LAB = {
  id: 'motor',
  title: 'Rotating field in a motor',
  after: 'volts',
  render(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>How three phases make a rotating field</h3><p class="challenge">Goal: move the angle slider and watch the three coil currents change while the combined magnetic field keeps the same strength but turns. Then swap two phases and predict which way it turns.</p><div class="controls"><label>Phase order<select id="mSeq"><option value="0">A, B, C</option><option value="1">Two phases swapped (A, C, B)</option></select></label><label>Supply frequency<select id="mHz"><option value="60">60 Hz</option><option value="50">50 Hz</option></select></label><label>Number of poles<select id="mPoles"><option value="2">2</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option></select></label>${sl('mAngle', 'Electrical angle (°)', 0, 360, 0)}${sl('mSlip', 'Rotor slip under load (%)', 0, 10, 3, 0.5)}</div><svg id="mSvg" class="visual" viewBox="0 0 900 340" role="img" aria-label="Three stator coils and the combined rotating magnetic field arrow"></svg><div class="readout" id="labResult" role="status"></div><p>Teal means current in the positive direction and gold means the negative direction; stronger color means larger current. Concept only, not a wiring or winding diagram.</p><p class="challenge"><b>Safety:</b> Swapping two supply conductors reverses a real three-phase motor, but that is electrical work for qualified people with proper procedures. Never try it on live equipment.</p>`;
    const u = () => {
      const a = +$('mAngle').value,
        rev = $('mSeq').value === '1',
        f = +$('mHz').value,
        np = +$('mPoles').value,
        slip = +$('mSlip').value,
        fl = Motor.field(a, rev),
        ns = Motor.sync(f, np),
        rs = Motor.rotor(ns, slip);
      $('mAngleValue').textContent = a + '°';
      $('mSlipValue').textContent = slip + ' %';
      const cx = 230,
        cy = 170,
        R = 130,
        rad = Math.PI / 180;
      let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#0f2742" stroke="#8da2be" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="62" fill="#142c47" stroke="#506682" stroke-width="2" stroke-dasharray="6 5"/>`;
      [0, 120, 240].forEach((k, j) => {
        const v = fl.i[j],
          col = v >= 0 ? '#82e8d0' : '#ffda75',
          px = cx + R * Math.cos(k * rad),
          py = cy - R * Math.sin(k * rad),
          lx = cx + (R + 30) * Math.cos(k * rad),
          ly = cy - (R + 30) * Math.sin(k * rad);
        g += `<path d="M${cx} ${cy}L${px.toFixed(1)} ${py.toFixed(1)}" stroke="#506682" stroke-width="2"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="20" fill="${col}" fill-opacity="${(0.12 + 0.88 * Math.abs(v)).toFixed(2)}" stroke="${col}" stroke-width="3"/><text x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}" text-anchor="middle" fill="#cfe0f2" font-size="16">${'ABC'[j]}</text>`;
      });
      const len = (95 * fl.mag) / 1.5,
        ex = cx + len * Math.cos(fl.ang * rad),
        ey = cy - len * Math.sin(fl.ang * rad),
        hx = 8 * Math.cos((fl.ang + 150) * rad),
        hy = 8 * Math.sin((fl.ang + 150) * rad),
        gx = 8 * Math.cos((fl.ang - 150) * rad),
        gy = 8 * Math.sin((fl.ang - 150) * rad);
      g += `<path d="M${cx} ${cy}L${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="#fff" stroke-width="6"/><path d="M${ex.toFixed(1)} ${ey.toFixed(1)}l${(hx * 1.6).toFixed(1)} ${(-hy * 1.6).toFixed(1)}M${ex.toFixed(1)} ${ey.toFixed(1)}l${(gx * 1.6).toFixed(1)} ${(-gy * 1.6).toFixed(1)}" stroke="#fff" stroke-width="6"/><text x="${cx}" y="${cy + R + 28}" text-anchor="middle" fill="#bdcce0" font-size="14">White arrow: combined magnetic field</text>`;
      [0, 1, 2].forEach(j => {
        const v = fl.i[j],
          x = 520 + j * 90,
          h = 90 * v,
          col = v >= 0 ? '#82e8d0' : '#ffda75';
        g += `<path d="M${x - 30} ${cy}H${x + 30}" stroke="#506682"/><rect x="${x - 18}" y="${(v >= 0 ? cy - h : cy).toFixed(1)}" width="36" height="${Math.abs(h).toFixed(1)}" fill="${col}"/><text x="${x}" y="${cy - 110}" text-anchor="middle" fill="#cfe0f2" font-size="15">Phase ${'ABC'[j]}</text><text x="${x}" y="${cy + 112}" text-anchor="middle" fill="#bdcce0" font-size="13">${v.toFixed(2)}</text>`;
      });
      g += `<text x="520" y="${cy + 140}" fill="#bdcce0" font-size="13">Normalized instantaneous currents</text>`;
      $('mSvg').innerHTML = g;
      const nxt = Motor.field((a + 10) % 360, rev).ang,
        d = ((nxt - fl.ang + 540) % 360) - 180;
      out(
        `Currents A, B, C = ${fl.i.map(x => x.toFixed(2)).join(', ')}. Field strength = ${fl.mag.toFixed(2)} (constant), pointing at ${fl.ang.toFixed(0)}°. Increasing the angle turns the field ${d > 0 ? 'counterclockwise' : 'clockwise'}. Synchronous speed = 120 × ${f} ÷ ${np} = ${ns.toFixed(0)} rpm. With ${slip}% slip the rotor turns at about ${rs.toFixed(0)} rpm.`
      );
    };
    ['mSeq', 'mHz', 'mPoles'].forEach(id => ($(id).onchange = u));
    $('mAngle').oninput = $('mSlip').oninput = u;
    u();
  }
};
if (typeof EXTRA_LABS !== 'undefined') EXTRA_LABS.push(MOTOR_LAB);
if (typeof LAB_MAP !== 'undefined') LAB_MAP.motors = 'motor';
if (typeof POOLS !== 'undefined' && POOLS.motors)
  POOLS.motors.push({
    q: "What happens to a three-phase motor's rotating field when two of the three phase connections are swapped?",
    c: ['It rotates the opposite way', 'It stops', 'Nothing changes'],
    a: 0,
    w: 'Swapping two phases reverses the phase order, so the field turns the other direction.'
  });
if (typeof module !== 'undefined') module.exports = { Motor, MOTOR_LAB };
