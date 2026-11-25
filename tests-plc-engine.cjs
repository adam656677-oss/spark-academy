// Tests for the PLC engine: parsing, scans, timers, counters, one-shots, math wrap, power flow, Structured Text.
const assert = require('node:assert/strict');
const { PLCEngine: E } = require('./plc-engine.js');
let n = 0;
const t = (name, f) => {
  f();
  n++;
  console.log('PASS ' + name);
};
const run = (src, io, init) => new E.Runtime(E.parse(src), io, init);

t('A start/stop seal-in remembers, and a normally-closed STOP wired as 1 = not pressed drops it out', () => {
  const p = run('[XIC(START) | XIC(MOTOR)] XIC(STOP) XIC(OVL) OTE(MOTOR)', {
    inputs: ['START', 'STOP', 'OVL'],
    outputs: ['MOTOR']
  });
  const idle = { START: false, STOP: true, OVL: true };
  assert.equal(p.scan(idle).outputs.MOTOR, false);
  assert.equal(p.scan({ ...idle, START: true }).outputs.MOTOR, true);
  assert.equal(p.scan(idle).outputs.MOTOR, true, 'seal-in holds after START is released');
  assert.equal(p.scan({ ...idle, STOP: false }).outputs.MOTOR, false, 'STOP pressed');
  assert.equal(p.scan(idle).outputs.MOTOR, false, 'stays off until START again');
  p.scan({ ...idle, START: true });
  assert.equal(p.scan({ ...idle, OVL: false }).outputs.MOTOR, false, 'overload trip drops it out');
});

t('A broken STOP wire (reads 0) stops the motor, which is why stop buttons are normally closed', () => {
  const p = run('[XIC(START) | XIC(MOTOR)] XIC(STOP) OTE(MOTOR)', {
    inputs: ['START', 'STOP'],
    outputs: ['MOTOR']
  });
  p.scan({ START: true, STOP: true });
  assert.equal(p.scan({ START: false, STOP: true }).outputs.MOTOR, true);
  assert.equal(p.scan({ START: false, STOP: false }).outputs.MOTOR, false);
});

t('Series is AND, parallel is OR, XIO is NOT', () => {
  const and = run('XIC(A) XIC(B) OTE(Y)', { inputs: ['A', 'B'], outputs: ['Y'] });
  const or = run('[XIC(A) | XIC(B)] OTE(Y)', { inputs: ['A', 'B'], outputs: ['Y'] });
  const not = run('XIO(A) OTE(Y)', { inputs: ['A'], outputs: ['Y'] });
  for (const a of [false, true])
    for (const b of [false, true]) {
      assert.equal(and.scan({ A: a, B: b }).outputs.Y, a && b);
      assert.equal(or.scan({ A: a, B: b }).outputs.Y, a || b);
    }
  assert.equal(not.scan({ A: false }).outputs.Y, true);
  assert.equal(not.scan({ A: true }).outputs.Y, false);
});

t('XOR from two parallel paths of series contacts', () => {
  const x = run('[XIC(A) XIO(B) | XIO(A) XIC(B)] OTE(Y)', { inputs: ['A', 'B'], outputs: ['Y'] });
  for (const a of [false, true])
    for (const b of [false, true]) assert.equal(x.scan({ A: a, B: b }).outputs.Y, a !== b);
});

t('TON delays by its preset and resets the moment the rung goes false', () => {
  const p = run('XIC(IN) TON(T1,3s)\nXIC(T1.DN) OTE(LAMP)', { inputs: ['IN'], outputs: ['LAMP'] });
  let r;
  for (let i = 0; i < 29; i++) r = p.scan({ IN: true }, 100);
  assert.equal(r.outputs.LAMP, false);
  assert.equal(p.mem['T1.ACC'], 2900);
  r = p.scan({ IN: true }, 100);
  assert.equal(r.outputs.LAMP, true);
  assert.equal(p.mem['T1.DN'], true);
  p.scan({ IN: false }, 100);
  assert.equal(p.mem['T1.ACC'], 0);
  assert.equal(p.mem['T1.DN'], false);
});

t('TOF keeps the output on for its preset after the input drops', () => {
  const p = run('XIC(IN) TOF(T1,2s)\nXIC(T1.DN) OTE(FAN)', { inputs: ['IN'], outputs: ['FAN'] });
  p.scan({ IN: true }, 100);
  assert.equal(p.mem['T1.DN'], true);
  let r;
  for (let i = 0; i < 19; i++) r = p.scan({ IN: false }, 100);
  assert.equal(r.outputs.FAN, true);
  r = p.scan({ IN: false }, 100);
  assert.equal(r.outputs.FAN, false);
});

t('RTO holds its accumulated time when the rung goes false, and RES clears it', () => {
  const p = run('XIC(IN) RTO(T1,5s)\nXIC(RST) RES(T1)', { inputs: ['IN', 'RST'], outputs: [] });
  for (let i = 0; i < 20; i++) p.scan({ IN: true }, 100);
  p.scan({ IN: false }, 100);
  assert.equal(p.mem['T1.ACC'], 2000);
  for (let i = 0; i < 40; i++) p.scan({ IN: true }, 100);
  assert.equal(p.mem['T1.DN'], true);
  p.scan({ RST: true });
  assert.equal(p.mem['T1.ACC'], 0);
  assert.equal(p.mem['T1.DN'], false);
});

