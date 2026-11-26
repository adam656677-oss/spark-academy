// Checks the soft-starter well panel simulator: MAIN contactor, current-limited ramp, bypass, soft stop,
// backspin, the meter, and that every fault shows its symptom and its repair cures it.
const assert = require('node:assert/strict');
const { SoftStation, FAULTS, TP, FLA } = require('./softstart-sim.js');
let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('PASS ' + name);
};

t('normal start: MAIN closes, the starter ramps within its current limit, then BYPASS closes', () => {
  const s = new SoftStation();
  const order = [];
  let peak = 0;
  for (let i = 0; i < 800; i++) {
    s.step(0.05);
    for (const id of ['KM', 'KB']) if (s.k[id] && !order.includes(id)) order.push(id);
    if (s.ss.state === 'starting') peak = Math.max(peak, s.motor.amps[0]);
  }
  assert.deepEqual(order, ['KM', 'KB']);
  assert(s.running(), s.seq);
  assert(peak <= 3.5 * FLA * 1.02 && peak > 2.5 * FLA, 'held near the 3.5 x In current limit: ' + peak);
  const avg = s.motor.amps.reduce((a, b) => a + b) / 3;
  assert(avg > 0.85 * FLA && avg < 1.05 * FLA, 'running current near FLA: ' + avg);
  assert(s.ss.heat < 150);
});

t('soft stop ramps down before MAIN opens, then backspin blocks a restart', () => {
  const s = new SoftStation().run(40);
  s.hoa = 'O';
  s.run(1);
  assert(s.k.KM && !s.k.KB && s.ss.state === 'stopping', 'soft stop with the bypass open');
  s.run(15);
  assert(!s.k.KM, 'MAIN opens after the ramp');
  s.run(15);
  assert(s.motor.speed < -0.1, 'backspin');
  s.hoa = 'H';
  s.run(60);
  assert(!s.k.KM, 'no restart during the backspin time');
  s.run(160);
  assert(s.running(), 'restarts after it');
});

t('meter: live panel refuses ohms; thyristors block when healthy', () => {
  const s = new SoftStation().run(3);
  assert.equal(s.read('scr-1', 'OHM').text, 'LIVE');
  assert.equal(s.read('q0-line-ab', 'VAC').value, 480);
  s.q0.on = false;
  s.run(1);
  for (const id of ['scr-1', 'scr-2', 'scr-3']) assert.equal(s.read(id, 'OHM').value, Infinity);
  for (const id of Object.keys(TP)) for (const m of TP[id].modes) assert(s.read(id, m).text, id + ' ' + m);
});

const symptoms = {
  'ctl-breaker': s => {
    s.run(10);
    assert(!s.control() && s.read('block-ab', 'VAC').value === 480 && s.read('ctl-120', 'VAC').value === 0);
  },
  'phase-loss': s => {
    s.run(10);
    assert(!s.pm.contact && !s.k.KM);
    assert.equal(s.read('q0-line-ab', 'VAC').value, 480);
    assert.equal(s.read('q0-line-bc', 'VAC').value, 0);
  },
  'km-coil': s => {
    s.run(10);
    assert(s.ss.state === 'fault' && /no line voltage/.test(s.ss.fault));
  },
  'kb-coil': s => {
    s.run(400);
    assert(s.ss.state === 'fault' && /overheated/.test(s.ss.fault), s.seq);
  },
  scr: s => {
    s.run(10);
    assert(/thyristor/.test(s.ss.fault));
    s.q0.on = false;
    s.run(1);
    assert.equal(s.read('scr-2', 'OHM').value, 0.3);
    s.q0.on = true;
  },
  ilim: s => {
    s.run(40);
    assert(/too long/.test(s.ss.fault), s.seq);
  },
  'in-low': s => {
    s.run(900);
    assert(/thermal/.test(s.ss.fault), s.seq);
  },
  clock: s => {
    s.run(10);
    assert(!s.k.KM);
    s.hoa = 'H';
    s.run(30);
    assert(s.running());
    s.hoa = 'O';
    s.run(240);
    s.hoa = 'A';
  },
  backspin: s => {
    s.run(10);
    assert(!s.k.KM && s.read('tr1-contact', 'VAC').value === 120);
  },
  'hot-lug': s => {
    s.run(60);
    const a = s.motor.amps,
      avg = (a[0] + a[1] + a[2]) / 3;
    assert(Math.max(...a.map(x => Math.abs(x - avg))) / avg > 0.05);
  },
  ground: s => {
    s.run(10);
    assert(s.q0.tripped);
    s.run(1);
    assert(s.read('motor-meg', 'MEG').value < 1);
  }
};

t('there are 11 faults, each with a symptom test, four options and a repair', () => {
  assert.equal(FAULTS.length, 11);
  for (const f of FAULTS) {
    assert(symptoms[f.id], f.id);
    assert.equal(f.options.length, 4);
    assert(f.fix && f.fix.label && f.explain && f.report);
  }
});

for (const f of FAULTS)
  t('fault ' + f.id + ': shows its symptom, and the repair makes the well run on the bypass', () => {
    const s = new SoftStation();
    f.apply(s);
    symptoms[f.id](s);
    if (f.fix.loto) {
      s.q0.on = false;
      s.run(1);
    }
    f.fix.do(s);
    s.q0.on = true;
    s.resetTrips();
    s.hoa = 'A';
    s.run(280);
    assert(s.running(), f.id + ': ' + s.seq);
  });

console.log(`\n${n} passed`);
