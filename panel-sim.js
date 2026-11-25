/* Spark Academy panel simulator: the electrical brain of the cabinet workshop and the water-well lab.

   A panel is a list of components (each with named terminals) and a list of wires between terminals.
   The solver joins terminals that are connected by wires or by closed contacts into nets, gives each net a
   voltage (a phasor for AC, a number for DC) from the sources it touches, energizes coils and loads, lets the
   contacts change, and repeats until nothing changes. Two different voltages meeting in one net is a short
   circuit: the closest fuse or breaker that clears it opens.

   step(dt) adds time: motor current, the Class 10 overload's heat, the dry-run relay and the phase monitor.
   measure(a, b, mode) is a virtual multimeter: AC volts, DC volts, ohms (power must be off), insulation
   resistance (megger) and clamp amps.

   Teaching model, not engineering software: ideal sources, no wire resistance, simple motor and plant models. */
const PanelSim = (() => {
  const VLN = 277; // 480 V three-phase, wye: 277 V line to neutral
  const deg = d => (d * Math.PI) / 180;
  const ph = (mag, a) => ({ d: 'ac', re: mag * Math.cos(deg(a)), im: mag * Math.sin(deg(a)) });
  const sub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
  const mag = v => Math.hypot(v.re, v.im);
  const same = (a, b) => a.d === b.d && Math.abs(a.re - b.re) < 1 && Math.abs(a.im - b.im) < 1;

  /* ---------------------------------------------------------------- component types
     terms: terminal names. links(state): pairs of terminals joined right now (closed contacts, fuses,
     feed-throughs). R: resistances of loads/windings between terminal pairs (for the ohmmeter). */
  const TYPES = {
    supply3: { terms: ['L1', 'L2', 'L3', 'PE'], label: 'Utility supply 480 V 3-phase' },
    breaker3p: {
      terms: ['L1', 'L2', 'L3', 'T1', 'T2', 'T3'],
      protect: true,
      label: 'Main breaker / disconnect',
      links: s =>
        s.on && !s.tripped
          ? [
              ['L1', 'T1'],
              ['L2', 'T2'],
              ['L3', 'T3']
            ]
          : []
    },
    fuse1p: {
      terms: ['1', '2'],
      protect: true,
      fuse: true,
      label: 'Fuse',
      links: s => (s.blown ? [] : [['1', '2']])
    },
    contactor: {
      terms: ['L1', 'L2', 'L3', 'T1', 'T2', 'T3', 'A1', 'A2', '13', '14'],
      label: 'Contactor',
      coil: ['A1', 'A2'],
      R: { 'A1|A2': 28 },
      links: s =>
        s.closed
          ? [
              ['L1', 'T1'],
              ['L2', 'T2'],
              ['L3', 'T3'],
              ['13', '14']
            ]
          : []
    },
    overload: {
      terms: ['L1', 'L2', 'L3', 'T1', 'T2', 'T3', '95', '96', '97', '98'],
      label: 'Overload relay (Class 10)',
      links: s => [['L1', 'T1'], ['L2', 'T2'], ['L3', 'T3'], s.tripped ? ['97', '98'] : ['95', '96']]
    },
    transformer: {
      terms: ['H1', 'H2', 'X1', 'X2'],
      label: 'Control transformer 480/120 V',
      R: { 'H1|H2': 6.5, 'X1|X2': 0.4 }
    },
    psu24: { terms: ['L', 'N', '+', '-'], label: '24 V DC power supply', R: { 'L|N': 180 } },
    phase_monitor: {
      terms: ['L1', 'L2', 'L3', '11', '12', '14'],
      label: 'Phase monitor relay',
      links: s => (s.ok ? [['11', '14']] : [['11', '12']])
    },
    pump_relay: {
      terms: ['A1', 'A2', '11', '12'],
      label: 'Dry-run (underload) relay',
      R: { 'A1|A2': 900 },
      links: s => (s.ok ? [['11', '12']] : [])
    },
    hoa: {
      terms: ['C', 'H', 'A'],
      label: 'Hand-Off-Auto selector',
      links: s => (s.pos === 'H' ? [['C', 'H']] : s.pos === 'A' ? [['C', 'A']] : [])
    },
    pswitch: { terms: ['1', '2'], label: 'Pressure switch', links: s => (s.closed ? [['1', '2']] : []) },
    pilot: { terms: ['X1', 'X2'], label: 'Pilot light 120 V', R: { 'X1|X2': 1100 } },
    tblock: { terms: ['top', 'bot'], label: 'Terminal block', links: () => [['top', 'bot']] },
    motor3: {
      terms: ['T1', 'T2', 'T3', 'PE'],
      label: 'Submersible motor 460 V',
      R: { 'T1|T2': 3.4, 'T2|T3': 3.4, 'T1|T3': 3.4 }
    }
  };

  /* ---------------------------------------------------------------- union-find over terminals */
  class DSU {
    constructor() {
      this.p = new Map();
    }
    find(x) {
      if (!this.p.has(x)) this.p.set(x, x);
      let r = x;
      while (this.p.get(r) !== r) r = this.p.get(r);
      let c = x;
      while (this.p.get(c) !== r) {
        const n = this.p.get(c);
        this.p.set(c, r);
        c = n;
      }
      return r;
    }
    join(a, b) {
      const ra = this.find(a),
        rb = this.find(b);
      if (ra !== rb) this.p.set(ra, rb);
    }
  }

  const defaultState = (type, params = {}) => {
    switch (type) {
      case 'breaker3p':
        return { on: true, tripped: false };
      case 'fuse1p':
        return { blown: false };
      case 'contactor':
        return { closed: false, burnt: false, coilV: params.coilV || 120 };
      case 'overload':
        return { tripped: false, heat: 0, set: params.set || 10, amps: [0, 0, 0] };
      case 'phase_monitor':
        return { ok: false, why: 'no supply' };
      case 'pump_relay':
        return { ok: true, low: 0, why: '' };
      case 'hoa':
        return { pos: params.pos || 'O' };
      case 'pswitch':
        return { closed: !!params.closed, stuck: null };
      case 'pilot':
        return { lit: false };
      case 'motor3':
        return {
          run: 0,
          dir: 0,
          amps: [0, 0, 0],
          single: false,
          t: 0,
          speed: 0,
          insulationMOhm: params.insulationMOhm || 500
        };
      default:
        return {};
    }
  };

  /* ---------------------------------------------------------------- the panel */
  class Panel {
    /** def: {components:[{id,type,params}], wires:[{a:'K1.A1', b:'OL1.96', color, fixed}], fla, ...} */
    constructor(def) {
      this.def = def;
      this.comps = {};
      def.components.forEach(c => {
        if (!TYPES[c.type]) throw new Error('Unknown component type ' + c.type);
        this.comps[c.id] = {
          id: c.id,
          type: c.type,
          params: c.params || {},
          s: defaultState(c.type, c.params)
        };
      });
      this.wires = def.wires.map((w, i) => Object.assign({ id: w.id || 'W' + (i + 1), open: false }, w));
      this.utility = { on: true, lost: null, sequence: 'ABC', unbalance: 0, volts: 1 };
      this.fla = def.fla || 9.6; // motor full-load amps at 460 V (a 7.5 hp class motor)
      this.plant = { load: 1, dry: false, groundFault: false };
      this.events = [];
      this.time = 0;
      this.solve();
    }
    terms() {
      const all = [];
      for (const c of Object.values(this.comps)) TYPES[c.type].terms.forEach(t => all.push(c.id + '.' + t));
      return all;
    }
    has(term) {
      const [id, t] = splitTerm(term);
      return !!(this.comps[id] && TYPES[this.comps[id].type].terms.includes(t));
    }
    log(msg) {
      if (this.events[this.events.length - 1] !== msg) this.events.push(msg);
      if (this.events.length > 40) this.events.shift();
    }

    /** Nets right now: union of wires and of every closed internal link. */
    nets() {
      const d = new DSU();
      this.terms().forEach(t => d.find(t));
      for (const w of this.wires) if (!w.open) d.join(w.a, w.b);
      for (const c of Object.values(this.comps)) {
        const T = TYPES[c.type];
        if (!T.links) continue;
        for (const [x, y] of T.links(c.s)) d.join(c.id + '.' + x, c.id + '.' + y);
      }
      return d;
    }

    /** Give every net a voltage. Returns {pot: Map(root -> phasor), conflict: [root, a, b] | null}. */
    potentials(d) {
      const pot = new Map();
      let conflict = null;
      const put = (term, v, why) => {
        const r = d.find(term);
        if (!pot.has(r)) pot.set(r, Object.assign({ why }, v));
        else if (!same(pot.get(r), v) && !conflict) conflict = { net: r, a: pot.get(r).why, b: why };
      };
      const U = this.utility;
      for (const c of Object.values(this.comps)) {
        if (c.type !== 'supply3') continue;
        put(c.id + '.PE', ph(0, 0), 'ground');
        if (!U.on) continue;
        const seq = U.sequence === 'ACB' ? [0, 120, -120] : [0, -120, 120];
        ['L1', 'L2', 'L3'].forEach((L, i) => {
          if (U.lost === L) return;
          const unb = i === 0 ? 1 + U.unbalance : i === 1 ? 1 - U.unbalance : 1;
          put(c.id + '.' + L, ph(VLN * U.volts * unb, seq[i]), L);
        });
      }
      // transformers and power supplies take their output from what their input sees (two passes covers chains)
      for (let pass = 0; pass < 2; pass++)
        for (const c of Object.values(this.comps)) {
          const v = (t, def) => pot.get(d.find(c.id + '.' + t)) || def;
          if (c.type === 'transformer') {
            const h1 = v('H1'),
              h2 = v('H2');
            if (!h1 || !h2 || h1.d !== h2.d) continue;
            const p = sub(h1, h2);
            const ratio = c.params.ratio || 4;
            const x2 = v('X2') || { d: 'iso:' + c.id, re: 0, im: 0, why: c.id + ' X2' };
            if (!pot.has(d.find(c.id + '.X2'))) put(c.id + '.X2', x2, c.id + ' X2');
            put(c.id + '.X1', { d: x2.d, re: x2.re + p.re / ratio, im: x2.im + p.im / ratio }, c.id + ' X1');
          }
          if (c.type === 'psu24') {
            const l = v('L'),
              n = v('N');
            if (!l || !n || l.d !== n.d || mag(sub(l, n)) < 85) continue;
            put(c.id + '.-', { d: 'dc:' + c.id, re: 0, im: 0 }, c.id + ' 0V');
            put(c.id + '.+', { d: 'dc:' + c.id, re: 24, im: 0 }, c.id + ' +24V');
          }
        }
      return { pot, conflict };
    }

    volts(sol, a, b) {
      const pa = sol.pot.get(sol.d.find(a)),
        pb = sol.pot.get(sol.d.find(b));
      if (!pa || !pb || pa.d !== pb.d) return 0;
      return mag(sub(pa, pb));
    }

    /** Settle the panel: loads switch contacts, contacts change nets, until nothing changes. */
    solve() {
      for (let iter = 0; iter < 24; iter++) {
        const d = this.nets();
        const { pot, conflict } = this.potentials(d);
        const sol = (this.sol = { d, pot });
        if (conflict) {
          this.clearShort(conflict, sol);
          continue;
        }
        let changed = false;
        for (const c of Object.values(this.comps)) {
          const V = (x, y) => this.volts(sol, c.id + '.' + x, c.id + '.' + y);
          if (c.type === 'contactor') {
            const v = c.s.burnt ? 0 : V('A1', 'A2');
            if (v > c.s.coilV * 1.4 && !c.s.burnt) {
              c.s.burnt = true;
              this.log(`${c.id}: ${Math.round(v)} V on a ${c.s.coilV} V coil. The coil burned out.`);
              changed = true;
            }
            const want = !c.s.burnt && v >= c.s.coilV * 0.8;
            if (want !== c.s.closed) {
              c.s.closed = want;
              changed = true;
            }
          } else if (c.type === 'pilot') {
            c.s.lit = V('X1', 'X2') > 90;
          } else if (c.type === 'phase_monitor') {
            const ok = this.phaseOk(sol, c);
            if (ok.ok !== c.s.ok) changed = true;
            c.s.ok = ok.ok;
            c.s.why = ok.why;
          } else if (c.type === 'pump_relay') {
            c.s.powered = V('A1', 'A2') > 90;
          }
        }
        if (!changed) break;
        if (iter === 23) this.log('The control circuit keeps switching on and off (chatter).');
      }
      this.motorState();
      return this;
    }

    phaseOk(sol, c) {
      const t = x => c.id + '.' + x;
      const ll = [
        this.volts(sol, t('L1'), t('L2')),
        this.volts(sol, t('L2'), t('L3')),
        this.volts(sol, t('L3'), t('L1'))
      ];
      if (ll.some(v => v < 100)) return { ok: false, why: 'phase loss' };
      const avg = (ll[0] + ll[1] + ll[2]) / 3;
      if (avg < 480 * 0.9) return { ok: false, why: 'low voltage' };
      const unb = Math.max(...ll.map(v => Math.abs(v - avg))) / avg;
      if (unb > 0.05) return { ok: false, why: 'voltage unbalance' };
      if (this.sequence(sol, t('L1'), t('L2'), t('L3')) < 0) return { ok: false, why: 'phase reversal' };
      return { ok: true, why: 'OK' };
    }
    /** +1 for L1-L2-L3 order (ABC), -1 for reverse, 0 if not three distinct phases. */
    sequence(sol, a, b, c) {
      const P = x => sol.pot.get(sol.d.find(x));
      const pa = P(a),
        pb = P(b),
        pc = P(c);
      if (!pa || !pb || !pc || pa.d !== 'ac' || pb.d !== 'ac' || pc.d !== 'ac') return 0;
      if (mag(pa) < 100 || mag(pb) < 100 || mag(pc) < 100) return 0;
      const ang = v => Math.atan2(v.im, v.re);
      let dab = ang(pb) - ang(pa);
      while (dab > Math.PI) dab -= 2 * Math.PI;
      while (dab < -Math.PI) dab += 2 * Math.PI;
      if (Math.abs(Math.abs(dab) - deg(120)) > deg(20)) return 0;
      return dab < 0 ? 1 : -1;
    }

    motorState() {
      const sol = this.sol;
      for (const c of Object.values(this.comps)) {
        if (c.type !== 'motor3') continue;
        const t = x => c.id + '.' + x;
        const P = x => sol.pot.get(sol.d.find(t(x)));
        const live = ['T1', 'T2', 'T3'].map(x => {
          const p = P(x);
          return p && p.d === 'ac' && mag(p) > 100 ? p : null;
        });
        const n = live.filter(Boolean).length;
        const seq = this.sequence(sol, t('T1'), t('T2'), t('T3'));
        const prevRun = c.s.run;
        c.s.single = n === 2 || (n === 3 && seq === 0);
        c.s.run = n === 3 && seq !== 0 ? 1 : 0;
        c.s.dir = c.s.run ? seq : 0;
        c.s.live = live.map(Boolean);
        if (c.s.run && !prevRun) c.s.t = 0;
      }
    }

    /** A short circuit: open the protective device closest to the fault (fuses first). */
    clearShort(conflict, sol) {
      const prot = Object.values(this.comps).filter(
        c => TYPES[c.type].protect && !(c.s.blown || c.s.tripped)
      );
      // The device in the fault's own circuit sees the fault current first: a fuse fed by the same source
      // as the fault beats a fuse upstream of a transformer, and fuses beat breakers.
      const score = c => {
        const whys = TYPES[c.type].terms.map(t => {
          const p = sol.pot.get(sol.d.find(c.id + '.' + t));
          return p ? p.why : '';
        });
        const near = whys.some(w => w && (w === conflict.a || w === conflict.b)) ? 2 : 0;
        return near + (TYPES[c.type].fuse ? 1 : 0);
      };
      const order = prot.sort((a, b) => score(b) - score(a));
      for (const c of order) {
        const save = JSON.stringify(c.s);
        if (c.type === 'fuse1p') c.s.blown = true;
        else c.s.tripped = true;
        const d = this.nets();
        if (!this.potentials(d).conflict) {
          this.log(
            `Short circuit between ${conflict.a} and ${conflict.b}: ${c.id} ${c.type === 'fuse1p' ? 'blew' : 'tripped'}.`
          );
          return;
        }
        c.s = JSON.parse(save);
      }
      // nothing upstream can clear it: the utility's own protection opens
      this.utility.on = false;
      this.log(
        `Short circuit between ${conflict.a} and ${conflict.b} with no protection in the panel: the supply was lost.`
      );
    }

    /** Advance time: motor current, overload heating, dry-run relay. env: {pressureSwitch} */
    step(dt) {
      this.time += dt;
      for (const c of Object.values(this.comps)) {
        if (c.type === 'pswitch' && c.s.stuck !== null && c.s.stuck !== undefined) c.s.closed = c.s.stuck;
      }
      this.solve();
      const motor = Object.values(this.comps).find(c => c.type === 'motor3');
      const ol = Object.values(this.comps).find(c => c.type === 'overload');
      const pr = Object.values(this.comps).find(c => c.type === 'pump_relay');
      if (motor) {
        const m = motor.s;
        m.t += dt;
        const target = m.run ? 1 : 0;
        m.speed += (target - m.speed) * Math.min(1, dt * (m.run ? 3 : 0.8));
        const F = this.fla;
        let amps = [0, 0, 0];
        if (this.plant.groundFault && (m.run || m.single)) {
          // the insulation has failed: a fault to ground on the first live lead
          this.faultToGround();
        } else if (m.run) {
          const inrush = m.t < 0.6 ? 6 : m.t < 1.2 ? 3 : 1;
          const loadF = this.plant.dry ? 0.55 : m.dir < 0 ? 0.78 : this.plant.load;
          const base = F * Math.max(loadF, inrush > 1 ? inrush : loadF);
          const u = this.utility.unbalance * 6; // a small voltage unbalance makes a much larger current unbalance
          amps = [base * (1 + u), base * (1 - u), base];
        } else if (m.single) {
          amps = m.live.map(l => (l ? F * 5.8 : 0)); // a stalled motor on two phases: locked-rotor current
        }
        m.amps = amps.map(a => Math.round(a * 10) / 10);
        if (ol) {
          ol.s.amps = m.amps;
          const mult = Math.max(...m.amps) / ol.s.set;
          // Class 10 thermal model: roughly 8 s at 500 %, several minutes at 125 %, never below 115 %
          if (mult > 1.15) ol.s.heat += (mult * mult - 1.15 * 1.15) * dt;
          else ol.s.heat = Math.max(0, ol.s.heat - dt * 2.5);
          if (ol.s.heat >= 190 && !ol.s.tripped) {
            ol.s.tripped = true;
            this.log(
              `${ol.id} tripped: ${Math.max(...m.amps).toFixed(1)} A against a setting of ${ol.s.set} A.`
            );
            this.solve();
          }
        }
        if (pr) {
          // dry-run relay: sees current below 70 % of FLA for 4 s while running
          if (pr.s.ok && m.run && m.t > 2 && Math.max(...m.amps) < F * 0.7) pr.s.low += dt;
          else pr.s.low = 0;
          if (pr.s.ok && pr.s.low > 4) {
            pr.s.ok = false;
            pr.s.why = 'underload (dry well)';
            this.log(
              `${pr.id} tripped on underload: ${Math.max(...m.amps).toFixed(1)} A is below 70 % of ${F} A. Possible dry well.`
            );
            this.solve();
          }
        }
      }
      return this;
    }
    faultToGround() {
      const motor = Object.values(this.comps).find(c => c.type === 'motor3');
      const sup = Object.values(this.comps).find(c => c.type === 'supply3');
      if (!motor || !sup) return;
      const extra = { a: motor.id + '.T1', b: sup.id + '.PE', id: 'GF', fault: true };
      this.wires.push(extra);
      this.solve();
      this.wires = this.wires.filter(w => w !== extra);
      this.log('Ground fault in the motor or drop cable: the protection opened.');
      this.solve();
    }

    /* ---------------------------------------------------------------- the meter */
    /** mode: 'VAC' | 'VDC' | 'OHM' | 'MEG' | 'AMP' (AMP takes a single terminal of a motor lead) */
    measure(a, b, mode) {
      const sol = this.sol;
      if (!this.has(a) || (mode !== 'AMP' && !this.has(b))) return { text: 'Pick two points', value: null };
      if (mode === 'VAC' || mode === 'VDC') {
        const pa = sol.pot.get(sol.d.find(a)),
          pb = sol.pot.get(sol.d.find(b));
        if (!pa || !pb)
          return { text: '0.0 V', value: 0, note: 'At least one point is not connected to any source.' };
        const dc = pa.d.startsWith('dc') || pb.d.startsWith('dc');
        if (pa.d !== pb.d)
          return {
            text: '0.0 V',
            value: 0,
            note: 'These points belong to separate circuits with no shared reference.'
          };
        const v = mag(sub(pa, pb));
        if (mode === 'VAC' && dc)
          return { text: '0.0 V AC', value: 0, note: 'This is a DC circuit: switch the meter to DC volts.' };
        if (mode === 'VDC' && !dc)
          return { text: '0.0 V DC', value: 0, note: 'This is an AC circuit: switch the meter to AC volts.' };
        const val = Math.round(v * 10) / 10;
        return { text: val.toFixed(1) + (mode === 'VAC' ? ' V AC' : ' V DC'), value: val };
      }
      if (mode === 'OHM' || mode === 'MEG') {
        // Resistance is only measured on a de-energized circuit: nothing past the main breaker may be live.
        const live =
          [a, b].some(t => {
            const p = sol.pot.get(sol.d.find(t));
            return p && mag(p) > 1;
          }) || this.energizedPastMain();
        if (live)
          return {
            text: 'DANGER',
            value: null,
            note: 'The circuit is live. Never measure resistance on a live circuit: switch off, lock out and prove it dead first.'
          };
        if (mode === 'MEG') {
          const motor = Object.values(this.comps).find(c => c.type === 'motor3');
          const isMotorToGround =
            motor &&
            [a, b].some(
              t =>
                sol.d.find(t) === sol.d.find(motor.id + '.T1') ||
                sol.d.find(t) === sol.d.find(motor.id + '.T2') ||
                sol.d.find(t) === sol.d.find(motor.id + '.T3')
            ) &&
            [a, b].some(t => sol.d.find(t) === sol.d.find(motor.id + '.PE'));
          if (isMotorToGround) {
            const mo = this.plant.groundFault ? 0.08 : motor.s.insulationMOhm;
            return {
              text: mo >= 100 ? '>100 MΩ' : mo.toFixed(2) + ' MΩ',
              value: mo,
              note:
                mo < 0.5
                  ? 'Below 0.5 MΩ: insulation damage in the motor or drop cable.'
                  : 'Healthy insulation.'
            };
          }
          return { text: '>100 MΩ', value: 1000 };
        }
        const r = this.resistance(a, b);
        if (r === Infinity)
          return { text: 'OL', value: Infinity, note: 'Open circuit: no path between the probes.' };
        return { text: r < 0.05 ? '0.0 Ω' : r.toFixed(1) + ' Ω', value: r };
      }
      if (mode === 'AMP') {
        const motor = Object.values(this.comps).find(c => c.type === 'motor3');
        if (!motor) return { text: '0.0 A', value: 0 };
        const leg = ['T1', 'T2', 'T3'].findIndex(x => sol.d.find(a) === sol.d.find(motor.id + '.' + x));
        if (leg < 0) return { text: '0.0 A', value: 0, note: 'Clamp around one of the motor leads.' };
        return { text: motor.s.amps[leg].toFixed(1) + ' A', value: motor.s.amps[leg] };
      }
      return { text: '?', value: null };
    }
    /** True if any terminal other than the supply and the main breaker's line side has voltage. */
    energizedPastMain() {
      const sol = this.sol;
      for (const c of Object.values(this.comps)) {
        if (c.type === 'supply3') continue;
        for (const t of TYPES[c.type].terms) {
          if (c.type === 'breaker3p' && t.startsWith('L')) continue;
          const p = sol.pot.get(sol.d.find(c.id + '.' + t));
          if (p && mag(p) > 1) return true;
        }
      }
      return false;
    }
    /** Dijkstra over nets, through load resistances (coils, windings, lamps). */
    resistance(a, b) {
      const d = this.sol.d;
      const A = d.find(a),
        B = d.find(b);
      if (A === B) return 0;
      const edges = new Map();
      const add = (x, y, r) => {
        const X = d.find(x),
          Y = d.find(y);
        if (X === Y) return;
        (edges.get(X) || edges.set(X, []).get(X)).push([Y, r]);
        (edges.get(Y) || edges.set(Y, []).get(Y)).push([X, r]);
      };
      for (const c of Object.values(this.comps)) {
        const R = TYPES[c.type].R;
        if (!R) continue;
        for (const [k, r] of Object.entries(R)) {
          if (c.type === 'contactor' && c.s.burnt) continue;
          const [x, y] = k.split('|');
          add(c.id + '.' + x, c.id + '.' + y, r);
        }
      }
      const dist = new Map([[A, 0]]);
      const q = [[0, A]];
      while (q.length) {
        q.sort((p, r) => p[0] - r[0]);
        const [dd, u] = q.shift();
        if (u === B) return dd;
        if (dd > (dist.get(u) ?? Infinity)) continue;
        for (const [v, w] of edges.get(u) || []) {
          const nd = dd + w;
          if (nd < (dist.get(v) ?? Infinity)) {
            dist.set(v, nd);
            q.push([nd, v]);
          }
        }
      }
      return Infinity;
    }

    /* ---------------------------------------------------------------- convenience for the UI */
    get(id) {
      return this.comps[id];
    }
    set(id, patch) {
      Object.assign(this.comps[id].s, patch);
      return this.solve();
    }
    motor() {
      return Object.values(this.comps).find(c => c.type === 'motor3');
    }
  }

  const splitTerm = t => {
    const i = t.indexOf('.');
    return [t.slice(0, i), t.slice(i + 1)];
  };

  /* ---------------------------------------------------------------- wiring check for the builder
     Compares a student's wires with the reference design. Contacts are treated as open, so only real
     conductors count. Every reference net must be joined, and no net may join two reference nets. */
  function checkWiring(def, refWires, userWires) {
    const terms = [];
    def.components.forEach(c => TYPES[c.type].terms.forEach(t => terms.push(c.id + '.' + t)));
    const netsOf = wires => {
      const d = new DSU();
      terms.forEach(t => d.find(t));
      wires.forEach(w => d.join(w.a, w.b));
      // permanent internal links: feed-through blocks and the overload's poles
      def.components.forEach(c => {
        if (c.type === 'tblock') d.join(c.id + '.top', c.id + '.bot');
        if (c.type === 'overload') ['1', '2', '3'].forEach(n => d.join(c.id + '.L' + n, c.id + '.T' + n));
      });
      return d;
    };
    const ref = netsOf(refWires),
      usr = netsOf(userWires);
    const group = d => {
      const g = new Map();
      terms.forEach(t => {
        const r = d.find(t);
        (g.get(r) || g.set(r, []).get(r)).push(t);
      });
      return [...g.values()].filter(x => x.length > 1);
    };
    const missing = [];
    for (const net of group(ref)) {
      // which reference connections are not yet made by the student?
      const parts = new Map();
      net.forEach(t => {
        const r = usr.find(t);
        (parts.get(r) || parts.set(r, []).get(r)).push(t);
      });
      if (parts.size > 1) missing.push([...parts.values()]);
    }
    const wrong = [];
    for (const net of group(usr)) {
      const refs = new Set(net.map(t => ref.find(t)));
      if (refs.size > 1) {
        const bits = new Map();
        net.forEach(t => {
          const r = ref.find(t);
          (bits.get(r) || bits.set(r, []).get(r)).push(t);
        });
        wrong.push([...bits.values()]);
      }
    }
    const done = group(ref).length - missing.length;
    return { ok: !missing.length && !wrong.length, missing, wrong, done, total: group(ref).length };
  }

  return { Panel, TYPES, checkWiring, VLN, splitTerm };
})();
if (typeof module !== 'undefined') module.exports = { PanelSim };
