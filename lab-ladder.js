const Ladder = {
  scan: (s, i) => {
    const pass = !!(i.start || s.motor),
      afterStop = pass && !i.stop,
      motor = afterStop && !i.trip;
    return { pass, afterStop, motor };
  }
};
const LADDER_LESSON = {
  id: 'seal',
  title: 'Ladder logic: start/stop with a seal-in',
  group: 'Controls and automation',
  kids: 'A PLC can remember. In a start/stop circuit you tap START once and the machine keeps running until you press STOP. The PLC remembers that it is running.',
  adult:
    "The classic start/stop rung puts a normally open START contact in parallel with a normally open MOTOR contact, in series with a normally closed STOP contact, an overload contact, and the MOTOR output coil. Pressing START energizes the coil. The coil's own contact then seals in the branch, so releasing START keeps the output on. Pressing STOP or an overload trip opens the series path and the coil drops out. The seal-in works because the PLC remembers the output state between scans. Stop buttons are commonly wired normally closed so a broken wire tends to stop the motor. This is a learning example only: real stop and emergency-stop functions need properly designed hardwired or safety-rated circuits, and a PLC stop is not electrical isolation.",
  steps: [
    'START is a momentary button. While it is held, its normally open contact is closed.',
    'With START closed and the STOP and overload contacts closed, the rung is true and the MOTOR coil turns on.',
    'The MOTOR contact in parallel with START closes too. It now carries the rung even after START is released.',
    'STOP (normally closed) or an overload trip opens the series path. The rung goes false and the coil drops out, so the seal-in releases.'
  ],
  example:
    'Scan 1: START is held and STOP is not pressed, so MOTOR turns on. Scan 2: START is released, but the MOTOR contact from scan 1 is closed, so MOTOR stays on. Scan 3: STOP is pressed, so MOTOR turns off.',
  question: 'After START is pressed and released, what keeps the motor output on in a seal-in rung?',
  choices: ['A MOTOR contact in parallel with START', 'Holding START down', 'The STOP button'],
  correct: 0,
  why: 'The MOTOR contact in parallel with START keeps the rung true after START is released.',
  lab: 'ladder',
  source: 'https://www.allaboutcircuits.com/technical-articles/ladder-logic-programmable-logic-controller/'
};
const LADDER_POOL = [
  {
    q: 'In the start/stop rung, what happens when STOP is pressed while the motor is running?',
    c: [
      'The rung opens and the motor output turns off',
      'Nothing; the seal-in keeps it on',
      'START turns on twice'
    ],
    a: 0,
    w: 'STOP is in series with the rung, so opening it drops out the coil.'
  },
  {
    q: 'Why is a stop button commonly wired as a normally closed contact?',
    c: [
      'A broken wire or loose connection opens the circuit and tends to stop the motor',
      'It uses less electricity',
      'It makes the motor faster'
    ],
    a: 0,
    w: 'A fault that opens the circuit tends to stop the motor instead of leaving it running.'
  },
  {
    q: 'START and STOP are both pressed in this rung. The motor output…',
    c: ['Stays off because STOP is in series', 'Turns on because START wins', 'Runs at double speed'],
    a: 0,
    w: 'Series contacts all have to be closed, so an open STOP contact makes the rung false.'
  }
];
const LADDER_LAB = {
  id: 'ladder',
  title: 'Ladder: start/stop seal-in',
  after: 'plc',
  render(p, h) {
    const { $, out } = h;
    p.innerHTML = `<h3>Ladder logic: start/stop seal-in</h3><p class="challenge">Goal: start the motor, release START, run a scan, and explain why it stays on. Then press STOP and scan again.</p><div class="controls"><button id="lStart" aria-pressed="false">Hold START</button> <button id="lStop" aria-pressed="false">Hold STOP</button> <label><input id="lTrip" type="checkbox"> Overload tripped</label></div><svg id="lSvg" class="visual" viewBox="0 0 900 300" role="img" aria-label="Start stop ladder rung with a seal-in contact"></svg><div class="row"><button id="lScan">Run one scan</button><button id="lReset">Reset</button></div><div class="readout" id="labResult" role="status"></div><p>The diagram previews what the next scan would do. The motor output only changes when you run a scan, because the PLC remembers the last output between scans.</p><p class="challenge"><b>Learning example only.</b> Real stop and emergency-stop functions need properly designed hardwired or safety-rated circuits. A PLC stop is not electrical isolation.</p>`;
    const st = { motor: false, scans: 0, start: false, stop: false };
    const ok = on => (on ? '#82e8a4' : '#706962');
    const draw = () => {
      const trip = $('lTrip').checked,
        r = Ladder.scan(st, { start: st.start, stop: st.stop, trip });
      const w = (d, on) => `<path d="${d}" fill="none" stroke="${ok(on)}" stroke-width="5"/>`;
      const box = (x, y, label, closed, nc) =>
        `<rect x="${x}" y="${y - 22}" width="60" height="44" rx="6" fill="${closed ? '#3b3733' : '#3c3835'}" stroke="${closed ? '#82e8a4' : '#b0a79b'}" stroke-width="2"/><text x="${x + 30}" y="${y - 30}" text-anchor="middle" fill="#eae3d7" font-size="13">${label}</text><text x="${x + 30}" y="${y + 5}" text-anchor="middle" fill="#faf9f7" font-size="${nc ? 13 : 15}">${nc ? '|/|' : '| |'}</text><text x="${x + 30}" y="${y + 40}" text-anchor="middle" fill="#ddd2c0" font-size="12">${closed ? 'closed' : 'open'}</text>`;
      let g = `<path d="M40 40V260M860 40V260" stroke="#eae3d7" stroke-width="6"/>`;
      g +=
        w('M40 100H140', true) +
        w('M140 100H190', true) +
        w('M250 100H300', st.start) +
        w('M140 100V200H190', true) +
        w('M250 200H300V100', st.motor);
      g +=
        w('M300 100H360', r.pass) +
        w('M420 100H480', r.afterStop) +
        w('M540 100H734', r.motor) +
        w('M786 100H860', r.motor);
      g +=
        box(190, 100, 'START (NO)', st.start, false) +
        box(190, 200, 'MOTOR (NO)', st.motor, false) +
        box(360, 100, 'STOP (NC)', !st.stop, true) +
        box(480, 100, 'OVERLOAD (NC)', !trip, true);
      g += `<circle cx="760" cy="100" r="26" fill="${r.motor ? '#3b3733' : '#3c3835'}" stroke="${r.motor ? '#82e8a4' : '#b0a79b'}" stroke-width="3"/><text x="760" y="106" text-anchor="middle" fill="#faf9f7" font-size="16">( )</text><text x="760" y="64" text-anchor="middle" fill="#eae3d7" font-size="13">MOTOR coil</text><text x="760" y="146" text-anchor="middle" fill="#ddd2c0" font-size="12">${r.motor ? 'would be ON' : 'would be OFF'}</text>`;
      $('lSvg').innerHTML = g;
      out(
        `Stored motor output from the last scan: ${st.motor ? 'ON' : 'OFF'}. If you run a scan now, it becomes ${r.motor ? 'ON' : 'OFF'}. Scans run: ${st.scans}. ` +
          (st.motor && !st.start && r.motor
            ? 'The MOTOR contact is carrying the rung, so START is no longer needed.'
            : !r.pass
              ? 'No path from the left rail: neither START nor the MOTOR contact is closed.'
              : !r.afterStop
                ? 'STOP is open, so the series path is broken.'
                : trip
                  ? 'The overload contact is open, so the coil cannot turn on.'
                  : '')
      );
    };
    const tog = (id, key) => {
      $(id).onclick = () => {
        st[key] = !st[key];
        $(id).setAttribute('aria-pressed', st[key]);
        draw();
      };
    };
    tog('lStart', 'start');
    tog('lStop', 'stop');
    $('lTrip').onchange = draw;
    $('lScan').onclick = () => {
      const r = Ladder.scan(st, { start: st.start, stop: st.stop, trip: $('lTrip').checked });
      st.motor = r.motor;
      st.scans++;
      draw();
    };
    $('lReset').onclick = () => {
      st.motor = false;
      st.scans = 0;
      st.start = false;
      st.stop = false;
      $('lTrip').checked = false;
      $('lStart').setAttribute('aria-pressed', 'false');
      $('lStop').setAttribute('aria-pressed', 'false');
      draw();
    };
    draw();
  }
};
if (typeof EXTRA !== 'undefined') {
  EXTRA.push({ after: 'plc', lesson: LADDER_LESSON });
  POOLS.seal = LADDER_POOL;
}
if (typeof EXTRA_LABS !== 'undefined') EXTRA_LABS.push(LADDER_LAB);
if (typeof module !== 'undefined') module.exports = { Ladder, LADDER_LESSON, LADDER_POOL, LADDER_LAB };
