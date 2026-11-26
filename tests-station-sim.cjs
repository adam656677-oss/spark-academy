// Checks the well station simulator: the autotransformer start sequence, the backspin lockout,
// the chemical feed interlock, the meter, and that every fault shows its symptom and its repair cures it.
const assert = require('node:assert/strict');
const { Station, FAULTS, TP, FLA } = require('./station-sim.js');
let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('PASS ' + name);
};
const runningOK = s => s.k.RN && !s.k.S1 && !s.k.S2 && s.motor.speed > 0.9;

t('normal start: 1S, then 2S on the tap, closed transition, then RUN', () => {
  const s = new Station();
  const order = [];
  let started = false;
  for (let i = 0; i < 400; i++) {
    s.step(0.05);
    for (const id of ['S1', 'S2', 'RN']) if (s.k[id] && !order.includes(id)) order.push(id);
    if (s.conn !== 'off') started = true;
    if (started && !runningOK(s))
      assert.notEqual(s.conn, 'off', 'the motor is never disconnected during the start');
  }
  assert.deepEqual(order, ['S1', 'S2', 'RN']);
  assert(runningOK(s), 'runs at full voltage');
  const avg = s.motor.amps.reduce((a, b) => a + b) / 3;
  assert(avg > 0.85 * FLA && avg < 1.05 * FLA, 'running current near full-load amps: ' + avg);
});

t('on the 65 % tap the line draws about tap squared of locked-rotor current', () => {
  const s = new Station();
  while (!s.k.S2) s.step(0.02);
  s.step(0.02);
  const lra = 6 * FLA;
  assert(Math.abs(s.line.amps[0] - 0.65 * 0.65 * lra) / (0.4225 * lra) < 0.1, 'line ' + s.line.amps[0]);
  assert(s.motor.amps[0] > s.line.amps[0] * 1.4, 'motor current is higher than line current on the tap');
});

t('backspin: after a stop the pump turns backwards and a restart waits for TR-1', () => {
  const s = new Station().run(40);
  s.hoa = 'O';
  s.run(25);
  assert(s.motor.speed < -0.1, 'the column spins the pump backwards');
  s.hoa = 'H';
  s.run(60);
  assert(!s.k.S1 && !s.k.RN, 'no restart during the lockout');
  s.run(130);
  assert(runningOK(s.run(20)), 'restarts after the backspin time');
});

t('chemical pumps run only after RUN is proven and the chlorinator delay', () => {
  const s = new Station().run(20);
  assert(runningOK(s) && !s.chem.fl && !s.chem.cl);
  s.run(40);
  assert(s.chem.fl && s.chem.cl);
  s.hoa = 'O';
  s.run(1);
  assert(!s.chem.fl && !s.chem.cl, 'they stop with the well');
});

t('meter: live panel refuses ohms; locked out panel reads coils', () => {
  const s = new Station().run(3);
  assert.equal(s.read('s1-coil', 'OHM').text, 'LIVE');
  assert.equal(s.read('q0-line-ab', 'VAC').value, 480);
  assert.equal(s.read('cpt-x', 'VAC').value, 120);
  s.q0.on = false;
  s.run(1);
  assert(Math.abs(s.read('s1-coil', 'OHM').value - 11.5) < 1);
  assert(s.read('motor-meg', 'MEG').value > 100);
  for (const id of Object.keys(TP)) for (const m of TP[id].modes) assert(s.read(id, m).text, id + ' ' + m);
});

const symptoms = {
  'cpt-fuse': s => {
    s.run(20);
    assert(!s.control());
    assert.equal(s.read('cpt-x', 'VAC').value, 120);
    assert.equal(s.read('f3-load', 'VAC').value, 0);
  },
  'phase-loss': s => {
    s.run(20);
    assert(!s.pm.contact && !s.k.S1);
    assert.equal(s.read('q0-line-ab', 'VAC').value, 480);
    assert.equal(s.read('q0-line-bc', 'VAC').value, 0);
  },
  backspin: s => {
    s.run(20);
    assert(!s.k.S1);
    assert.equal(s.read('tr1-contact', 'VAC').value, 120);
  },
  transition: s => {
    s.run(120);
    assert(s.at.thermo, 'the autotransformer overheats');
    assert(!s.k.RN);
  },
  's1-coil': s => {
    s.run(20);
    assert(!s.k.S1 && !s.k.S2);
    assert.equal(s.read('s1-coil', 'VAC').value, 120);
    s.q0.on = false;
    s.run(1);
    assert.equal(s.read('s1-coil', 'OHM').value, Infinity);
    s.q0.on = true;
  },
  'rn-coil': s => {
    s.run(150);
    assert(s.ol.tripped || s.at.thermo, 'it drops out on the overload or the autotransformer thermal switch');
    assert.equal(s.read('rn-coil', 'VAC').value, 0);
    assert(!s.k.RN);
  },
  'hot-lug': s => {
    s.run(60);
    const a = s.motor.amps,
      avg = (a[0] + a[1] + a[2]) / 3;
    assert(Math.max(...a.map(x => Math.abs(x - avg))) / avg > 0.05, 'unbalance over 5 %');
    assert(s.lugTemp > 20);
  },
  clock: s => {
    s.run(20);
    assert(!s.k.S1, 'no start in AUTO');
    s.hoa = 'H';
    s.run(20);
    assert(runningOK(s), 'starts in HAND');
    s.hoa = 'O';
    s.run(240);
    s.hoa = 'A';
  },
  jumper: s => {
    s.hoa = 'O';
    s.run(5);
    assert(s.chem.fl && s.chem.cl, 'chemical pumps run with the well off');
    s.hoa = 'A';
  },
  fluoride: s => {
    s.run(60);
    assert(runningOK(s) && s.chem.mmpTripped && !s.chem.fl && s.chem.cl);
  },
  ground: s => {
    s.run(10);
    assert(s.q1.tripped);
    s.q0.on = false;
    s.run(1);
    assert(s.read('motor-meg', 'MEG').value < 1);
    s.q0.on = true;
  }
};

t('there are 11 faults, each with a symptom test, four options and a repair', () => {
  assert.equal(FAULTS.length, 11);
  for (const f of FAULTS) {
    assert(symptoms[f.id], 'symptom test for ' + f.id);
    assert.equal(f.options.length, 4);
    assert(f.fix && f.fix.label && f.explain && f.report);
  }
});

for (const f of FAULTS)
  t('fault ' + f.id + ': shows its symptom, and the repair makes the well run with chemical feed', () => {
    const s = new Station();
    f.apply(s);
    symptoms[f.id](s);
    if (f.fix.loto) {
      s.q0.on = false;
      s.run(1);
    }
    f.fix.do(s);
    s.q0.on = true;
    s.resetTrips();
    s.at.temp = Math.min(s.at.temp, 40);
    s.at.thermo = false;
    s.hoa = 'A';
    s.run(260);
    assert(runningOK(s), f.id + ' runs after the repair: ' + s.seq);
    assert(s.chem.fl && s.chem.cl, f.id + ' feeds chemicals after the repair');
    assert(!s.chem.jumper);
  });

console.log(`\n${n} passed`);
