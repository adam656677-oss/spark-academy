/* Spark Academy 3D toolkit.
   Loads three.js and its post-processing add-ons (vendor/three-bundle.js) on demand and gives every 3D
   scene the same things: a studio-lit, shadowed stage with reflections, a post-processing pipeline
   (ambient occlusion, bloom on lamps and LEDs, SMAA anti-aliasing) with automatic quality tiers, an orbit
   camera that works with mouse, touch and keyboard, camera fly-to moves, picking, crisp HTML labels,
   particle "current flow" along rounded wire paths, canvas screens, the Blender-made hardware library
   (assets/models.js), pause when off screen, and a clean dispose. If WebGL is missing, stage() resolves
   to null and shows a plain-language message. */
const Gfx3D = (() => {
  const SRC = 'vendor/three-bundle.js';
  const MODELS_SRC = 'assets/models.js';
  const CAD_SRC = 'assets/models-cad.js';
  const MESHOPT_SRC = 'vendor/meshopt_decoder.js';
  const QKEY = 'spark-3d-quality';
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

  const script = (src, ready) =>
    new Promise((ok, no) => {
      if (ready()) return ok(ready());
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => ok(ready());
      s.onerror = () => no(new Error('A 3D file could not be loaded (' + src + ').'));
      document.head.appendChild(s);
    });
  const load = () => {
    if (window.THREE && window.THREE.EffectComposer) return Promise.resolve(window.THREE);
    if (!loading)
      loading = script(SRC, () => window.THREE && window.THREE.EffectComposer && window.THREE).catch(e => {
        loading = null;
        throw e;
      });
    return loading;
  };
  /* The Blender-made hardware library: one glTF binary stored as base64 in a script, so it also loads when
     the site is opened straight from disk (browsers block fetch() on file:// pages). */
  let modelsP = null;
  const models = () => {
    if (!modelsP)
      modelsP = load()
        .then(() => script(MODELS_SRC, () => window.SPARK_MODELS_GLB))
        .then(
          b64 =>
            new Promise((ok, no) => {
              const bin = atob(b64);
              const buf = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
              new window.THREE.GLTFLoader().parse(buf.buffer, '', g => ok(g.scene), no);
            })
        )
        .then(lib => cadParts().then(cad => ((lib.userData.cad = cad), lib)))
        .catch(e => {
          modelsP = null;
          throw e;
        });
    return modelsP;
  };
  /* Real manufacturer parts (assets/models-cad.js): meshopt-compressed GLBs that stand in for the simple shapes
     of the same asset. Optional: if they cannot load, every scene keeps the simple shapes. */
  const b64bytes = b64 => {
    const bin = atob(b64);
    const buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return buf;
  };
  const cadParts = () =>
    script(MESHOPT_SRC, () => window.MeshoptDecoder)
      .then(dec => dec.ready.then(() => script(CAD_SRC, () => window.SPARK_CAD_PARTS)).then(parts => [dec, parts]))
      .then(([dec, parts]) =>
        Promise.all(
          Object.entries(parts).map(
            ([asset, p]) =>
              new Promise(ok => {
                const loader = new window.THREE.GLTFLoader().setMeshoptDecoder(dec);
                loader.parse(b64bytes(p.glb).buffer, '', g => ok([asset, { ...p, glb: null, scene: g.scene }]), () =>
                  ok(null)
                );
              })
          )
        )
      )
      .then(list => Object.fromEntries(list.filter(Boolean)))
      .catch(() => ({}));
  const QUALITY_NAMES = ['Ultra', 'High', 'Medium', 'Low', 'Lowest'];
  const getQualityPref = () => {
    try {
      return localStorage.getItem(QKEY) || 'auto';
    } catch (e) {
      return 'auto';
    }
  };
  const setQualityPref = v => {
    try {
      localStorage.setItem(QKEY, v);
    } catch (e) {}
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
    canvas.setAttribute('role', 'group');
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
        antialias: false,
        alpha: false,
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
    renderer.toneMappingExposure = o.exposure ?? 1.02;
    renderer.shadowMap.enabled = o.shadows !== false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    {
      // the backdrop: a soft studio gradient (screen-space background texture)
      const c = document.createElement('canvas');
      c.width = 32;
      c.height = 256;
      const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, o.bgTop || '#34414d');
      gr.addColorStop(0.55, o.bgMid || '#1b242d');
      gr.addColorStop(1, o.bgBottom || '#080c11');
      g.fillStyle = gr;
      g.fillRect(0, 0, 32, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      scene.background = t;
    }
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

    /* ---------- environment (reflections): a soft studio room ---------- */
    {
      const pm = new THREE.PMREMGenerator(renderer);
      const room = new THREE.RoomEnvironment(renderer);
      scene.environment = pm.fromScene(room, 0.035).texture;
      scene.environmentIntensity = o.envIntensity || 0.55;
      room.dispose && room.dispose();
      pm.dispose();
    }

    /* ---------- lights ---------- */
    scene.add(new THREE.HemisphereLight(0xe3daca, 0x2b2622, 0.38));
    const key = new THREE.DirectionalLight(0xfff4e6, 2.45);
    key.position.set(5, 9, 6);
    key.castShadow = renderer.shadowMap.enabled;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 4;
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
    const rim = new THREE.DirectionalLight(0xffb76f, 1.25);
    rim.position.set(-6, 4, -7);
    scene.add(rim);
    S.key = key;

    /* ---------- floor ---------- */
    if (o.floor !== false) {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(256, 256, 20, 256, 256, 256);
      grad.addColorStop(0, '#3c3834');
      grad.addColorStop(0.65, '#221e1b');
      grad.addColorStop(1, 'rgba(8,12,20,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(255,180,84,.075)';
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
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.42, metalness: 0.3 })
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
    let autoRotateButton = null;
    const motionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionPreferenceChange = event => {
      S.reduced = event.matches;
      if (!S.reduced) return;
      S.autoRotate = false;
      if (autoRotateButton) {
        autoRotateButton.setAttribute('aria-pressed', 'false');
        autoRotateButton.setAttribute('aria-label', 'Turn automatic rotation on');
      }
      if (fly) {
        Object.assign(view, { az: fly.to.az, el: fly.to.el, r: fly.to.r });
        view.t.copy(fly.to.t);
        Object.assign(goal, { az: view.az, el: view.el, r: view.r });
        goal.t.copy(view.t);
        fly = null;
        place();
        S.requestRender();
      }
    };
    if (motionQuery) {
      if (motionQuery.addEventListener) motionQuery.addEventListener('change', onMotionPreferenceChange);
      else if (motionQuery.addListener) motionQuery.addListener(onMotionPreferenceChange);
    }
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
      if (composer) composer.setSize(w, h);
      labelRenderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      S.w = w;
      S.h = h;
    };
    /* ---------- post-processing pipeline and quality tiers ---------- */
    // 0 Ultra: ambient occlusion + bloom + SMAA   1 High: bloom + SMAA   2 Medium: bloom, 1x pixels
    // 3 Low: no post-processing, no shadows        4 Lowest: as Low at 0.6x pixels
    const labelRenderer = new THREE.CSS2DRenderer();
    labelRenderer.domElement.className = 'g3d-labels';
    labelRenderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(labelRenderer.domElement);
    let composer = null,
      bloom = null,
      tier = 0;
    const pref = getQualityPref();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const buildPipeline = t => {
      tier = t;
      if (composer) {
        composer.passes.forEach(p => p.dispose && p.dispose());
        composer.dispose && composer.dispose();
        composer = null;
        bloom = null;
      }
      const pr = t <= 1 ? dpr : t <= 3 ? 1 : 0.6;
      renderer.setPixelRatio(pr);
      const shadows = o.shadows !== false && t <= 2;
      if (renderer.shadowMap.enabled !== shadows) {
        renderer.shadowMap.enabled = shadows;
        key.castShadow = shadows;
        scene.traverse(n => {
          if (n.material)
            (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => (m.needsUpdate = true));
        });
      }
      if (t <= 2) {
        const w = Math.max(host.clientWidth, 1),
          h = Math.max(host.clientHeight, 1);
        composer = new THREE.EffectComposer(renderer);
        composer.setPixelRatio(pr);
        composer.setSize(w, h);
        composer.addPass(new THREE.RenderPass(scene, camera));
        if (t === 0 && o.ao !== false) {
          const ao = new THREE.GTAOPass(scene, camera, w, h);
          ao.blendIntensity = 0.85;
          ao.updateGtaoMaterial &&
            ao.updateGtaoMaterial({
              radius: o.aoRadius || 0.6,
              distanceExponent: 1.6,
              thickness: 1.2,
              scale: 1
            });
          composer.addPass(ao);
        }
        bloom = new THREE.UnrealBloomPass(
          new THREE.Vector2(w, h),
          o.bloom ?? 0.82,
          0.5,
          o.bloomThreshold || 1.1
        );
        composer.addPass(bloom);
        composer.addPass(new THREE.OutputPass());
        if (t <= 1) composer.addPass(new THREE.SMAAPass(w * pr, h * pr));
      }
      S.quality = QUALITY_NAMES[t];
      if (qBtn) {
        const qualityName = (pref === 'auto' || getQualityPref() === 'auto' ? 'Auto · ' : '') + QUALITY_NAMES[t];
        qBtn.textContent = 'Quality: ' + qualityName;
        qBtn.setAttribute('aria-label', 'Graphics quality: ' + qualityName + '. Activate to change quality.');
      }
      size();
    };
    S.setQuality = v => {
      const choice = String(v || 'auto').trim().toLowerCase();
      const index = QUALITY_NAMES.map(q => q.toLowerCase()).indexOf(choice);
      if (choice !== 'auto' && index < 0) return false;
      setQualityPref(choice);
      auto = choice === 'auto';
      lat = 0;
      slow = 0;
      buildPipeline(auto ? 0 : index);
      return true;
    };
    S.getQuality = () => QUALITY_NAMES[tier];
    S.getQualityPreference = () => getQualityPref();
    let auto = pref === 'auto',
      qBtn = null;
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
        if (auto && lat > 90 && tier < 4 && ++slow > (lat > 250 ? 0 : 2)) {
          slow = 0;
          lat = 0;
          buildPipeline(Math.min(4, tier + (rawMs > 400 ? 2 : 1)));
        } else if (lat <= 90) slow = 0;
        void quality;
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
        if (composer) composer.render();
        else renderer.render(scene, camera);
        labelRenderer.render(scene, camera);
        lastRender = now;
        renderedPrev = true;
      }
      needOne = false;
    };
    place();
    raf = requestAnimationFrame(tick);

    S.stats = () => ({
      quality: QUALITY_NAMES[tier],
      tier,
      lat: Math.round(lat),
      minGap: Math.round(minGap)
    });
    S.snapshot = () => {
      if (composer) composer.render();
      else renderer.render(scene, camera);
      return canvas.toDataURL('image/png');
    };
    S.dispose = () => {
      S.disposed = true;
      if (motionQuery) {
        if (motionQuery.removeEventListener) motionQuery.removeEventListener('change', onMotionPreferenceChange);
        else if (motionQuery.removeListener) motionQuery.removeListener(onMotionPreferenceChange);
      }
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
      if (scene.background && scene.background.dispose) scene.background.dispose();
      if (composer) composer.passes.forEach(p => p.dispose && p.dispose());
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
    /** A crisp HTML label pinned to a 3D point (CSS2D). h is the old world-size hint: it picks the text size. */
    K.label = (text, o2 = {}) => {
      const d = document.createElement('div');
      const hh = o2.h || 0.42;
      d.className = 'g3d-label ' + (hh < 0.3 ? 'sm' : hh < 0.5 ? 'md' : 'lg');
      d.textContent = String(text);
      if (o2.bg) d.style.background = o2.bg;
      if (o2.border) d.style.borderColor = o2.border;
      if (o2.color) d.style.color = o2.color;
      const sp = new THREE.CSS2DObject(d);
      sp.userData.label = true;
      if (o2.pos) sp.position.set(...o2.pos);
      (o2.parent || S.labels).add(sp);
      sp.visible = S.labelsOn;
      S.labelList.push(sp);
      sp.setText = t => (d.textContent = String(t));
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
    /** A printed / engraved nameplate: lines of text on a brushed-metal (or cream) label. */
    K.nameplate = (lines, w = 2, h = 0.6, o2 = {}) => {
      const m = K.screen(w, h, 512);
      m.userData.draw((g, cw, ch) => {
        const gr = g.createLinearGradient(0, 0, 0, ch);
        if (o2.cream) {
          gr.addColorStop(0, '#f6f1e6');
          gr.addColorStop(1, '#e4dccb');
        } else {
          gr.addColorStop(0, '#d9d6cf');
          gr.addColorStop(0.5, '#b9b5ad');
          gr.addColorStop(1, '#cfcbc3');
        }
        g.fillStyle = gr;
        g.fillRect(0, 0, cw, ch);
        if (!o2.cream)
          for (let x = 0; x < cw; x += 2) {
            g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.08).toFixed(3) + ')';
            g.fillRect(x, 0, 1, ch);
          }
        g.strokeStyle = 'rgba(0,0,0,.45)';
        g.lineWidth = Math.max(2, ch * 0.03);
        g.strokeRect(g.lineWidth, g.lineWidth, cw - g.lineWidth * 2, ch - g.lineWidth * 2);
        const n = lines.length;
        lines.forEach((t, i) => {
          const big = i === 0;
          const fs = Math.min(
            (ch / (n + 0.6)) * (big ? 1.05 : 0.8),
            (cw * 0.92) / (t.length * (big ? 0.6 : 0.55))
          );
          g.font = (big ? 'bold ' : '') + Math.round(fs) + 'px "Barlow Condensed", Arial, sans-serif';
          g.fillStyle = o2.ink || '#17130e';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(t, cw / 2, (ch * (i + 0.8)) / (n + 0.6));
        });
      });
      m.material.toneMapped = true;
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
      const color = new THREE.Color(p.color || 0x7fe8a2);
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
      f.dispose = () => {
        const i = S.frames.indexOf(upd);
        if (i >= 0) S.frames.splice(i, 1);
        if (mesh.parent) mesh.parent.remove(mesh);
        geo.dispose();
        mesh.material.dispose();
      };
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
    /** A copy of one asset from the Blender library (Gfx3D.models() must have resolved). */
    K.model = (lib, name, pos = [0, 0, 0], parent = scene, scale = 1) => {
      const src = lib.getObjectByName('asset_' + name);
      if (!src) throw new Error('No model called ' + name);
      const m = src.clone(true);
      const cad = lib.userData.cad && lib.userData.cad[name];
      if (cad) realPart(m, name, cad);
      m.position.set(...pos);
      m.scale.setScalar(scale);
      m.traverse(n => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      parent.add(m);
      return m;
    };
    /* Put the maker's model in place of the simple shapes: rotated so its front faces +Z, scaled to fit the simple
       part's front (keeping its own proportions), centred on it with its back on the same mounting plane. The simple
       meshes stay as invisible pick targets (three.js still raycasts hidden meshes); wiring points move onto the
       real part's terminals; named moving parts in cad.keep stay visible on its front. */
    const realPart = (m, name, cad) => {
      const box = o => {
        o.updateMatrixWorld(true);
        const b = new THREE.Box3();
        o.traverse(n => n.isMesh && n.visible && b.expandByObject(n));
        return b;
      };
      // work in the model's own space, then put its transform back
      const saved = [m.position.clone(), m.quaternion.clone(), m.scale.clone()];
      m.position.set(0, 0, 0);
      m.quaternion.identity();
      m.scale.set(1, 1, 1);
      const was = box(m);
      const keep = new Set();
      (cad.keep || []).forEach(k => {
        const n = m.getObjectByName(k);
        if (n) n.traverse(c => keep.add(c));
      });
      m.traverse(n => {
        if (n.isMesh && !keep.has(n)) n.visible = false;
      });
      const r = cad.rot.map(d => (d * Math.PI) / 180);
      const pivot = new THREE.Group();
      pivot.name = 'real_' + name;
      pivot.rotation.set(r[0], r[1], r[2], 'YXZ');
      const part = cad.scene.clone(true);
      part.traverse(n => {
        if (!n.isMesh) return;
        // gltfpack may hang a mesh under its named node or name the mesh itself
        const id = (cad.colors && (cad.colors[n.name] ? n.name : n.parent && n.parent.name)) || n.name;
        const color = (cad.colors && cad.colors[id]) || (cad.finish && cad.finish.color);
        if (color || cad.finish) {
          n.material = n.material.clone();
          if (color) n.material.color.set(color);
          if (cad.finish && cad.finish.roughness != null) n.material.roughness = cad.finish.roughness;
          if (cad.finish && cad.finish.metalness != null) n.material.metalness = cad.finish.metalness;
        }
        const nn = cad.names && (cad.names[n.name] || (n.parent && cad.names[n.parent.name]));
        if (nn) n.name = nn;
      });
      pivot.add(part);
      const holder = new THREE.Group();
      holder.add(pivot);
      let b = box(holder);
      const size = b.getSize(new THREE.Vector3());
      const wsize = was.getSize(new THREE.Vector3());
      // true size (cad.scale units per metre), but never more than about twice the simple part's slot
      // cad.fit fills the slot (for scenes drawn at their own scale); otherwise never more than about twice it
      const fit = Math.min(wsize.x / size.x, wsize.y / size.y);
      const s = cad.fit ? fit : Math.min(cad.scale || 19, 1.9 * fit);
      holder.scale.setScalar(s);
      b = box(holder);
      const c = b.getCenter(new THREE.Vector3());
      const wc = was.getCenter(new THREE.Vector3());
      holder.position.set(wc.x - c.x, wc.y - c.y, was.min.z - b.min.z);
      m.add(holder);
      b = box(holder);
      const bs = b.getSize(new THREE.Vector3());
      const bc = b.getCenter(new THREE.Vector3());
      m.updateMatrixWorld(true);
      Object.entries(cad.terms || {}).forEach(([t, uv]) => {
        const e = m.getObjectByName('T__' + name + '__' + t);
        if (!e) return;
        const p = new THREE.Vector3(bc.x + uv[0] * bs.x, bc.y + uv[1] * bs.y, b.max.z + 0.01).applyMatrix4(m.matrixWorld);
        e.position.copy(e.parent.worldToLocal(p));
      });
      keep.forEach(n => {
        if (n.parent && !keep.has(n.parent)) n.position.z += b.max.z - was.max.z;
      });
      // other wiring points and marker points (LEDs, displays) keep x and y but move onto the real front
      const snap = new Set(cad.snap || []);
      m.traverse(n => {
        const t = n.name.startsWith('T__' + name + '__') && n.name.slice(name.length + 5);
        if (!(snap.has(n.name) || (t && !(cad.terms && cad.terms[t])))) return;
        const p = n.getWorldPosition(new THREE.Vector3());
        p.z = b.max.z + 0.01;
        n.position.copy(n.parent.worldToLocal(p));
      });
      holder.traverse(n => {
        if (n.isMesh) n.userData.realPart = cad.part;
      });
      m.position.copy(saved[0]);
      m.quaternion.copy(saved[1]);
      m.scale.copy(saved[2]);
    };
    /** World position of a named wiring point inside a model (a Blender empty called T__asset__terminal). */
    K.terminalPos = (model, asset, t) => {
      const e = model.getObjectByName('T__' + asset + '__' + t);
      if (!e) return null;
      model.updateWorldMatrix(true, true);
      return e.getWorldPosition(new THREE.Vector3());
    };

    /* ---------- overlay buttons ---------- */
    if (o.controls !== false) {
      const bar = document.createElement('div');
      bar.className = 'g3d-bar';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', '3D view controls');
      bar.addEventListener('keydown', event => {
        const buttons = [...bar.querySelectorAll('button:not(:disabled)')];
        const current = buttons.indexOf(document.activeElement);
        if (current < 0 || !buttons.length) return;
        let next = current;
        if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
        else if (event.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = buttons.length - 1;
        else return;
        event.preventDefault();
        buttons.forEach((button, index) => (button.tabIndex = index === next ? 0 : -1));
        buttons[next].focus();
      });
      const btn = (txt, label, fn, pressed) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.tabIndex = bar.children.length ? -1 : 0;
        b.textContent = txt;
        b.title = label;
        b.setAttribute('aria-label', label);
        if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
        b.onclick = () => fn(b);
        bar.appendChild(b);
        return b;
      };
      btn('Reset view', 'Reset the 3D camera', () => S.resetView());
      autoRotateButton = btn(
        'Auto-rotate',
        'Turn automatic rotation on or off',
        b => {
          S.autoRotate = !S.autoRotate;
          b.setAttribute('aria-pressed', String(S.autoRotate));
          b.setAttribute('aria-label', S.autoRotate ? 'Turn automatic rotation off' : 'Turn automatic rotation on');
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
          b.setAttribute('aria-label', S.paused ? 'Resume the 3D animation' : 'Pause the 3D animation');
        },
        false
      );
      btn(
        'Labels',
        'Show or hide the 3D labels',
        b => {
          S.setLabels(!S.labelsOn);
          b.setAttribute('aria-pressed', String(S.labelsOn));
          b.setAttribute('aria-label', S.labelsOn ? 'Hide 3D labels' : 'Show 3D labels');
        },
        true
      );
      qBtn = btn('Quality: ' + (auto ? 'Auto · ' : '') + S.quality, 'Graphics quality: ' + (auto ? 'Auto · ' : '') + S.quality + '. Activate to change quality.', () => {
        const order = ['auto', 'ultra', 'high', 'medium', 'low', 'lowest'];
        const cur = getQualityPref();
        const index = order.indexOf(cur);
        S.setQuality(order[(index + 1 + order.length) % order.length]);
      });
      if (host.requestFullscreen)
        btn('Full screen', 'Show the 3D view full screen', () => {
          if (document.fullscreenElement) document.exitFullscreen();
          else host.requestFullscreen();
        });
      host.appendChild(bar);
    }
    buildPipeline(auto ? 0 : Math.max(0, QUALITY_NAMES.map(q => q.toLowerCase()).indexOf(pref)));
    return S;
  }

  /** A harmless stand-in used when 3D is unavailable, so scene code never needs null checks. */
  const nullScene = () =>
    new Proxy(() => {}, {
      get: (_t, k) => (k === 'then' ? undefined : nullScene()),
      apply: () => nullScene()
    });

  return { stage, load, models, webglOK, reducedMotion, clamp, damp, ease, nullScene, QUALITY_NAMES };
})();
if (typeof module !== 'undefined') module.exports = { Gfx3D };
