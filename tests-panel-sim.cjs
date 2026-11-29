// Tests for the panel simulator and the well pump panel designs.
const assert = require('node:assert/strict');
const { PanelSim: P } = require('./panel-sim.js');
const { PanelDesigns: D } = require('./panel-designs.js');
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const panel = (adv = false) => {
  const d = D.design(adv);
  return new P.Panel({ components: d.components, wires: d.wires, fla: d.fla });
};
const run = (p, secs, dt = 0.1) => {
  for (let i = 0; i < secs / dt; i++) p.step(dt);
};
const near = (v, want, tol, msg) =>
  assert(Math.abs(v - want) <= tol, `${msg}: ${v} not within ${tol} of ${want}`);

t('The reference panel has 480 V on the main breaker and 120 V of control power', () => {
  const p = panel();
  near(p.measure('Q1.T1', 'Q1.T2', 'VAC').value, 480, 2, 'L1-L2');
  near(p.measure('Q1.T2', 'Q1.T3', 'VAC').value, 480, 2, 'L2-L3');
  near(p.measure('Q1.T1', 'TBPE.top', 'VAC').value, 277, 2, 'L1-ground');
  near(p.measure('TR1.X1', 'TR1.X2', 'VAC').value, 120, 1, 'transformer secondary');
  near(p.measure('F3.2', 'TBN.top', 'VAC').value, 120, 1, 'after F3');
  assert.equal(p.measure('TR1.X2', 'TBPE.top', 'VAC').value, 0, 'X2 is bonded to ground');
  assert.equal(p.get('PM1').s.ok, true);
});

t('Off does nothing; Hand runs the motor forwards and lights RUN; Auto follows the pressure switch', () => {
  const p = panel();
  assert.equal(p.get('K1').s.closed, false);
  p.set('S1', { pos: 'H' });
  assert.equal(p.get('K1').s.closed, true);
  assert.equal(p.motor().s.run, 1);
  assert.equal(p.motor().s.dir, 1);
  assert.equal(p.get('PL1').s.lit, true);
  p.set('S1', { pos: 'A' });
  assert.equal(p.get('K1').s.closed, false, 'pressure switch open');
  p.set('PS1', { closed: true });
  assert.equal(p.get('K1').s.closed, true, 'pressure switch closed');
  p.set('PS1', { closed: false });
  assert.equal(p.motor().s.run, 0);
});

t('Normal running current is the motor FLA, after a short inrush', () => {
  const p = panel();
  p.set('S1', { pos: 'H' });
  p.step(0.1);
  assert(p.motor().s.amps[0] > 40, 'inrush is several times FLA');
  run(p, 3);
  near(p.measure('M1.T1', null, 'AMP').value, 9.6, 0.2, 'running amps');
  run(p, 120);
  assert.equal(p.get('OL1').s.tripped, false, 'a correctly set overload does not trip at FLA');
});

t('The ohmmeter refuses live circuits, and reads a coil with the power off', () => {
  const p = panel();
  assert.equal(p.measure('K1.A1', 'K1.A2', 'OHM').text, 'DANGER');
  p.set('Q1', { on: false });
  near(p.measure('K1.A1', 'K1.A2', 'OHM').value, 28, 0.1, 'coil resistance');
  near(p.measure('TBU.top', 'TBV.top', 'OHM').value, 3.4, 0.1, 'winding through the terminal strip');
  assert.equal(p.measure('TBU.top', 'TBPE.top', 'OHM').text, 'OL');
});

t('A short from X1 to X2 blows the control fuse, not the main breaker', () => {
  const p = panel();
  p.wires.push({ a: 'F3.2', b: 'TBN.top' });
  p.solve();
  assert.equal(p.get('F3').s.blown, true);
  assert.equal(p.get('Q1').s.tripped, false);
  assert(p.events.some(e => /Short circuit/.test(e)));
});

