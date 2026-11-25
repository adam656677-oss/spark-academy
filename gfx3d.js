/* Spark Academy 3D toolkit.
   Loads three.js (vendor/three.min.js) on demand and gives every 3D scene the same things:
   a lit, shadowed stage with a reflection environment, an orbit camera that works with mouse,
   touch and keyboard, camera fly-to moves, picking, glow sprites, particle "current flow" along
   rounded wire paths, canvas-texture labels and screens, pause when off screen, and a clean
   dispose. If WebGL is missing, stage() resolves to null and shows a plain-language message. */
const Gfx3D = (() => {
  const SRC = 'vendor/three.min.js';
  let loading = null;

  const webglOK = () => {
    try {
      // three.js r160 needs WebGL 2; probing for it first avoids three logging a console error when it is missing
      const c = document.createElement('canvas');
      const gl = window.WebGL2RenderingContext && c.getContext('webgl2');
      if (gl && gl.getExtension('WEBGL_lose_context')) gl.getExtension('WEBGL_lose_context').loseContext();
      return !!gl;
    } catch (e) {
      return false;
    }
  };

  const load = () => {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (!loading)
      loading = new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = SRC;
        s.onload = () => ok(window.THREE);
        s.onerror = () => {
          loading = null;
          no(new Error('The 3D library could not be loaded.'));
        };
        document.head.appendChild(s);
      });
    return loading;
  };

  const reducedMotion = () =>
    !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const fallback = (host, why, text) => {
    host.classList.add('g3d-fallback');
    const d = document.createElement('div');
    d.className = 'g3d-msg';
    d.setAttribute('role', 'note');
    d.innerHTML =
      '<b>3D view unavailable</b><span>' +
      (why || 'This browser cannot show 3D graphics (WebGL).') +
      ' Everything else on this page still works.' +
      (text ? '</span><span>' + text : '') +
      '</span>';
    host.appendChild(d);
  };

  /* Build a stage inside `host`. Options:
     label, cam {az, el, r, target:[x,y,z], fov}, min/max (zoom limits), autoRotate, floor, controls,
     background (css), shadows */
  async function stage(host, o = {}) {
    if (!webglOK()) {
      fallback(host, null, o.fallbackText);
      return null;
    }
    // Never hold up the page's load event: start 3D once the page has finished loading.
    if (document.readyState !== 'complete')
      await new Promise(ok => window.addEventListener('load', ok, { once: true }));
    await new Promise(ok => setTimeout(ok, 60));
    let THREE;
    try {
      THREE = await load();
    } catch (e) {
      fallback(host, e.message, o.fallbackText);
      return null;
    }
    host.classList.add('g3d');
    host.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'g3d-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      (o.label || '3D scene') +
        '. Drag to rotate, scroll or pinch to zoom. Arrow keys rotate, plus and minus zoom.'
    );
    host.appendChild(canvas);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: !!o.preserve
      });
    } catch (e) {
      host.innerHTML = '';
      fallback(host, 'The 3D graphics context could not start.', o.fallbackText);
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = o.exposure || 1.05;
    renderer.shadowMap.enabled = o.shadows !== false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera((o.cam && o.cam.fov) || 38, 1, 0.05, 200);
    const S = {
      THREE,
      host,
      canvas,
      renderer,
      scene,
      camera,
      time: 0,
      speed: 1,
      paused: false,
      reduced: reducedMotion(),
      labels: new THREE.Group(),
      frames: [],
      picks: [],
      disposed: false,
      visible: true,
      damp,
      clamp,
      ease
    };
    scene.add(S.labels);
    S.labelList = [];
    S.labelsOn = true;
    S.setLabels = v => {
      S.labelsOn = !!v;
      S.labelList.forEach(sp => (sp.visible = S.labelsOn));
      S.requestRender && S.requestRender();
    };

    /* ---------- environment (reflections) ---------- */
    {
      const env = new THREE.Scene();
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(20, 24, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          uniforms: {},
          vertexShader:
            'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec3 p;void main(){float h=normalize(p).y*.5+.5;vec3 lo=vec3(.05,.07,.11),hi=vec3(.32,.42,.58);gl_FragColor=vec4(mix(lo,hi,pow(h,1.4)),1.);}'
        })
      );
      env.add(dome);
      const panel = (w, h, x, y, z, s) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(s, s, s * 1.05), side: THREE.DoubleSide })
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        env.add(m);
      };
      panel(10, 4, 0, 12, 4, 9);
      panel(5, 7, -12, 5, 2, 5);
      panel(5, 7, 12, 4, -3, 3.5);
      panel(8, 2, 0, 3, -13, 2.5);
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(env, 0.03).texture;
      scene.environmentIntensity = 0.9;
      pm.dispose();
      dome.geometry.dispose();
      dome.material.dispose();
    }

    /* ---------- lights ---------- */
    scene.add(new THREE.HemisphereLight(0xaec7ff, 0x1a2233, 0.55));
    const key = new THREE.DirectionalLight(0xfff4e6, 2.3);
    key.position.set(5, 9, 6);
    key.castShadow = renderer.shadowMap.enabled;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -9;
    sc.right = 9;
    sc.top = 9;
    sc.bottom = -9;
    sc.near = 1;
    sc.far = 30;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.03;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x6fb3ff, 1.1);
    rim.position.set(-6, 4, -7);
    scene.add(rim);
    S.key = key;

    /* ---------- floor ---------- */
    if (o.floor !== false) {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(256, 256, 20, 256, 256, 256);
      grad.addColorStop(0, '#26364f');
      grad.addColorStop(0.7, '#141d2d');
      grad.addColorStop(1, 'rgba(10,15,24,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(130,200,255,.10)';
      g.lineWidth = 1;
      for (let i = 0; i <= 512; i += 32) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, 512);
        g.moveTo(0, i);
        g.lineTo(512, i);
        g.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(o.floorSize || 12, 64),
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.55, metalness: 0.25 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = o.floorY || 0;
      floor.receiveShadow = true;
      scene.add(floor);
      S.floor = floor;
    }

    /* ---------- orbit camera ---------- */
    const cam0 = Object.assign({ az: 0.6, el: 0.42, r: 12, target: [0, 1, 0] }, o.cam || {});
    const view = { az: cam0.az, el: cam0.el, r: cam0.r, t: new THREE.Vector3(...cam0.target) };
    const goal = { az: view.az, el: view.el, r: view.r, t: view.t.clone() };
    let fly = null;
    const minR = o.min || 2.5,
      maxR = o.max || 40;
    S.autoRotate = o.autoRotate === undefined ? false : !!o.autoRotate && !S.reduced;
    const place = () => {
      const phi = Math.PI / 2 - view.el;
      // narrow (portrait-ish) views step back so the whole scene still fits
      const r = view.r * Math.max(1, 1.55 / (camera.aspect || 1.6));
      camera.position.set(
        view.t.x + r * Math.sin(phi) * Math.sin(view.az),
        view.t.y + r * Math.cos(phi),
        view.t.z + r * Math.sin(phi) * Math.cos(view.az)
      );
      camera.lookAt(view.t);
    };
    S.view = view;
    S.flyTo = (c, ms = 1100) => {
      if (S.reduced) ms = 1;
      const from = { az: view.az, el: view.el, r: view.r, t: view.t.clone() };
      const to = {
        az: c.az === undefined ? view.az : c.az,
        el: c.el === undefined ? view.el : clamp(c.el, -0.1, 1.5),
        r: c.r === undefined ? view.r : clamp(c.r, minR, maxR),
        t: c.target ? new THREE.Vector3(...c.target) : view.t.clone()
      };
      // take the short way round
      while (to.az - from.az > Math.PI) to.az -= Math.PI * 2;
      while (to.az - from.az < -Math.PI) to.az += Math.PI * 2;
      fly = { from, to, ms, t0: performance.now() };
    };
    S.resetView = () => S.flyTo({ az: cam0.az, el: cam0.el, r: cam0.r, target: cam0.target }, 900);
    S.setView = c => {
      Object.assign(view, { az: c.az ?? view.az, el: c.el ?? view.el, r: c.r ?? view.r });
      if (c.target) view.t.set(...c.target);
      Object.assign(goal, { az: view.az, el: view.el, r: view.r });
      goal.t.copy(view.t);
      place();
    };

    const ptrs = new Map();
    let drag = null,
      pinch0 = 0,
      moved = 0;
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      fly = null;
      moved = 0;
      drag = { pan: e.button === 2 || e.shiftKey, x: e.clientX, y: e.clientY };
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      }
      S.autoRotate = false;
    });
    canvas.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) {
        hover(e);
        return;
      }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0) goal.r = clamp((goal.r * pinch0) / d, minR, maxR);
        pinch0 = d;
        moved += 5;
        return;
      }
      if (!drag) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (drag.pan) {
        const k = goal.r * 0.0016;
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
        goal.t.addScaledVector(right, -dx * k).addScaledVector(new THREE.Vector3(0, 1, 0), dy * k);
      } else {
        goal.az -= dx * 0.0074;
        goal.el = clamp(goal.el + dy * 0.0058, 0.02, 1.45);
      }
    });
    const up = e => {
      const wasClick = moved < 6 && ptrs.size === 1;
      ptrs.delete(e.pointerId);
      if (!ptrs.size) drag = null;
      pinch0 = 0;
      if (wasClick && e.type === 'pointerup') clicked(e);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      e => {
        // Zoom only when the 3D view has focus, so the page can still scroll normally.
        if (document.activeElement !== canvas && !e.ctrlKey) return;
        e.preventDefault();
        goal.r = clamp(goal.r * Math.exp(e.deltaY * 0.0012), minR, maxR);
      },
      { passive: false }
    );
    canvas.addEventListener('keydown', e => {
      const k = e.key;
      let used = true;
      if (k === 'ArrowLeft') goal.az += 0.18;
      else if (k === 'ArrowRight') goal.az -= 0.18;
      else if (k === 'ArrowUp') goal.el = clamp(goal.el + 0.1, 0.02, 1.45);
      else if (k === 'ArrowDown') goal.el = clamp(goal.el - 0.1, 0.02, 1.45);
      else if (k === '+' || k === '=') goal.r = clamp(goal.r * 0.88, minR, maxR);
      else if (k === '-' || k === '_') goal.r = clamp(goal.r / 0.88, minR, maxR);
      else if (k === '0') S.resetView();
      else used = false;
      if (used) {
        e.preventDefault();
        S.autoRotate = false;
        fly = null;
      }
    });

    /* ---------- picking ---------- */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = e => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const list = S.picks.filter(m => m.visible);
      const h = ray.intersectObjects(list, true)[0];
      if (!h) return null;
      let m = h.object;
      while (m && !(m.userData && m.userData.pick)) m = m.parent;
      return m ? { object: m, point: h.point } : null;
    };
    let pickHandler = null,
      hoverHandler = null,
      lastHover = null;
    const hover = e => {
      if (!S.picks.length) return;
      const h = hit(e);
      canvas.style.cursor = h ? 'pointer' : 'grab';
      const o2 = h ? h.object : null;
      if (o2 !== lastHover) {
        lastHover = o2;
        if (hoverHandler) hoverHandler(o2);
      }
    };
    const clicked = e => {
      if (!pickHandler) return;
      const h = hit(e);
      if (h) pickHandler(h.object, h.point, e);
    };
    /** Register objects (and their children) whose userData.pick is set as clickable. */
    S.pickable = (obj, data) => {
      obj.userData = Object.assign(obj.userData || {}, { pick: true }, data || {});
      S.picks.push(obj);
      return obj;
    };
    S.onPick = fn => (pickHandler = fn);
    S.onHover = fn => (hoverHandler = fn);
    S.focusPick = obj => {
      /* keyboard route to the same action as a click (scenes wire their own list) */
      if (pickHandler) pickHandler(obj);
    };

    /* ---------- sizing, loop, lifecycle ---------- */
    const size = () => {
      const w = Math.max(host.clientWidth, 1),
        h = Math.max(host.clientHeight, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      S.w = w;
      S.h = h;
    };
    const ro = new ResizeObserver(size);
    ro.observe(host);
    size();
    const io = new IntersectionObserver(es => {
      S.visible = es[es.length - 1].isIntersecting;
    });
    io.observe(host);

    S.onFrame = fn => {
      S.frames.push(fn);
      return fn;
    };
    let last = performance.now(),
      raf = 0,
      needOne = true,
      lastRender = 0,
      minGap = 0,
      quality = 0,
      renderedPrev = false,
      lat = 0,
      slow = 0;
    S.requestRender = () => (needOne = true);
    const tick = now => {
      if (S.disposed) return;
      raf = requestAnimationFrame(tick);
      const rawMs = now - last;
      const dt = Math.min(rawMs / 1000, 0.05);
      last = now;
      // Adaptive quality. render() only queues GPU work, so the real cost shows up as how long the NEXT
      // animation frame takes to arrive after we drew. When that is long (slow or software GPU), draw fewer
      // pixels and less often so the rest of the page stays responsive.
      if (renderedPrev && S.visible && !document.hidden) {
        renderedPrev = false;
        lat = lat ? lat * 0.6 + Math.min(rawMs, 600) * 0.4 : rawMs;
        minGap = lat > 60 ? Math.min(500, lat * 2.5 - 16) : 0;
        if (lat > 90 && quality < 3 && ++slow > 2) {
          slow = 0;
          quality++;
          if (quality === 1) renderer.setPixelRatio(1);
          else if (quality === 2) {
            renderer.shadowMap.enabled = false;
            key.castShadow = false;
            scene.traverse(n => {
              if (n.material)
                (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => (m.needsUpdate = true));
            });
          } else renderer.setPixelRatio(0.6);
          size();
        } else if (lat <= 90) slow = 0;
      }
      if (document.hidden || !S.visible) return;
      if (!S.paused || needOne) {
        const sdt = S.paused ? 0 : dt * S.speed;
        S.time += sdt;
        for (const f of S.frames) f(sdt, S.time, dt);
      }
      // camera easing runs even while paused so the view stays responsive
      if (fly) {
        const k = Math.min((now - fly.t0) / fly.ms, 1),
          e2 = ease(k);
        view.az = fly.from.az + (fly.to.az - fly.from.az) * e2;
        view.el = fly.from.el + (fly.to.el - fly.from.el) * e2;
        view.r = fly.from.r + (fly.to.r - fly.from.r) * e2;
        view.t.lerpVectors(fly.from.t, fly.to.t, e2);
        Object.assign(goal, { az: view.az, el: view.el, r: view.r });
        goal.t.copy(view.t);
        if (k >= 1) fly = null;
      } else {
        if (S.autoRotate) goal.az += dt * 0.12;
        const l = S.reduced ? 40 : 9;
        view.az = damp(view.az, goal.az, l, dt);
        view.el = damp(view.el, goal.el, l, dt);
        view.r = damp(view.r, goal.r, l, dt);
        view.t.x = damp(view.t.x, goal.t.x, l, dt);
        view.t.y = damp(view.t.y, goal.t.y, l, dt);
        view.t.z = damp(view.t.z, goal.t.z, l, dt);
      }
      place();
      // Adaptive quality: on a slow GPU (or software rendering) drop to 1x pixels, then no shadows, and
      // render less often so the page stays responsive.
      if (now - lastRender >= (needOne ? 0 : minGap)) {
        renderer.render(scene, camera);
        lastRender = now;
        renderedPrev = true;
      }
      needOne = false;
    };
    place();
    raf = requestAnimationFrame(tick);

    S.stats = () => ({ quality, lat: Math.round(lat), minGap: Math.round(minGap) });
    S.snapshot = () => {
      renderer.render(scene, camera);
      return canvas.toDataURL('image/png');
    };
    S.dispose = () => {
      S.disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse(n => {
        if (n.geometry) n.geometry.dispose();
        const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
        ms.forEach(m => {
          for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
          m.dispose();
        });
      });
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      host.innerHTML = '';
      host.classList.remove('g3d');
    };

    /* ---------- kit: things scenes build with ---------- */
    const matCache = new Map();
    const K = (S.k = {});
    K.mat = (color, p = {}) => {
      const key = color + JSON.stringify(p);
      if (matCache.has(key) && !p.unique) return matCache.get(key);
      const m = new THREE.MeshStandardMaterial({
        color,
        metalness: p.m ?? 0.2,
        roughness: p.r ?? 0.55,
        emissive: p.e ?? 0x000000,
        emissiveIntensity: p.ei ?? 1,
        transparent: p.a !== undefined && p.a < 1,
        opacity: p.a ?? 1,
        side: p.side ?? THREE.FrontSide
      });
      if (!p.unique) matCache.set(key, m);
      return m;
    };
    K.add = (mesh, parent = scene, shadow = true) => {
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    K.box = (w, h, d, mat, pos = [0, 0, 0], parent) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(...pos);
      return K.add(m, parent);
    };
    K.cyl = (rt, rb, h, mat, pos = [0, 0, 0], parent, seg = 32) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(...pos);
      return K.add(m, parent);
    };
    K.sphere = (r, mat, pos = [0, 0, 0], parent, seg = 24) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg / 2), mat);
      m.position.set(...pos);
      return K.add(m, parent);
    };
    /** Box with rounded vertical edges and a small bevel, centered on its origin. */
    K.rbox = (w, h, d, r, mat, pos = [0, 0, 0], parent) => {
      const s = new THREE.Shape(),
        x = -w / 2,
        y = -d / 2;
      r = Math.min(r, w / 2 - 0.001, d / 2 - 0.001);
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y);
      s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + d - r);
      s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
      s.lineTo(x + r, y + d);
      s.quadraticCurveTo(x, y + d, x, y + d - r);
      s.lineTo(x, y + r);
      s.quadraticCurveTo(x, y, x + r, y);
      const bevel = Math.min(0.02, h / 6);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: h - bevel * 2,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
        curveSegments: 6
      });
      g.rotateX(-Math.PI / 2);
      g.translate(0, bevel, 0);
      g.translate(0, -h / 2, 0);
      const m = new THREE.Mesh(g, mat);
      m.position.set(...pos);
      return K.add(m, parent);
    };
    K.group = (pos = [0, 0, 0], parent = scene) => {
      const g = new THREE.Group();
      g.position.set(...pos);
      parent.add(g);
      return g;
    };
    const tex = canvas2 => {
      const t = new THREE.CanvasTexture(canvas2);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    /** A text label that always faces the camera. world size ~ `h` units tall. */
    K.label = (text, o2 = {}) => {
      const s = 3,
        fs = (o2.fs || 26) * s,
        pad = 10 * s;
      const c = document.createElement('canvas');
      const g = c.getContext('2d');
      g.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
      const lines = String(text).split('\n');
      const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + pad * 2;
      const h = Math.ceil(lines.length * fs * 1.25) + pad * 2;
      c.width = w;
      c.height = h;
      g.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
      g.fillStyle = o2.bg || 'rgba(8,16,28,.82)';
      g.strokeStyle = o2.border || 'rgba(140,200,255,.55)';
      g.lineWidth = 2 * s;
      const rr = 12 * s;
      g.beginPath();
      g.roundRect ? g.roundRect(2, 2, w - 4, h - 4, rr) : g.rect(2, 2, w - 4, h - 4);
      g.fill();
      g.stroke();
      g.fillStyle = o2.color || '#eaf6ff';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      lines.forEach((l, i) => g.fillText(l, w / 2, pad + fs * 0.62 + i * fs * 1.25));
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthTest: false, depthWrite: false })
      );
      const hh = o2.h || 0.42;
      sp.scale.set((hh * w) / h, hh, 1);
      sp.renderOrder = 20;
      sp.userData.label = true;
      if (o2.pos) sp.position.set(...o2.pos);
      (o2.parent || S.labels).add(sp);
      sp.visible = S.labelsOn;
      S.labelList.push(sp);
      return sp;
    };
    /** A flat screen made of a canvas; call .draw(fn(ctx,w,h)) any time. */
    K.screen = (w, h, px = 256, mat = {}) => {
      const c = document.createElement('canvas');
      c.width = px;
      c.height = Math.round((px * h) / w);
      const g = c.getContext('2d');
      const t = tex(c);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: t, toneMapped: false, ...mat })
      );
      m.userData.draw = fn => {
        fn(g, c.width, c.height);
        t.needsUpdate = true;
        needOne = true;
      };
      return m;
    };
    const glowTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.25, 'rgba(255,255,255,.55)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
      return tex(c);
    })();
    K.glow = (color, size = 1, pos = [0, 0, 0], parent = scene) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      sp.scale.set(size, size, 1);
      sp.position.set(...pos);
      sp.userData.size = size;
      sp.renderOrder = 10;
      parent.add(sp);
      return sp;
    };
    /** An LED: small emissive lens plus a glow halo. led.set(true/false) */
    K.led = (color, pos, parent, r = 0.05) => {
      const on = K.mat(color, { e: color, ei: 3.2, r: 0.2, m: 0, unique: true });
      const off = K.mat(new THREE.Color(color).multiplyScalar(0.18).getHex(), { r: 0.3, m: 0, unique: true });
      const lens = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10), off);
      lens.position.set(...pos);
      parent.add(lens);
      const halo = K.glow(color, r * 8, pos, parent);
      halo.visible = false;
      const led = {
        lens,
        halo,
        on: false,
        set(v) {
          v = !!v;
          if (v === led.on) return;
          led.on = v;
          lens.material = v ? on : off;
          halo.visible = v;
          needOne = true;
        }
      };
      return led;
    };
    /** Round a polyline into a smooth CurvePath (right-angle wire routing). */
    K.route = (pts, radius = 0.25) => {
      const P = pts.map(p => new THREE.Vector3(...p));
      const cp = new THREE.CurvePath();
      let prev = P[0].clone();
      for (let i = 1; i < P.length - 1; i++) {
        const a = P[i - 1],
          b = P[i],
          c = P[i + 1];
        const d1 = b.clone().sub(a),
          d2 = c.clone().sub(b);
        const rr = Math.min(radius, d1.length() / 2, d2.length() / 2);
        const p1 = b.clone().sub(d1.normalize().multiplyScalar(rr));
        const p2 = b.clone().add(d2.normalize().multiplyScalar(rr));
        if (prev.distanceTo(p1) > 1e-4) cp.add(new THREE.LineCurve3(prev, p1));
        cp.add(new THREE.QuadraticBezierCurve3(p1, b.clone(), p2));
        prev = p2;
      }
      cp.add(new THREE.LineCurve3(prev, P[P.length - 1].clone()));
      return cp;
    };
    K.tube = (curve, radius, mat, parent = scene) => {
      const g = new THREE.TubeGeometry(
        curve,
        Math.max(24, Math.round(curve.getLength() * 14)),
        radius,
        10,
        false
      );
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    /** Particles that stream along a curve to show current / data / fluid. flow.level 0..1, flow.dir +1/-1. */
    K.flow = (curve, p = {}) => {
      const n = p.count || Math.max(10, Math.round(curve.getLength() * 3.2));
      const color = new THREE.Color(p.color || 0x7fe8de);
      const geo = new THREE.SphereGeometry(p.size || 0.065, 10, 8);
      const mesh = new THREE.InstancedMesh(
        geo,
        new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.95 }),
        n
      );
      mesh.frustumCulled = false;
      (p.parent || scene).add(mesh);
      const dummy = new THREE.Object3D();
      const f = {
        mesh,
        level: 0,
        shown: 0,
        dir: 1,
        speed: p.speed || 0.5,
        phase: 0,
        curve,
        n,
        setColor(c) {
          mesh.material.color.set(c);
        }
      };
      const pt = new THREE.Vector3();
      const upd = (dt, t) => {
        f.shown = damp(f.shown, f.level, 10, dt || 0.016);
        mesh.visible = f.shown > 0.01;
        if (!mesh.visible) return;
        f.phase = (f.phase + f.dir * f.speed * f.level * (dt || 0)) % 1;
        for (let i = 0; i < n; i++) {
          const u = (((i / n + f.phase) % 1) + 1) % 1;
          f.curve.getPointAt(u, pt);
          dummy.position.copy(pt);
          dummy.scale.setScalar(f.shown * (0.75 + 0.25 * Math.sin(t * 6 + i)));
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      };
      S.onFrame(upd);
      return f;
    };
    /** Smoothly approach a number each frame: v = K.spring(initial); v.to = x; read v.v */
    K.smooth = (init, lambda = 8) => {
      const s = { v: init, to: init };
      S.onFrame((dt, _t, rdt) => {
        s.v = damp(s.v, s.to, lambda, rdt || dt || 0.016);
      });
      return s;
    };
    K.color = c => new THREE.Color(c);

    /* ---------- overlay buttons ---------- */
    if (o.controls !== false) {
      const bar = document.createElement('div');
      bar.className = 'g3d-bar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', '3D view controls');
      const btn = (txt, label, fn, pressed) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = txt;
        b.title = label;
        b.setAttribute('aria-label', label);
        if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
        b.onclick = () => fn(b);
        bar.appendChild(b);
        return b;
      };
      btn('Reset view', 'Reset the 3D camera', () => S.resetView());
      btn(
        'Auto-rotate',
        'Turn automatic rotation on or off',
        b => {
          S.autoRotate = !S.autoRotate;
          b.setAttribute('aria-pressed', String(S.autoRotate));
        },
        S.autoRotate
      );
      btn(
        'Pause',
        'Pause or resume the 3D animation',
        b => {
          S.paused = !S.paused;
          b.setAttribute('aria-pressed', String(S.paused));
          b.textContent = S.paused ? 'Play' : 'Pause';
        },
        false
      );
      btn(
        'Labels',
        'Show or hide the 3D labels',
        b => {
          S.setLabels(!S.labelsOn);
          b.setAttribute('aria-pressed', String(S.labelsOn));
        },
        true
      );
      if (host.requestFullscreen)
        btn('Full screen', 'Show the 3D view full screen', () => {
          if (document.fullscreenElement) document.exitFullscreen();
          else host.requestFullscreen();
        });
      host.appendChild(bar);
    }
    return S;
  }

  /** A harmless stand-in used when 3D is unavailable, so scene code never needs null checks. */
  const nullScene = () =>
    new Proxy(() => {}, {
      get: (_t, k) => (k === 'then' ? undefined : nullScene()),
      apply: () => nullScene()
    });

  return { stage, load, webglOK, reducedMotion, clamp, damp, ease, nullScene };
})();
if (typeof module !== 'undefined') module.exports = { Gfx3D };
