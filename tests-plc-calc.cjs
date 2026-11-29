// Tests for the PLC Academy calculations and troubleshooting scenarios.
const assert = require('node:assert/strict');
const { PLCCalc: C } = require('./plc-calc.js');
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};

t('Sinking inputs need PNP (sourcing) sensors; sourcing inputs need NPN; dry contacts fit both', () => {
  assert.equal(C.wiring('sinking', 'pnp', true).reads, 1);
  assert.equal(C.wiring('sinking', 'npn', true).reads, 0);
  assert.equal(C.wiring('sourcing', 'npn', true).reads, 1);
  assert.equal(C.wiring('sourcing', 'pnp', true).reads, 0);
  assert.equal(C.wiring('sinking', 'dry', true).reads, 1);
  assert.equal(C.wiring('sourcing', 'dry', true).reads, 1);
  assert.equal(C.wiring('sinking', 'pnp', false).reads, 0);
  assert.equal(C.wiring('sinking', 'npn', true).compatible, false);
});

t(
  'Output modules: relay fits everything, transistor is DC only and needs a flyback diode on coils, triac is AC only',
  () => {
    for (const l of Object.keys(C.LOADS)) assert.equal(C.outputFit('relay', l, false).ok, true);
    assert.equal(C.outputFit('transistor', 'lamp_dc', false).ok, true);
    assert.equal(C.outputFit('transistor', 'sol_dc', false).ok, false);
    assert.equal(C.outputFit('transistor', 'sol_dc', true).ok, true);
    assert.equal(C.outputFit('transistor', 'lamp_ac', true).ok, false);
    assert.equal(C.outputFit('triac', 'lamp_ac', false).ok, true);
    assert.equal(C.outputFit('triac', 'lamp_dc', false).ok, false);
  }
);

t('Scaling: 4 to 20 mA counts to percent, and 16-bit integer math can overflow', () => {
  assert.equal(C.scaleReal(6400, 6400, 32000, 0, 100), 0);
  assert.equal(C.scaleReal(32000, 6400, 32000, 0, 100), 100);
  assert.equal(C.scaleReal(19200, 6400, 32000, 0, 100), 50);
  const small = C.scaleInt16(6700, 6400, 32000, 0, 100);
  assert.equal(small.overflow, false);
  const big = C.scaleInt16(19200, 6400, 32000, 0, 100);
  assert.equal(big.overflow, true, '(19200-6400)*100 = 1,280,000 does not fit in 16 bits');
  assert.notEqual(big.value, 50);
  assert.equal(C.toBits16(-1), '1111 1111 1111 1111');
});

t('A dual-channel E-stop stops the machine and notices a stuck contact; a single channel does not', () => {
  let s = { outputsOn: false };
  s = C.safetyStep(s, { estop: false, reset: true, stuck: 'none', dual: true }, 0.05);
  assert.equal(s.outputsOn, true);
  s = C.safetyStep(s, { estop: true, reset: false, stuck: 'none', dual: true }, 0.05);
  assert.equal(s.outputsOn, false);
  assert.equal(s.danger, false);
  // one contact stuck closed, dual channel: still stops, then flags the disagreement
  s = { outputsOn: false };
  s = C.safetyStep(s, { estop: false, reset: true, stuck: 'ch1', dual: true }, 0.05);
  s = C.safetyStep(s, { estop: true, reset: false, stuck: 'ch1', dual: true }, 0.05);
  assert.equal(s.outputsOn, false);
  for (let i = 0; i < 12; i++)
    s = C.safetyStep(s, { estop: true, reset: false, stuck: 'ch1', dual: true }, 0.05);
  assert.equal(s.latched, true);
  // the same failure on a single channel is dangerous
  let u = { outputsOn: false };
  u = C.safetyStep(u, { estop: false, reset: true, stuck: 'ch1', dual: false }, 0.05);
  u = C.safetyStep(u, { estop: true, reset: false, stuck: 'ch1', dual: false }, 0.05);
  assert.equal(u.danger, true);
});

t('Every troubleshooting scenario reproduces its symptom in the engine and has a valid answer', () => {
  assert(C.SCENARIOS.length >= 6);
  const ids = new Set();
  for (const sc of C.SCENARIOS) {
    assert(!ids.has(sc.id));
    ids.add(sc.id);
    assert(sc.options.length >= 3 && sc.correct >= 0 && sc.correct < sc.options.length, sc.id);
    assert(sc.explain && sc.symptom && sc.evidence, sc.id);
    const { rt } = C.runScenario(sc);
    const m = rt.mem;
    if (sc.id === 'stop-open') (assert.equal(m.MOTOR, false), assert.equal(m.STOP, false));
    if (sc.id === 'ovl') (assert.equal(m.MOTOR, false), assert.equal(m.OVL, false));
    if (sc.id === 'guard')
      (assert.equal(m['T1.ACC'], 0), assert.equal(m.LAMP === undefined || m.LAMP === false, true));
    if (sc.id === 'double-coil') (assert.equal(m.Y, false), assert.equal(m.A, true));
    if (sc.id === 'stuck-sensor') assert.equal(m['C1.ACC'], 1);
    if (sc.id === 'field-side') assert.equal(m.VALVE, true);
  }
});

console.log(`\n${n} passed`);