t('Class 10 overload: locked rotor trips within 10 s; a low setting trips at normal current, slowly', () => {
  const p = panel();
  p.set('S1', { pos: 'H' });
  run(p, 3);
  p.utility.lost = 'L3';
  // the phase monitor is wired in the control circuit, so bypass it to see the overload alone
  p.wires.push({ a: 'F3.2', b: 'TBC.top' });
  let tTrip = null;
  for (let i = 0; i < 300 && tTrip === null; i++) {
    p.step(0.1);
    if (p.get('OL1').s.tripped) tTrip = i * 0.1;
  }
  assert(tTrip !== null && tTrip <= 10, 'single-phasing tripped after ' + tTrip + ' s');
  const q = panel();
  q.set('OL1', { set: 7.0 });
  q.set('S1', { pos: 'H' });
  let t2 = null;
  for (let i = 0; i < 6000 && t2 === null; i++) {
    q.step(0.1);
    if (q.get('OL1').s.tripped) t2 = i * 0.1;
  }
  assert(t2 !== null && t2 > 15 && t2 < 600, 'low setting tripped after ' + t2 + ' s');
});

t(
  'A missing phase or a phase reversal opens the phase monitor contact, so the contactor cannot start',
  () => {
    const p = panel();
    p.utility.lost = 'L2';
    p.set('S1', { pos: 'H' });
    assert.equal(p.get('PM1').s.ok, false);
    assert.equal(p.get('K1').s.closed, false);
    const q = panel();
    q.utility.sequence = 'ACB';
    q.set('S1', { pos: 'H' });
    assert.equal(q.get('PM1').s.why, 'phase reversal');
    assert.equal(q.motor().s.run, 0);
  }
);

t('A 24 V coil on 120 V control burns out', () => {
  const d = D.design();
  d.components.find(c => c.id === 'K1').params = { coilV: 24 };
  const p = new P.Panel({ components: d.components, wires: d.wires });
  p.set('S1', { pos: 'H' });
  assert.equal(p.get('K1').s.burnt, true);
  assert.equal(p.motor().s.run, 0);
});

t('The dry-run relay trips on underload when the well runs dry', () => {
  const p = panel(true);
  p.set('S1', { pos: 'H' });
  run(p, 4);
  assert.equal(p.motor().s.run, 1);
  p.plant.dry = true;
  run(p, 8);
  assert.equal(p.get('PR1').s.ok, false);
  assert.equal(p.motor().s.run, 0);
});

t('Every faulty cabinet shows its symptom, and its fix makes Hand work again', () => {
  for (const f of D.FAULTS) {
    const p = panel();
    f.apply(p);
    p.solve();
    p.set('S1', { pos: f.id === 'auto-wire' ? 'A' : 'H' });
    p.set('PS1', { closed: true });
    run(p, f.id === 'ol-low' ? 400 : 3);
    const m = p.motor().s;
    if (f.id === 'reverse') assert.equal(m.dir, -1, f.id);
    else if (f.id === 'ground') assert.equal(p.get('Q1').s.tripped, true, f.id);
    else if (f.id === 'ol-low') assert.equal(p.get('OL1').s.tripped, true, f.id);
    else assert.equal(m.run, 0, f.id + ' should not run');
    assert(f.options.length >= 3 && f.correct < f.options.length && f.explain && f.hint, f.id);
    f.fix.do(p);
    p.set('Q1', { tripped: false, on: true });
    p.set('OL1', { tripped: false, heat: 0 });
    p.set('S1', { pos: 'H' });
    run(p, 3);
    assert.equal(p.motor().s.run, 1, f.id + ' fixed');
    assert.equal(p.motor().s.dir, 1, f.id + ' fixed direction');
  }
});

t('The wiring check accepts the reference, lists missing wires, and catches miswires', () => {
  const d = D.design();
  const ok = P.checkWiring(d, d.wires, d.wires);
  assert.equal(ok.ok, true);
  const less = d.fixed.concat(d.student.slice(1));
  const r1 = P.checkWiring(d, d.wires, less);
  assert.equal(r1.ok, false);
  assert.equal(r1.missing.length, 1);
  const bad = d.wires.concat([{ a: 'Q1.T1', b: 'TBN.top' }]);
  const r2 = P.checkWiring(d, d.wires, bad);
  assert.equal(r2.wrong.length, 1);
  const fixedOnly = P.checkWiring(d, d.wires, d.fixed);
  assert(fixedOnly.total > 10 && fixedOnly.done < fixedOnly.total);
});

t('The parts bin has a right part for every slot and explains every wrong part', () => {
  const slots = Object.entries(D.LAYOUT)
    .filter(([, l]) => l.slot)
    .map(([id]) => id);
  for (const s of slots)
    assert(
      D.PARTS.some(p => (p.ok || []).includes(s)),
      s
    );
  for (const p of D.PARTS) assert(p.ok || p.wrong, p.id);
});

console.log(`\n${n} passed`);
