// Opens the real pages in a browser and clicks through everything: the Kids/Adults
// start screen, every lab and its controls, every lesson and quiz on both sides, the
// progress tools, a narrow window, and the NEC guide. Fails on any JavaScript error,
// blank result, "NaN"/"undefined" on screen, sideways scrolling, or accessibility problem.
//
// Spark Academy targets Windows computers. CI runs this on Windows in Microsoft Edge,
// Google Chrome and Firefox.
//
// Needs Playwright and axe-core:  npm install --no-save playwright axe-core
// Then:  npm run test:browser
// BROWSER=msedge or BROWSER=chrome uses the installed Edge or Chrome; BROWSER=firefox
// or BROWSER=chromium uses Playwright's own copy (npx playwright install firefox).
// CHROME_PATH points BROWSER=chromium at a specific Chrome executable.
const assert = require('node:assert/strict');
const path = require('path');
const playwright = require('playwright');
const engine = process.env.BROWSER || 'chromium';
const smokeOnly = process.env.BROWSER_SMOKE === 'true';
let axePath = null;
try {
  axePath = require.resolve('axe-core/axe.min.js');
} catch (e) {
  console.log(
    'NOTE axe-core is not installed, so the accessibility scan is skipped (npm install --no-save axe-core)'
  );
}
const http = require('http');
const fs = require('fs');
// Serve the folder over http on a free local port, like a real web host would.
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(__dirname, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(__dirname) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
let root;

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  root = 'http://127.0.0.1:' + server.address().port;
  const errors = [];
  const watch = (page, tag) => {
    page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
    page.on('console', m => {
      if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`);
    });
    // Dialogs are dismissed unless a step asks to accept the next one.
    page.on('dialog', d => (page.acceptNext ? ((page.acceptNext = false), d.accept()) : d.dismiss()));
  };
  const browser =
    engine === 'msedge' || engine === 'chrome'
      ? await playwright.chromium.launch({ channel: engine })
      : await playwright[engine].launch(
          engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
        );
  console.log('Browser: ' + engine);
  // Accessibility scan (WCAG 2.1 A and AA rules) of the current page; fails on any violation.
  const a11y = async (page, where) => {
    if (!axePath) return;
    await page.addScriptTag({ path: axePath });
    const v = await page.evaluate(async () =>
      (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.flatMap(
        x => x.nodes.map(n => ({ rule: x.id, target: n.target, html: n.html, summary: n.failureSummary }))
      )
    );
    assert.deepEqual(v, [], `${where}: accessibility problems`);
  };
  let n = 0;
  const pass = name => {
    n++;
    console.log('PASS ' + name);
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    watch(page, 'index');
    await page.goto(root + '/index.html');
    // Start screen: only the two doors show until a side is chosen.
    assert(await page.locator('#welcome').isVisible(), 'start screen not shown');
    assert(!(await page.locator('main').isVisible()), 'site visible before a side is chosen');
    await a11y(page, 'start screen');
    const side = async a => {
      if ((await page.evaluate(() => document.body.dataset.audience)) !== 'none')
        await page.click('#changeSide');
      await page.click(a === 'kids' ? '#pickKids' : '#pickAdults');
      assert.equal(await page.evaluate(() => document.body.dataset.audience), a);
    };
    await side('kids');
    assert.equal(await page.innerText('#sideBadge'), 'Kids side');
    // Let fonts and other requests started by switching sides finish first: reloading mid-download makes
    // Firefox log the aborted requests as console errors, which this test (rightly) treats as failures.
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.reload();
    assert.equal(await page.evaluate(() => document.body.dataset.audience), 'kids', 'side not remembered');
    pass('Start screen shows two doors, opens the chosen side, and remembers it');
    const labs = await page.$$eval('[data-lab]', bs => bs.map(b => b.dataset.lab));
    assert.equal(labs.length, 31);
    assert.equal(await page.locator('[data-lesson]').count(), 28);
    pass('Page loads with 31 labs and 28 lessons');
    await a11y(page, 'kids home');

    // The 3D showcase must either render its interactive WebGL scene or provide
    // the designed fallback when WebGL 2 is unavailable on the test machine.
    await page.click('#hero3d button');
    await page.locator('#hero3d canvas.g3d-canvas, #hero3d .g3d-msg').first().waitFor({
      state: 'attached',
      timeout: 30000
    });
    assert(
      (await page.locator('#hero3d canvas.g3d-canvas').count()) === 1 ||
        (await page.locator('#hero3d .g3d-msg').count()) === 1,
      '3D showcase did not render or show its fallback'
    );
    pass('3D motor showcase starts or displays a graceful WebGL fallback');
    if (await page.locator('#hero3d canvas.g3d-canvas').count()) {
      const canvas = page.locator('#hero3d canvas.g3d-canvas');
      assert.equal(await canvas.getAttribute('role'), 'group', '3D canvas should be exposed as an interactive group');
      assert.equal(await canvas.getAttribute('tabindex'), '0', '3D canvas should be keyboard focusable');
      assert(/Drag to rotate/.test(await canvas.getAttribute('aria-label')), '3D canvas should explain its controls');
      const controls = page.locator('#hero3d .g3d-bar button');
      assert.equal(await controls.count(), 6, '3D toolbar should expose all six controls');
      const autoRotate = controls.nth(1);
      await canvas.focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Reset view');
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Auto-rotate');
      await page.keyboard.press('End');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Full screen');
      await page.keyboard.press('Home');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Reset view');
      await autoRotate.click();
      assert.equal(await autoRotate.getAttribute('aria-pressed'), 'true');
      assert.equal(await autoRotate.getAttribute('aria-label'), 'Turn automatic rotation off');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForFunction(
        () => document.querySelector('#hero3d .g3d-bar button:nth-child(2)')?.getAttribute('aria-pressed') === 'false'
      );
      assert.equal(await autoRotate.getAttribute('aria-pressed'), 'false', 'reduced motion should stop auto-rotation immediately');
      assert.equal(await autoRotate.getAttribute('aria-label'), 'Turn automatic rotation on');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      assert.equal(await autoRotate.getAttribute('aria-pressed'), 'false', 'clearing reduced motion should not restart animation unexpectedly');
      const pause = controls.nth(2);
      await pause.click();
      assert.equal(await pause.getAttribute('aria-pressed'), 'true');
      assert.equal(await pause.getAttribute('aria-label'), 'Resume the 3D animation');
      assert.equal(await pause.innerText(), 'Play');
      const labels = controls.nth(3);
      await labels.click();
      assert.equal(await labels.getAttribute('aria-pressed'), 'false');
      assert.equal(await labels.getAttribute('aria-label'), 'Show 3D labels');
      const quality = controls.nth(4);
      await quality.click();
      assert(/^Graphics quality:/.test(await quality.getAttribute('aria-label')));
      await a11y(page, '3D viewer controls');
      pass('3D viewer canvas and toolbar expose keyboard access and accurate changing control names');
    }


    if (smokeOnly) {
      await page.click('[data-lab="ohm"]');
      await page.waitForTimeout(450);
      await a11y(page, 'cross-browser lab smoke');
      await page.click('[data-lesson="0"]');
      await page.waitForSelector('#readerTitle');
      await page.waitForTimeout(450);
      await a11y(page, 'cross-browser lesson smoke');
      assert.deepEqual(errors, []);
      pass('Cross-browser smoke: home, WebGL render/fallback, lab, lesson and accessibility');
      return;
    }

    // Guided tour: six stops, each one highlighted, and it can be ended at any time.
    await page.click('#tourStart');
    for (let s = 0; s < 6; s++) {
      assert(await page.locator('#tour').isVisible(), 'tour card missing at stop ' + s);
      assert.equal(await page.locator('.tour-focus').count(), 1);
      assert((await page.textContent('#tourCount')).includes(`${s + 1} of 6`));
      if (s === 2) await a11y(page, 'tour');
      await page.click('#tourNext');
    }
    assert(!(await page.locator('#tour').isVisible()), 'tour did not finish');
    assert.equal(await page.locator('.tour-focus').count(), 0);
    await page.click('#tourStart');
    await page.click('#tourClose');
    assert(!(await page.locator('#tour').isVisible()));
    pass('Guided tour visits six sections and closes');

    // Word bank: filter, then jump from a word to its lesson.
    assert((await page.locator('#wordList dt').count()) >= 84, 'word bank is short');
    await page.fill('#wordSearch', 'neutral');
    assert((await page.locator('#wordList dt').count()) < 10);
    await page.fill('#wordSearch', 'zzzz');
    assert(await page.locator('#noWords').isVisible());
    await page.fill('#wordSearch', 'seal-in');
    await page.click('#wordList [data-goto]');
    assert((await page.innerText('#readerTitle')).includes('seal-in'));
    await page.click('#closeReader');
    await page.fill('#wordSearch', '');
    pass('Word bank filters and links to lessons');

    // Arcade: play each game to the end and collect stars.
    assert.equal(await page.locator('[data-play]').count(), 6);
    const finishRounds = async () => {
      for (let k = 0; k < 12 && !(await page.locator('#gAgain').count()); k++) {
        await page.click('#gC [data-g="0"]');
        await page.click('#gNext');
      }
    };
    for (const g of ['game-conduct', 'game-safe', 'game-ohm', 'game-logic']) {
      await page.click(`[data-play="${g}"]`);
      assert.equal(await page.getAttribute(`[data-lab="${g}"]`, 'aria-pressed'), 'true');
      await finishRounds();
      assert(/stars/.test(await page.innerText('#gStage')), g + ' did not finish');
      assert(/You got \d of \d+ right/.test(await page.innerText('#labResult')), g + ' result');
    }
    // Symbol match: turn every card over once to learn the deck, then pair them up.
    await page.click('[data-play="game-symbols"]');
    assert.equal(await page.locator('#gCards [data-card]').count(), 12);
    const where = {};
    const isMatched = async i => (await page.locator(`[data-card="${i}"].matched`).count()) > 0;
    for (let i = 0; i < 12; i++) {
      if (!(await isMatched(i))) await page.click(`[data-card="${i}"]`);
      const key = (await page.getAttribute(`[data-card="${i}"]`, 'aria-label'))
        .replace(/^Card \d+: /, '')
        .replace(/ (symbol|name)$/, '');
      (where[key] = where[key] || []).push(i);
    }
    assert.equal(Object.keys(where).length, 6);
    const won = async () => (await page.locator('#gAgain').count()) > 0;
    for (const [x, y] of Object.values(where))
      for (let tries = 0; tries < 3 && !(await won()) && !(await isMatched(x)); tries++) {
        await page.click(`[data-card="${x}"]`);
        if (!(await won()) && !(await isMatched(x))) await page.click(`[data-card="${y}"]`);
      }
    assert(await page.locator('#gAgain').count(), 'symbol match did not finish');
    await page.click('[data-play="game-breaker"]');
    for (let k = 0; k < 3; k++) {
      await page.click('#gPicks [data-pick] >> nth=5');
      await page.click('#gLock');
      assert(/best possible load/.test(await page.innerText('#labResult')));
      await page.click('#gNext');
    }
    assert(/You scored \d+ of 300/.test(await page.innerText('#labResult')));
    await page.evaluate(() => window.scrollTo(0, 0));
    assert(+(await page.innerText('#statLabs')) >= 6, 'labs tried not counted');
    assert(
      (await page.evaluate(() => JSON.parse(localStorage.getItem('spark-academy-play-v1')).kids.stars)) !=
        null
    );
    pass('All six arcade games can be played to the end, and stars and labs tried are saved');

    // Lab guide and previous/next buttons.
    await page.click('[data-lab="ohm"]');
    assert((await page.innerText('#guideCount')).includes('1 of 3'));
    const g1 = await page.innerText('#guideText');
    await page.click('#guideNext');
    assert.notEqual(await page.innerText('#guideText'), g1);
    await page.click('#labNext');
    assert.equal(await page.getAttribute('[data-lab="network"]', 'aria-pressed'), 'true');
    assert((await page.innerText('#guideCount')).includes('1 of 3'), 'guide did not restart for a new lab');
    await page.click('#labPrev');
    assert.equal(await page.getAttribute('[data-lab="ohm"]', 'aria-pressed'), 'true');
    pass('Every lab has a step guide, and labs can be stepped through in order');

    for (const lab of labs) {
      const before = errors.length;
      await page.click(`[data-lab="${lab}"]`);
      const panel = page.locator('#labPanel');
      for (const sel of await panel.locator('select').all())
        for (const v of await sel.evaluate(s => [...s.options].map(o => o.value))) await sel.selectOption(v);
      for (const cb of await panel.locator('input[type=checkbox]').all()) {
        await cb.click();
        await cb.click();
        await cb.click();
      }
      for (const r of await panel.locator('input[type=range]').all())
        for (const v of await r.evaluate(r => [r.min, r.max, (+r.min + +r.max) / 2]))
          await r.evaluate((r, v) => {
            r.value = v;
            r.dispatchEvent(new Event('input', { bubbles: true }));
          }, String(v));
      for (let round = 0; round < 3; round++)
        for (const b of (await panel.locator('button:enabled').all()).slice(0, 12))
          if (await b.isVisible()) await b.click({ timeout: 500 }).catch(() => {});
      const text = await page.innerText('#labPanel');
      assert(!/NaN|undefined/.test(text), `${lab}: shows NaN or undefined`);
      assert((await page.innerText('#labResult')).trim(), `${lab}: empty result`);
      await a11y(page, 'lab ' + lab);
      assert.equal(errors.length, before, `${lab}: ${errors.slice(before).join('; ')}`);
    }
    pass(
      'Every lab renders, survives every control' + (axePath ? ', and passes the accessibility scan' : '')
    );

    for (const aud of ['kids', 'adults']) {
      await side(aud);
      for (let i = 0; i < 28; i++) {
        await page.click(`[data-lesson="${i}"]`);
        for (let s = 0; s < 4; s++) await page.click('#nextStep', { force: true });
        await page.click('[data-start]');
        assert.equal(
          await page.locator('[data-answer]').first().evaluate(el => el === document.activeElement),
          true,
          `${aud} quiz did not focus its first answer`
        );
        for (let q = 0; q < 3; q++) {
          await page.click('[data-answer="0"]');
          await page.click('[data-next]');
          if (q === 0)
            assert.equal(
              await page.locator('[data-answer]').first().evaluate(el => el === document.activeElement),
              true,
              `${aud} quiz did not return focus to the next question`
            );
        }
        assert.equal(
          await page.locator('[data-start]').evaluate(el => el === document.activeElement),
          true,
          `${aud} quiz did not focus its result action`
        );
        const title = await page.innerText('#readerTitle');
        assert(
          (await page.innerText('#question')).includes('You scored'),
          `${aud} ${title}: quiz did not finish`
        );
        assert(!/undefined|NaN/.test(await page.innerText('#reader')), `${aud} ${title}: shows undefined`);
        for (const id of ['readerIdea', 'readerAnalogy', 'readerMyth', 'readerTruth', 'readerCaption'])
          assert((await page.innerText('#' + id)).trim(), `${aud} ${title}: ${id} is empty`);
        assert.equal(await page.locator('#readerDiagram svg').count(), 1, `${aud} ${title}: no picture`);
        assert((await page.locator('#readerTerms dt').count()) >= 3, `${aud} ${title}: key words missing`);
        assert.equal(
          await page.locator('#stepDone li').count(),
          3,
          `${aud} ${title}: earlier steps not kept`
        );
        assert(!(await page.locator('#learn').isVisible()), 'lesson list still showing behind the lesson');
        if (await page.isVisible('#relatedLab')) await page.click('#relatedLab');
        if (i === 0) await a11y(page, aud + ' lesson reader');
        await page.click('#closeReader');
      }
    }
    await side('kids');
    await page.click('[data-lab="circuit"]');
    assert(await page.locator('#labPanel .kid-tip').isVisible(), 'Kids lab tip missing');
    await page.click('[data-lesson="1"]');
    const kidStep = await page.innerText('#stepText'),
      kidIdea = await page.innerText('#readerIdea');
    await side('adults');
    assert.equal(await page.locator('#labPanel .kid-tip').count(), 0, 'Kids tip shown to Adults');
    await page.click('[data-lesson="1"]');
    assert.notEqual(await page.innerText('#stepText'), kidStep, 'Adults side shows the Kids steps');
    assert.notEqual(await page.innerText('#readerIdea'), kidIdea, 'Adults side shows the Kids big idea');
    await a11y(page, 'adults home and lesson');
    await page.click('#closeReader');
    // Progress: download a file, load it back, and fill in the certificate.
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#downloadProgress')]);
    const file = await dl.path();
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(saved.app, 'spark-academy');
    assert(saved.passed.kids.length > 0 || saved.passed.adults.length > 0, 'download is empty');
    page.acceptNext = true;
    await page.setInputFiles('#loadProgress', file);
    await page.waitForFunction(() =>
      document.getElementById('progressNote').textContent.startsWith('Loaded')
    );
    await page.evaluate(() => (window.print = () => {}));
    await page.fill('#certName', 'Test Learner');
    await page.click('#printCertificate');
    assert.equal(await page.innerText('#certName2'), 'Test Learner');
    assert(/lessons|every lesson/.test(await page.innerText('#certText')));
    await page.click('#resetProgress');
    assert.deepEqual(errors, []);
    pass('Every lesson, step-through, quiz and related-lab button works for Kids and Adults');

    // A narrow window, as when the browser is snapped to half of a small laptop screen.
    const narrow = await browser.newPage({ viewport: { width: 640, height: 700 } });
    watch(narrow, 'narrow');
    await narrow.goto(root + '/index.html');
    await narrow.click('#pickAdults');
    for (const lab of labs) {
      await narrow.click(`[data-lab="${lab}"]`);
      const w = await narrow.evaluate(() => document.documentElement.scrollWidth);
      assert(w <= 645, `${lab} is ${w}px wide in a 640px window`);
      const top = await narrow.evaluate(
        () => document.getElementById('labPanel').getBoundingClientRect().top
      );
      assert(top < 700 * 0.6, `${lab}: lab panel not brought into view in a narrow window`);
    }
    pass('No sideways scrolling in a narrow window, and choosing a lab brings it into view');

    const nec = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    watch(nec, 'nec');
    await nec.goto(root + '/nec-guide.html');
    assert.equal(await nec.innerText('#sideBadge'), 'Kids side', 'NEC guide should default to Kids');
    await nec.evaluate(() => localStorage.setItem('spark-academy-side', 'adults'));
    await nec.reload();
    assert.equal(await nec.innerText('#sideBadge'), 'Adults side', 'NEC guide ignores the chosen side');
    assert(await nec.locator('p.adults').first().isVisible());
    await nec.evaluate(() => localStorage.setItem('spark-academy-side', 'kids'));
    await nec.reload();
    assert.equal(await nec.innerText('#sideBadge'), 'Kids side');
    assert(await nec.locator('p.kids').first().isVisible());
    assert(await nec.getByText('Which edition?').isVisible());
    await a11y(nec, 'NEC guide');
    pass('NEC guide follows the chosen side and shows the edition notice');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(n + ' browser test groups passed');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