t('CTU counts rising edges only, sets DN at the preset, and RES clears it', () => {
  const p = run('XIC(PE) CTU(C1,3)\nXIC(C1.DN) OTE(FULL)\nXIC(RST) RES(C1)', {
    inputs: ['PE', 'RST'],
    outputs: ['FULL']
  });
  for (let k = 0; k < 2; k++) {
    p.scan({ PE: true });
    p.scan({ PE: true });
    p.scan({ PE: false });
  }
  assert.equal(p.mem['C1.ACC'], 2, 'holding the sensor on does not keep counting');
  assert.equal(p.scan({ PE: false }).outputs.FULL, false);
  p.scan({ PE: true });
  assert.equal(p.mem['C1.ACC'], 3);
  assert.equal(p.scan({ PE: true }).outputs.FULL, true);
  p.scan({ RST: true });
  assert.equal(p.mem['C1.ACC'], 0);
});

t('OTL latches and OTU unlatches, and the latch survives with no input', () => {
  const p = run('XIC(SET) OTL(Q)\nXIC(CLR) OTU(Q)\nXIC(Q) OTE(LAMP)', {
    inputs: ['SET', 'CLR'],
    outputs: ['LAMP']
  });
  assert.equal(p.scan({ SET: true }).outputs.LAMP, true);
  assert.equal(p.scan({}).outputs.LAMP, true);
  assert.equal(p.scan({ CLR: true }).outputs.LAMP, false);
});

t('A one-shot makes a push button toggle: press, release, press again', () => {
  const p = run(
    'XIC(PB) ONS(S1) XIO(LAMP) OTL(NEXT)\nXIC(PB) ONS(S2) XIC(LAMP) OTU(NEXT)\nXIC(NEXT) OTE(LAMP)',
    { inputs: ['PB'], outputs: ['LAMP'] }
  );
  const seq = [true, false, true, false, true].map(v => p.scan({ PB: v }).outputs.LAMP);
  assert.deepEqual(seq, [true, true, false, false, true]);
});

t('Comparisons and 16-bit integer math, including wrap-around on overflow', () => {
  const p = run('XIC(GO) ADD(32767,1,X)\nGRT(X,0) OTE(POS)\nLES(X,0) OTE(NEG)', {
    inputs: ['GO'],
    outputs: ['POS', 'NEG']
  });
  const r = p.scan({ GO: true });
  assert.equal(p.mem.X, -32768);
  assert.equal(r.outputs.NEG, true);
  assert.equal(r.outputs.POS, false);
  assert.equal(E.wrap16(40000), -25536);
});

t('Rungs run top to bottom, and a later rung sees what an earlier rung just wrote', () => {
  const p = run('XIC(A) OTE(B)\nXIC(B) OTE(C)', { inputs: ['A'], outputs: ['B', 'C'] });
  assert.equal(p.scan({ A: true }).outputs.C, true, 'same scan');
  const q = run('XIC(B) OTE(C)\nXIC(A) OTE(B)', { inputs: ['A'], outputs: ['B', 'C'] });
  assert.equal(q.scan({ A: true }).outputs.C, false, 'wrong order: one scan late');
  assert.equal(q.scan({ A: true }).outputs.C, true);
});

t('The last coil wins when two rungs drive the same output (the double-coil mistake)', () => {
  const p = run('XIC(A) OTE(Y)\nXIC(B) OTE(Y)', { inputs: ['A', 'B'], outputs: ['Y'] });
  assert.equal(p.scan({ A: true, B: false }).outputs.Y, false);
});

t('Power flow is reported for every element, for animation', () => {
  const p = run('[XIC(A) | XIC(B)] XIC(C) OTE(Y)', { inputs: ['A', 'B', 'C'], outputs: ['Y'] });
  const r = p.scan({ A: false, B: true, C: true });
  const f = r.flows[0];
  assert.deepEqual(f['r0.0.0.0'], { i: true, o: false });
  assert.deepEqual(f['r0.0.1.0'], { i: true, o: true });
  assert.equal(f['r0.0'].o, true);
  assert.equal(f['r0.2'].o, true);
});

t('Structured Text matches the ladder logic', () => {
  const src =
    '// seal-in\n[XIC(START) | XIC(MOTOR)] XIC(STOP) OTE(MOTOR)\nXIC(IN) TON(T1,3s)\nXIC(PE) CTU(C1,5)';
  const st = E.toST(E.parse(src));
  assert(st.includes('MOTOR := (START OR MOTOR) AND STOP;'), st);
  assert(st.includes('T1(IN := IN, PT := T#3s);'), st);
  assert(st.includes('C1(CU := PE, PV := 5);'), st);
  assert(st.includes('(* seal-in *)'));
});

t('Mistakes are reported with a line number and a plain message', () => {
  assert.throws(() => E.parse('XIC(A) OTE(Y)\nXYZ(B)'), /Line 2: Unknown instruction XYZ/);
  assert.throws(() => E.parse('XIC(A OTE(Y)'), /Line 1/);
  assert.throws(() => E.parse('TON(T1,soon)'), /preset must be a time/);
  assert.throws(() => E.parse('XIC(A,B) OTE(Y)'), /needs 1 value/);
  assert.throws(() => E.parse('[XIC(A) | XIC(B) OTE(Y)'), /Expected \| or \]/);
  assert.throws(() => E.parse('// only a comment'), /no rungs/);
});

t('Tag listing finds every tag in a program', () => {
  const tags = E.tagsOf(E.parse('XIC(A) TON(T1,1s)\nXIC(T1.DN) GRT(X,5) OTE(Y)'));
  assert.deepEqual(tags.sort(), ['A', 'T1', 'T1.DN', 'X', 'Y']);
});

console.log(`\n${n} passed`);
