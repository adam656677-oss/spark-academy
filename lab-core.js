// The nine original labs. Each renders into the lab panel p using the helpers h.
const CORE_LABS = {
  circuit(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>Light the lamp</h3><p>Predict whether the lamp will light, then change the switch. Ideal series circuit.</p><div class="lab-layout"><svg class="visual" viewBox="0 0 440 260" role="img" aria-label="Source, switch and lamp in a series loop"><path d="M70 130V55H350V205H70V130" stroke="#7fe8de" stroke-width="5" fill="none"/><circle cx="70" cy="130" r="30" fill="#152c49" stroke="#8da2be" stroke-width="3"/><text x="70" y="139" text-anchor="middle" fill="#fff" font-size="26">+</text><circle id="dLamp" cx="350" cy="130" r="35" fill="#3b4c65" stroke="#8da2be" stroke-width="3"/><path d="M170 55h70" stroke="#091a2d" stroke-width="12"/><path id="dSwitch" d="M170 55l65-30" stroke="#ffda75" stroke-width="5"/></svg><div><button id="sw" aria-pressed="false">Close switch</button><div id="labResult" class="readout" role="status"></div><p>Conceptual only, not a construction guide.</p></div></div>`;
    let c = false;
    out('Open path: no steady current in this ideal model.');
    $('sw').onclick = () => {
      c = !c;
      $('sw').setAttribute('aria-pressed', c);
      $('sw').textContent = c ? 'Open switch' : 'Close switch';
      $('dLamp').setAttribute('fill', c ? '#ffda75' : '#3b4c65');
      $('dSwitch').setAttribute('d', c ? 'M170 55h70' : 'M170 55l65-30');
      out(
        c
          ? 'Goal reached: the complete path allows current; the lamp lights.'
          : 'Open path: no steady current in this ideal model.'
      );
    };
  },
  split(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>Home power: 120/240 V</h3><p class="challenge">Goal: find an angle where Hot 1 is at its positive peak. Predict Hot 2 and the voltage between the hots, then check.</p><div class="controls">${sl('sAngle', 'Electrical angle (°)', 0, 360, 0)}</div><svg id="splitChart" class="visual" viewBox="0 0 900 260" role="img" aria-label="Two hot voltages opposite in polarity and the larger voltage between them"></svg><div class="readout" id="labResult" role="status"></div><p>Nominal 120 V RMS from each hot to neutral (about 170 V peak). Concept only, not a wiring diagram. Hot 1 is solid, Hot 2 dashed, and the voltage between the hots dotted.</p>`;
    const u = () => {
      const a = +$('sAngle').value,
        s = Physics.split(a),
        pk = 120 * Math.SQRT2;
      $('sAngleValue').textContent = a + '°';
      let g = '<path d="M45 130H865" stroke="#506682"/>';
      [
        ['#82e8d0', 'l1', 'Hot 1 to neutral', 'none', 0],
        ['#ffda75', 'l2', 'Hot 2 to neutral', '12 6', 200],
        ['#bfa6ff', 'l12', 'Hot 1 to Hot 2', '3 6', 420]
      ].forEach(([c, k, t, d, tx]) => {
        let pth = '';
        for (let x = 0; x <= 800; x += 2)
          pth +=
            (x ? 'L' : 'M') +
            (45 + x) +
            ' ' +
            (130 - (85 * Physics.split((x / 800) * 360)[k]) / 2).toFixed(2) +
            ' ';
        g += `<path d="${pth}" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="${d}"/><text x="${45 + tx}" y="24" fill="${c}" font-size="15">${t}</text>`;
      });
      g += `<path d="M${45 + (a / 360) * 800} 35V225" stroke="#fff"/><text x="45" y="250" fill="#bdcce0">0°</text><text x="430" y="250" fill="#bdcce0">180°</text><text x="810" y="250" fill="#bdcce0">360°</text>`;
      $('splitChart').innerHTML = g;
      out(
        `Hot 1 = ${(pk * s.l1).toFixed(0)} V, Hot 2 = ${(pk * s.l2).toFixed(0)} V, between the hots = ${(pk * s.l12).toFixed(0)} V (instantaneous). The peak between the hots is about 339 V, which is about 240 V RMS.`
      );
    };
    $('sAngle').oninput = u;
    u();
  },
  ohm(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>Current challenge</h3><p class="challenge">Goal: reach exactly 20 mA in an ideal resistor (I = V ÷ R). Can you find two solutions?</p><div class="controls">${sl('voltage', 'Voltage (V)', 1, 12, 6)}${sl('resistance', 'Resistance (Ω)', 100, 1000, 500, 10)}</div><div class="readout" id="labResult" role="status"></div>`;
    const u = () => {
      const v = +$('voltage').value,
        r = +$('resistance').value,
        i = Physics.current(v, r);
      $('voltageValue').textContent = v + ' V';
      $('resistanceValue').textContent = r + ' Ω';
      out(
        `I = ${v} ÷ ${r} = ${(i * 1000).toFixed(2)} mA. P = ${(v * i).toFixed(3)} W. ` +
          (Math.abs(i - 0.02) < 1e-8 ? 'Target reached!' : 'Adjust the sliders to reach 20 mA.')
      );
    };
    $('voltage').oninput = $('resistance').oninput = u;
    u();
  },
  network(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>One path or two branches?</h3><p class="challenge">Predict which connection draws more source current, then compare. Ideal 6 V DC source.</p><div class="controls"><label>Connection<select id="connection"><option value="series">Series</option><option value="parallel">Parallel</option></select></label>${sl('r1', 'R1 (Ω)', 100, 1000, 100, 100)}${sl('r2', 'R2 (Ω)', 100, 1000, 100, 100)}</div><div class="readout" id="labResult" role="status"></div>`;
    const u = () => {
      const a = +$('r1').value,
        b = +$('r2').value,
        m = $('connection').value,
        e = Physics.equivalent(a, b, m);
      $('r1Value').textContent = a + ' Ω';
      $('r2Value').textContent = b + ' Ω';
      out(
        `Equivalent resistance = ${e.toFixed(1)} Ω. Source current = ${((6 / e) * 1000).toFixed(1)} mA. ` +
          (m === 'series'
            ? `Voltage across R1 = ${((6 * a) / e).toFixed(2)} V; across R2 = ${((6 * b) / e).toFixed(2)} V.`
            : `Branch currents: ${(6000 / a).toFixed(1)} mA and ${(6000 / b).toFixed(1)} mA.`)
      );
    };
    $('r1').oninput = $('r2').oninput = $('connection').onchange = u;
    u();
  },
  led(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>LED explorer</h3><p class="challenge">Goal: 10 mA with a 5 V source, a 2 V fixed LED drop, and a series resistor.</p><div class="controls"><label><input id="forward" type="checkbox" checked> Forward polarity</label>${sl('ledR', 'Series resistor (Ω)', 100, 1000, 500, 10)}</div><span id="ledLamp" class="lamp" role="img" aria-label="LED off"></span><div class="readout" id="labResult" role="status"></div><p>Simplified: reverse current is treated as zero. Real LEDs can be damaged by reverse voltage or excess current.</p>`;
    const u = () => {
      const r = +$('ledR').value,
        f = $('forward').checked,
        i = Physics.led(5, r, f);
      $('ledRValue').textContent = r + ' Ω';
      $('ledLamp').classList.toggle('on', i > 0);
      $('ledLamp').setAttribute('aria-label', i > 0 ? 'LED on' : 'LED off');
      out(
        `LED current ≈ ${(i * 1000).toFixed(2)} mA. ` +
          (!f
            ? 'Reverse polarity: off in this simple model.'
            : Math.abs(i - 0.01) < 1e-8
              ? 'Goal reached! (5 − 2) ÷ 300 = 0.010 A.'
              : 'Adjust resistance to reach 10 mA.')
      );
    };
    $('forward').onchange = $('ledR').oninput = u;
    u();
  },
  capacitor(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>Charge a capacitor</h3><p>Scrub time on an ideal 5 V RC circuit with C = 1,000 µF.</p><div class="controls">${sl('capTime', 'Elapsed time (s)', 0, 5, 0, 0.1)}${sl('capR', 'Resistance (Ω)', 500, 2000, 1000, 100)}</div><div class="meter" role="meter" aria-label="Capacitor voltage" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0" id="meter"><span id="fill"></span></div><div class="readout" id="labResult" role="status"></div><button id="goal">Jump to one time constant</button><p>Real capacitors can hold hazardous energy after power is removed.</p>`;
    const u = () => {
      const t = +$('capTime').value,
        r = +$('capR').value,
        c = 0.001,
        v = Physics.capacitor(5, r, c, t);
      $('capTimeValue').textContent = t.toFixed(1) + ' s';
      $('capRValue').textContent = r + ' Ω';
      $('fill').style.width = (v / 5) * 100 + '%';
      $('meter').setAttribute('aria-valuenow', v.toFixed(3));
      out(
        `RC = ${(r * c).toFixed(1)} s. Capacitor voltage = ${v.toFixed(3)} V (${((v / 5) * 100).toFixed(1)}% of supply). Stored energy = ${(0.5 * c * v * v * 1000).toFixed(2)} mJ.`
      );
    };
    $('capTime').oninput = $('capR').oninput = u;
    $('goal').onclick = () => {
      $('capTime').value = +$('capR').value * 0.001;
      u();
    };
    u();
  },
  phase(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>From one wave to three</h3><p>Normalized instantaneous voltages versus electrical angle. Not a wiring diagram or RMS measurement.</p><div class="controls"><label>Waveforms<select id="mode"><option value="1">Single-phase</option><option value="3">Balanced three-phase</option></select></label>${sl('angle', 'Electrical angle (°)', 0, 360, 0)}</div><svg id="chart" class="visual" viewBox="0 0 900 260" role="img" aria-label="Normalized AC voltage versus electrical angle"></svg><div class="readout" id="labResult" role="status"></div><p>Phase A is solid, B dashed, C dotted.</p>`;
    const u = () => {
      const n = +$('mode').value,
        a = +$('angle').value,
        v = Physics.phases(a);
      $('angleValue').textContent = a + '°';
      let s = '<path d="M45 130H865" stroke="#506682"/>';
      ['#82e8d0', '#ffda75', '#bfa6ff'].slice(0, n).forEach((c, k) => {
        let d = '';
        for (let x = 0; x <= 800; x += 2)
          d +=
            (x ? 'L' : 'M') +
            (45 + x) +
            ' ' +
            (130 - 85 * Physics.phases((x / 800) * 360)[k]).toFixed(2) +
            ' ';
        s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="${['none', '12 6', '3 6'][k]}"/><text x="${45 + k * 180}" y="24" fill="${c}" font-size="15">Phase ${'ABC'[k]}</text>`;
      });
      s += `<path d="M${45 + (a / 360) * 800} 35V225" stroke="#fff"/><text x="45" y="250" fill="#bdcce0">0°</text><text x="430" y="250" fill="#bdcce0">180°</text><text x="810" y="250" fill="#bdcce0">360°</text>`;
      $('chart').innerHTML = s;
      out(
        v
          .slice(0, n)
          .map((x, k) => 'ABC'[k] + ' = ' + x.toFixed(3))
          .join(' · ') +
          (n === 3
            ? ' · Sum ≈ ' + v.reduce((q, w) => q + w, 0).toFixed(3) + '. Three equal waves, offset by 120°.'
            : '. One phase waveform.')
      );
    };
    $('mode').onchange = $('angle').oninput = u;
    u();
  },
  plc(p, h) {
    const { $, sl, out } = h;
    p.innerHTML = `<h3>PLC scan game</h3><p class="challenge">Goal: run the conveyor. Turn an input off after Read and predict when the output changes, then step through.</p><div class="controls"><label><input id="req" type="checkbox"> Run request</label><label><input id="box" type="checkbox"> Box-present sensor</label></div><pre id="rung"></pre><div class="row"><button id="stepBtn"></button><button id="resetBtn">Reset scan</button></div><div id="labResult" class="readout" role="status"></div><p id="plcInfo"></p><p>Simplified AND program. Not a real-time PLC, safety interlock, or energy-isolation device.</p>`;
    let s = { stage: 0, request: false, box: false, result: false, output: false },
      last = 'Ready. No scan has run.';
    const u = () => {
      $('rung').textContent =
        `|--[ REQUEST: ${+s.request} ]--[ BOX: ${+s.box} ]--( RESULT: ${+s.result} )--|\nCaptured inputs shown; live switches may differ.`;
      $('stepBtn').textContent = ['Step: Read inputs', 'Step: Execute logic', 'Step: Write output'][s.stage];
      out(`${last} Conveyor: ${s.output ? 'RUNNING' : 'STOPPED'}.`);
      $('plcInfo').textContent =
        `Live inputs: request=${+$('req').checked}, box=${+$('box').checked}. Next stage: ${['Read', 'Execute', 'Write'][s.stage]}.`;
    };
    $('stepBtn').onclick = () => {
      last = [
        'Read complete: live inputs captured.',
        'Execute complete: AND result calculated.',
        'Write complete: output updated.'
      ][s.stage];
      s = Physics.scan(s, $('req').checked, $('box').checked);
      u();
    };
    $('req').onchange = $('box').onchange = u;
    $('resetBtn').onclick = () => {
      s = { stage: 0, request: false, box: false, result: false, output: false };
      last = 'Scan reset.';
      u();
    };
    u();
  },
  fault(p, h) {
    const { $, sl, out } = h;
    const cs = [
      [
        'Virtual lamp is dark. Source is present. Switch is open. Current is zero.',
        ['Open switch breaks the series path', 'Source must be missing', 'An LED is storing a program'],
        0,
        'The open switch explains zero current in this ideal series circuit.'
      ],
      [
        'Virtual PLC: request = 1, box = 0. The AND result is 0.',
        ['The PLC must be broken', 'The box input does not satisfy AND', 'AND means either input is enough'],
        1,
        'AND needs both conditions true.'
      ],
      [
        'A virtual resistor has 6 V across 300 Ω. A student predicts 2 A.',
        ['The ideal current is 20 mA', 'The circuit needs three phases', 'The current is 300 A'],
        0,
        'I = V/R = 6/300 = 0.020 A = 20 mA.'
      ],
      [
        'A virtual machine stops when its normal stop button is pressed. Someone says it is now safe to open the real machine.',
        [
          'A stopped machine is always isolated',
          'Only the button color matters',
          'A control stop does not establish energy isolation'
        ],
        2,
        'Normal control devices do not establish safe isolation. This is not a real-work procedure.'
      ]
    ];
    let ix = 0,
      score = 0,
      done = false;
    p.innerHTML =
      '<h3>Fault detective</h3><p>Pick the diagnosis that explains the evidence in four virtual cases.</p><div id="caseNo" class="eyebrow"></div><p id="caseText" class="challenge"></p><div id="choices" class="answers"></div><div id="labResult" class="readout" role="status"></div><button id="nextCase" disabled>Next case</button>';
    const show = () => {
      done = false;
      const c = cs[ix];
      $('caseNo').textContent = `CASE ${ix + 1} OF ${cs.length}`;
      $('caseText').textContent = c[0];
      $('choices').innerHTML = c[1].map((a, i) => `<button data-fault="${i}">${a}</button>`).join('');
      $('nextCase').disabled = true;
      out('Choose the best explanation.');
    };
    $('choices').onclick = e => {
      const b = e.target.closest('[data-fault]');
      if (!b || done) return;
      done = true;
      const c = cs[ix],
        ok = +b.dataset.fault === c[2];
      if (ok) score++;
      out((ok ? 'Correct. ' : 'Not quite. ') + c[3] + ` Score: ${score}/${ix + 1}.`);
      $('choices')
        .querySelectorAll('button')
        .forEach(x => (x.disabled = true));
      $('nextCase').disabled = false;
      $('nextCase').textContent = ix === cs.length - 1 ? 'Play again' : 'Next case';
    };
    $('nextCase').onclick = () => {
      if (ix === cs.length - 1) {
        ix = 0;
        score = 0;
      } else ix++;
      show();
    };
    show();
  }
};
// Menu order of the original labs. Extra labs are placed right after the lab named in their `after`.
const CORE_LAB_LIST = [
  ['circuit', 'Light the lamp'],
  ['split', 'Home power 120/240'],
  ['ohm', 'Current challenge'],
  ['network', 'Series / parallel'],
  ['led', 'LED explorer'],
  ['capacitor', 'Charge a capacitor'],
  ['phase', 'Phase explorer'],
  ['plc', 'PLC scan game'],
  ['fault', 'Fault detective']
];
function buildLabList(extra) {
  const list = CORE_LAB_LIST.map(x => x.slice());
  extra.forEach(l => {
    const i = list.findIndex(x => x[0] === (l.after || 'fault'));
    if (i < 0) throw new Error('Lab ' + l.id + ' is placed after unknown lab ' + l.after);
    list.splice(i + 1, 0, [l.id, l.title]);
  });
  return list;
}
if (typeof module !== 'undefined') module.exports = { CORE_LABS, CORE_LAB_LIST, buildLabList };
