/* Spark Academy engagement layer ("SparkFX"), loaded on every page.
   Built for learners who need fast feedback and visible progress (many people with ADHD say this helps):
   - XP, levels with trade titles, combo streaks for answers in a row, a daily streak
   - spark bursts on correct answers and wins, a level-up show, short synthesized sound effects, phone haptics
   - Focus mode (hides side navigation and shows one lesson part at a time where the page supports it)
   - Sprint timer: a 10, 15 or 25 minute focus sprint, then a short movement break
   Everything respects "reduce motion", can be muted, and is stored only in this browser (spark-fx-v1).
   Pages call SparkFX.award(xp, reason, element), SparkFX.answer(correct, element), SparkFX.sound(name). */
const SparkFX = (() => {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    // loaded outside a browser (the Node tests): offer the same calls, doing nothing
    const nop = () => {};
    return {
      award: nop,
      answer: nop,
      win: nop,
      burst: nop,
      sound: nop,
      toast: nop,
      onFocus: nop,
      setFocus: nop,
      focus: false,
      state: { xp: 0, level: 1 }
    };
  }
  const KEY = 'spark-fx-v1';
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const today = () => new Date().toISOString().slice(0, 10);
  let st = { xp: 0, combo: 0, bestCombo: 0, sound: true, focus: false, days: [], sprints: 0 };
  try {
    st = Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {});
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(st));
    } catch (e) {}
  };
  const TITLES = [
    'Apprentice',
    'Helper',
    'Wire Puller',
    'Panel Builder',
    'Journeyman',
    'Troubleshooter',
    'Controls Tech',
    'Lead Tech',
    'Master Electrician',
    'Systems Engineer',
    'Chief Engineer'
  ];
  const levelOf = xp => Math.floor(Math.sqrt(xp / 60)) + 1;
  const xpFor = lvl => 60 * (lvl - 1) * (lvl - 1);
  const title = lvl => TITLES[Math.min(TITLES.length - 1, lvl - 1)];
  const dayStreak = () => {
    const d = new Set(st.days);
    let n = 0;
    const t = new Date();
    for (;;) {
      const k = new Date(t.getTime() - n * 864e5).toISOString().slice(0, 10);
      if (!d.has(k)) break;
      n++;
    }
    return n;
  };

  /* ---------- sound: tiny synthesizer, no audio files ---------- */
  let ac = null;
  const ctx = () => {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ac = new C();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  const tone = (f, t0, dur, type = 'sine', vol = 0.12, slide = 0) => {
    const a = ctx();
    if (!a) return;
    const o = a.createOscillator(),
      g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, a.currentTime + t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), a.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol, a.currentTime + t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + t0);
    o.stop(a.currentTime + t0 + dur + 0.02);
  };
  const noise = (t0, dur, vol = 0.1, hp = 1200) => {
    const a = ctx();
    if (!a) return;
    const n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, n, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource();
    s.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    const g = a.createGain();
    g.gain.value = vol;
    s.connect(f).connect(g).connect(a.destination);
    s.start(a.currentTime + t0);
  };
  const SOUNDS = {
    click: () => noise(0, 0.03, 0.05, 2500),
    clunk: () => {
      tone(90, 0, 0.12, 'square', 0.09, -40);
      noise(0, 0.05, 0.12, 600);
      noise(0.05, 0.03, 0.06, 2000);
    },
    ok: () => {
      tone(880, 0, 0.12, 'triangle', 0.1);
      tone(1320, 0.08, 0.18, 'triangle', 0.1);
    },
    bad: () => {
      tone(140, 0, 0.22, 'sawtooth', 0.07, -30);
      tone(147, 0, 0.22, 'sawtooth', 0.05, -30);
    },
    spark: () => {
      noise(0, 0.12, 0.09, 3000);
      noise(0.07, 0.06, 0.06, 5000);
    },
    level: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.25, 'triangle', 0.09)),
    win: () => {
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.22, 'square', 0.05));
      noise(0, 0.2, 0.05, 4000);
    },
    hum: () => tone(60, 0, 0.6, 'sawtooth', 0.03)
  };
  const sound = name => {
    if (!st.sound || !SOUNDS[name]) return;
    try {
      SOUNDS[name]();
    } catch (e) {}
  };
  const buzz = p => {
    try {
      navigator.vibrate && navigator.vibrate(p);
    } catch (e) {}
  };

  /* ---------- spark particles on a full-screen canvas ---------- */
  let cv = null,
    cx = null,
    parts = [],
    raf = 0;
  const ensureCanvas = () => {
    if (cv) return;
    cv = document.createElement('canvas');
    cv.className = 'fx-canvas';
    cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv);
    cx = cv.getContext('2d');
    const fit = () => {
      cv.width = innerWidth * (devicePixelRatio || 1);
      cv.height = innerHeight * (devicePixelRatio || 1);
      cx.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0);
    };
    fit();
    addEventListener('resize', fit);
  };
  const tick = () => {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0);
    cx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.vy += 0.22;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 1;
      const a = Math.max(0, p.life / p.max);
      cx.strokeStyle = p.c.replace('A', a.toFixed(2));
      cx.lineWidth = p.w;
      cx.beginPath();
      cx.moveTo(p.x, p.y);
      cx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
      cx.stroke();
    }
    cx.globalCompositeOperation = 'source-over';
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  };
  const COLORS = ['rgba(255,214,90,A)', 'rgba(255,140,40,A)', 'rgba(255,255,230,A)', 'rgba(255,90,20,A)'];
  const burst = (x, y, n = 40, power = 1) => {
    if (reduced()) return;
    ensureCanvas();
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2,
        sp = (2 + Math.random() * 7) * power;
      const max = 30 + Math.random() * 30;
      parts.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 3 * power,
        life: max,
        max,
        w: 1 + Math.random() * 2.2,
        c: COLORS[i % COLORS.length]
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const centre = el => {
    if (!el || !el.getBoundingClientRect) return [innerWidth / 2, innerHeight / 2];
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  /* ---------- HUD ---------- */
  let hud = null;
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    kids.forEach(c => c && e.append(c));
    return e;
  };
  const live = h('div', { class: 'fx-live', 'aria-live': 'polite', role: 'status' });
  const toasts = h('div', { class: 'fx-toasts' });
  const toast = (text, kind = '') => {
    const t = h('div', { class: 'fx-toast ' + kind, text });
    toasts.append(t);
    live.textContent = text;
    setTimeout(() => t.classList.add('out'), 3200);
    setTimeout(() => t.remove(), 3700);
  };
  const float = (txt, el) => {
    if (reduced()) return;
    const [x, y] = centre(el);
    const f = h('div', { class: 'fx-float', text: txt, 'aria-hidden': 'true' });
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    document.body.append(f);
    setTimeout(() => f.remove(), 1300);
  };
  const render = () => {
    if (!hud) return;
    const lvl = levelOf(st.xp);
    const a = xpFor(lvl),
      b = xpFor(lvl + 1);
    const frac = (st.xp - a) / (b - a);
    hud.querySelector('.fx-lvl b').textContent = lvl;
    hud.querySelector('.fx-ring').style.setProperty('--p', frac.toFixed(3));
    hud.querySelector('.fx-title').textContent = title(lvl);
    hud.querySelector('.fx-xp').textContent = st.xp + ' XP';
    const c = hud.querySelector('.fx-combo');
    c.textContent =
      st.combo > 1 ? '×' + st.combo + ' combo' : dayStreak() > 1 ? dayStreak() + '-day streak' : '';
    c.classList.toggle('hot', st.combo >= 3);
    hud.querySelector('.fx-snd').setAttribute('aria-pressed', String(st.sound));
    hud.querySelector('.fx-snd').textContent = st.sound ? '🔊' : '🔇';
    hud.querySelector('.fx-focus').setAttribute('aria-pressed', String(st.focus));
    document.body.classList.toggle('focus-mode', st.focus);
  };
  const levelUp = lvl => {
    sound('level');
    buzz([40, 60, 40, 60, 120]);
    toast('Level ' + lvl + ': ' + title(lvl) + '!', 'level');
    if (reduced()) return;
    const ban = h(
      'div',
      { class: 'fx-levelup', 'aria-hidden': 'true' },
      h('span', { text: 'LEVEL UP' }),
      h('b', { text: lvl }),
      h('i', { text: title(lvl) })
    );
    document.body.append(ban);
    for (let i = 0; i < 5; i++)
      setTimeout(() => burst(innerWidth * (0.2 + 0.15 * i), innerHeight * 0.45, 50, 1.4), i * 120);
    setTimeout(() => ban.remove(), 2600);
  };
  const award = (xp, reason, el) => {
    xp = Math.round(xp);
    if (!xp) return;
    const before = levelOf(st.xp);
    st.xp += xp;
    if (!st.days.includes(today())) st.days = st.days.concat(today()).slice(-60);
    save();
    float('+' + xp + ' XP', el);
    if (reason) live.textContent = '+' + xp + ' XP: ' + reason;
    const after = levelOf(st.xp);
    if (after > before) setTimeout(() => levelUp(after), 450);
    render();
    hud && hud.classList.remove('bump');
    hud && void hud.offsetWidth;
    hud && hud.classList.add('bump');
  };
  /** A graded answer: correct ones build a combo (more XP each time), wrong ones reset it. */
  const answer = (ok, el, base = 10) => {
    if (ok) {
      st.combo += 1;
      st.bestCombo = Math.max(st.bestCombo, st.combo);
      sound(st.combo >= 3 ? 'win' : 'ok');
      buzz(18);
      const [x, y] = centre(el);
      burst(x, y, 24 + st.combo * 6, 0.8 + Math.min(st.combo, 6) * 0.1);
      award(base * Math.min(st.combo, 5), 'correct answer', el);
      if (st.combo === 3 || st.combo === 5 || st.combo === 10) toast('🔥 ' + st.combo + ' in a row!', 'hot');
    } else {
      st.combo = 0;
      save();
      sound('bad');
      buzz([30, 40, 30]);
      if (el && !reduced()) {
        el.classList.remove('fx-shake');
        void el.offsetWidth;
        el.classList.add('fx-shake');
      }
      render();
    }
  };
  const win = (xp, text, el) => {
    sound('win');
    buzz([30, 30, 60]);
    const [x, y] = centre(el);
    burst(x, y, 90, 1.5);
    award(xp, text, el);
    if (text) toast('★ ' + text, 'win');
  };

  /* ---------- sprint timer ---------- */
  let sprint = null;
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const sprintTick = () => {
    if (!sprint) return;
    const left = Math.max(0, (sprint.end - Date.now()) / 1000);
    const btn = hud.querySelector('.fx-sprint');
    btn.textContent = (sprint.brk ? 'Break ' : '⏱ ') + fmt(left);
    btn.style.setProperty('--p', (1 - left / sprint.len).toFixed(3));
    if (left <= 0) {
      if (!sprint.brk) {
        st.sprints++;
        save();
        win(50, 'Sprint complete! Stand up, stretch, get water: 3 minute break.', btn);
        sprint = { brk: true, end: Date.now() + 180e3, len: 180 };
      } else {
        sound('ok');
        toast('Break over. Ready for another sprint?', 'win');
        sprint = null;
        btn.textContent = '⏱ Sprint';
        btn.style.removeProperty('--p');
        return;
      }
    }
    setTimeout(sprintTick, 500);
  };
  const startSprint = min => {
    sprint = { end: Date.now() + min * 60e3, len: min * 60, brk: false };
    toast('Focus sprint: ' + min + ' minutes. One thing at a time. You can do this.', '');
    sound('clunk');
    sprintTick();
  };
  const sprintMenu = () => {
    const btn = hud.querySelector('.fx-sprint');
    if (sprint) {
      sprint = null;
      btn.textContent = '⏱ Sprint';
      btn.style.removeProperty('--p');
      toast('Sprint stopped.');
      return;
    }
    const m = h(
      'div',
      { class: 'fx-menu', role: 'menu', 'aria-label': 'Sprint length' },
      ...[10, 15, 25].map(n =>
        h('button', {
          type: 'button',
          role: 'menuitem',
          text: n + ' min',
          onclick: () => {
            m.remove();
            startSprint(n);
          }
        })
      )
    );
    hud.append(m);
    m.querySelector('button').focus();
    const close = e => {
      if (!m.contains(e.target) && e.target !== btn) {
        m.remove();
        document.removeEventListener('pointerdown', close);
      }
    };
    setTimeout(() => document.addEventListener('pointerdown', close), 0);
  };

  /* ---------- focus mode ---------- */
  const focusHandlers = [];
  const setFocus = v => {
    st.focus = !!v;
    save();
    render();
    sound('clunk');
    toast(
      st.focus
        ? 'Focus mode ON: side menus hidden, one part at a time where possible.'
        : 'Focus mode OFF: everything is back.'
    );
    focusHandlers.forEach(f => f(st.focus));
  };

  const mount = () => {
    if (hud) return;
    hud = h(
      'div',
      { class: 'fx-hud', role: 'region', 'aria-label': 'Your progress and focus tools' },
      h(
        'div',
        { class: 'fx-lvl', title: 'Your level' },
        h('span', { class: 'fx-ring', 'aria-hidden': 'true' }),
        h('b', { text: '1' })
      ),
      h(
        'div',
        { class: 'fx-meta' },
        h('span', { class: 'fx-title' }),
        h('span', { class: 'fx-xp' }),
        h('span', { class: 'fx-combo' })
      ),
      h('button', {
        type: 'button',
        class: 'fx-btn fx-focus',
        text: '◎ Focus',
        'aria-pressed': 'false',
        title: 'Focus mode: hide side menus and show one part at a time',
        onclick: () => setFocus(!st.focus)
      }),
      h('button', {
        type: 'button',
        class: 'fx-btn fx-sprint',
        text: '⏱ Sprint',
        title: 'Start a 10, 15 or 25 minute focus sprint',
        onclick: sprintMenu
      }),
      h('button', {
        type: 'button',
        class: 'fx-btn fx-snd',
        'aria-label': 'Sound effects',
        title: 'Sound effects on or off',
        onclick: () => {
          st.sound = !st.sound;
          save();
          render();
          sound('ok');
        }
      })
    );
    document.body.append(hud, toasts, live);
    render();
    // every button press gets a tiny mechanical click
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('button, .button, a.mod-card');
      if (b && !b.closest('.fx-hud')) sound('click');
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  return {
    award,
    answer,
    win,
    burst: (el, n) => {
      const [x, y] = centre(el);
      burst(x, y, n || 40);
    },
    sound,
    toast,
    onFocus: f => focusHandlers.push(f),
    get focus() {
      return st.focus;
    },
    get state() {
      return Object.assign(
        { level: levelOf(st.xp), title: title(levelOf(st.xp)), dayStreak: dayStreak() },
        st
      );
    },
    setFocus
  };
})();
if (typeof window !== 'undefined') window.SparkFX = SparkFX;
if (typeof module !== 'undefined') module.exports = SparkFX;
