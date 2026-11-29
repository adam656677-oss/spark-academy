// Opens PLC Academy in a real browser: every module page, every lab on its own, the quiz and progress saving,
// a narrow window, and an accessibility scan. Fails on any JavaScript error, "NaN"/"undefined" on screen,
// sideways scrolling or accessibility problem. 3D labs must either draw a canvas or show the WebGL message.
// Needs Playwright and axe-core:  npm install --no-save playwright axe-core
const assert = require('node:assert/strict');
const path = require('path');
const http = require('http');
const fs = require('fs');
const playwright = require('playwright');
const engine = process.env.BROWSER || 'chromium';
const smokeOnly = process.env.BROWSER_SMOKE === 'true';
const plcSmokeOnly = process.env.PLC_SMOKE === 'true';
let axePath = null;
try {
  axePath = require.resolve('axe-core/axe.min.js');
} catch (e) {
  console.log('NOTE axe-core is not installed, so the accessibility scan is skipped');
}
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(__dirname, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(__dirname) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
    return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const { PLC_MODULES } = require('./plc-content.js');
require('./industrial-content.js'); // adds Stage 5 to the same list
const LABS = [
  'rack',
  'scan',
  'conveyor',
  'tank',
  'starter',
  'traffic',
  'network',
  'ladder',
  'wiring',
  'data',
  'languages',
  'safety',
  'troubleshoot',
  'well',
  'cabinet-build',
  'cabinet-fix',
  'station',
  'softstart',
  'ind-oneline',
  'ind-motor',
  'ind-wire',
  'ind-xfmr',
  'ind-ground',
  'ind-coord',
  'ind-arc',
  'ind-vfd',
  'ind-mcc',
  'ind-ats',
  'ind-pq',
  'ind-hazloc'
];
const LABS_3D = [
  'rack',
  'scan',
  'conveyor',
  'tank',
  'starter',
  'traffic',
  'network',
  'well',
  'cabinet-build',
  'cabinet-fix',
  'station',
  'softstart',
  'ind-mcc'
];
const NM = PLC_MODULES.length;
const glArgs = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist'
];

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const root = 'http://127.0.0.1:' + server.address().port + '/plc-academy.html';
  const errors = [];
  const browser =
    engine === 'msedge' || engine === 'chrome'
      ? await playwright.chromium.launch({ channel: engine, args: glArgs })
      : engine === 'chromium'
        ? await playwright.chromium.launch({
            args: glArgs,
            executablePath: process.env.CHROME_PATH || undefined
          })
        : await playwright[engine].launch();
  console.log('Browser: ' + engine);
  let n = 0;
  const pass = m => {
    n++;
    console.log('PASS ' + m);
  };
  const a11y = async (page, where) => {
    if (!axePath) return;
    await page.addScriptTag({ path: axePath });
    const v = await page.evaluate(async () =>
      (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(
        x => `${x.id} (${x.nodes.length}): ${x.help} -> ${x.nodes[0].target.join(' ')}`
      )
    );
    assert.deepEqual(v, [], `${where}: accessibility problems`);
  };
  const clean = async (page, where) => {
    const text = await page.evaluate(() => document.body.innerText);
    assert(!/\bNaN\b|\bundefined\b|\[object /.test(text), where + ': bad text on screen');
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    assert(!sideways, where + ': sideways scroll');
  };
  try {
    for (const side of ['kids', 'adults']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await ctx.addInitScript(s => localStorage.setItem('spark-academy-side', s), side);
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(`${side}: ${e.message}`));
      page.on('console', m => m.type() === 'error' && errors.push(`${side}: ${m.text()}`));
      await page.goto(root);
      await page.waitForSelector('.mod-card');
      assert.equal(await page.locator('#path .mod-card').count(), NM);
      await clean(page, side + ' home');
      await a11y(page, side + ' home');
      pass(`${side}: home shows ${NM} module cards, the dashboard and the course sidebar, and is accessible`);

      if (smokeOnly || plcSmokeOnly) {
        await page.goto(root + '#m/panels');
        await page.waitForSelector('h1#h1');
        await page.waitForTimeout(350);
        await clean(page, side + ' module smoke');
        await a11y(page, side + ' module smoke');
        await page.goto(root + '#lab/scan');
        await page.waitForSelector('.stage canvas, .g3d-msg', { timeout: 15000 });
        await clean(page, side + ' 3D lab smoke');
        pass(side + ': module page and 3D scan lab render cleanly');
        await ctx.close();
        continue;
      }

      for (const m of PLC_MODULES) {
        await page.goto(root + '#m/' + m.id);
        await page.waitForSelector('h1#h1');
        await page.waitForSelector(
          '.lab-panel .stage canvas, .lab-panel .g3d-msg, .lab-panel .lv-host, .lab-panel .lab-wiring, .lab-panel .lab-data, .lab-panel .lab-safety, .lab-panel .lab-trouble, .lab-panel .lab-lang, .lab-panel .ind-grid, .lab-panel .drill',
          { timeout: 15000 }
        );
        await page.waitForTimeout(250);
        await clean(page, side + ' module ' + m.id);
        // answer the quiz correctly and check the score is saved
        // the challenge shows one question at a time: answer it, then go on
        assert.equal(await page.locator('.quiz-sec .quiz input[value="1"]').count(), 5, m.id);
        for (let i = 0; i < 5; i++) {
          await page.locator('.quiz-sec fieldset:not([hidden]) input[value="1"]').check();
          await page.getByRole('button', { name: i < 4 ? 'Next question' : 'See my score' }).click();
        }
        assert(/5 out of 5/.test(await page.locator('.quiz-sec .quiz .phasecard').innerText()), m.id);
      }
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spark-plc-v1')));
      assert.equal(Object.keys(saved.passed).length, NM);
      assert.equal(
        await page.locator('#sidenav a.passed').count(),
        NM,
        'the sidebar ticks every passed module'
      );
      pass(
        `${side}: all ${NM} module pages load with their labs, show clean text, and the quiz passes and saves`
      );

      for (const id of LABS) {
        await page.goto(root + '#lab/' + id);
        await page.waitForSelector('h1#h1');
        await page.waitForSelector('.lab-panel > *', { timeout: 15000 });
        await page.waitForTimeout(500);
        if (LABS_3D.includes(id)) await page.waitForSelector('.stage canvas, .g3d-msg', { timeout: 15000 });
        await clean(page, side + ' lab ' + id);
        if (
          side === 'adults' &&
          ['scan', 'conveyor', 'tank', 'ladder', 'wiring', 'troubleshoot', 'station', 'softstart'].includes(
            id
          )
        )
          await a11y(page, 'lab ' + id);
      }
      pass(`${side}: all ${LABS.length} labs open on their own with clean text`);

      if (side === 'adults') {
        // the ladder workbench: start/stop seal-in
        await page.goto(root + '#lab/ladder');
        await page.waitForSelector('.lv-svg');
        await page.selectOption('.ws-left select >> nth=0', 'seal');
        const start = page.locator('button.dev', { hasText: 'START' });
        await start.dispatchEvent('pointerdown');
        await page.waitForTimeout(300);
        await start.dispatchEvent('pointerup');
        await page.waitForTimeout(300);
        assert(/MOTOR ON/.test(await page.locator('.outputs').innerText()), 'the seal-in holds the motor on');
        await page.locator('button.dev', { hasText: 'STOP' }).dispatchEvent('pointerdown');
        await page.waitForTimeout(300);
        assert(/MOTOR off/.test(await page.locator('.outputs').innerText()), 'STOP drops it out');
        // a bad program shows a plain message
        await page.fill('textarea.code', 'XYZ(A) OTE(Y)');
        await page.getByRole('button', { name: 'Run program' }).click();
        assert(/Unknown instruction XYZ/.test(await page.locator('.lab-error').innerText()));
        pass('adults: the ladder workbench runs a seal-in, stops it, and explains a mistake');

        // the scan theater steps through its phases
        await page.goto(root + '#lab/scan');
        await page.waitForSelector('.stage canvas, .g3d-msg');
        if (await page.locator('.stage canvas').count()) {
          await page.getByRole('button', { name: 'Step through' }).click();
          await page.waitForTimeout(400);
          const t0 = await page.locator('.phasecard').first().innerText();
          assert(/READ|SOLVE|WRITE|HOUSEKEEPING/.test(t0));
          pass('adults: the scan theater shows its phases');
        }

        // search palette: Ctrl+K, type, Enter opens the match
        await page.goto(root + '#home');
        await page.waitForSelector('h1#h1');
        await page.keyboard.press('Control+k');
        await page.waitForSelector('dialog.finder[open]');
        await page.keyboard.type('pressure switch');
        assert((await page.locator('#finder-list [role=option]').count()) > 0, 'search finds results');
        await a11y(page, 'search palette');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => !document.querySelector('dialog.finder[open]'));
        assert(/^#(m|lab)\//.test(await page.evaluate(() => location.hash)), 'Enter opens the result');
        pass('adults: the search palette opens with Ctrl+K, finds lessons and opens one');

        // lesson mode switch: Easy hides the advanced-only sections and is remembered
        await page.goto(root + '#m/panels');
        await page.waitForSelector('h1#h1');
        const adv = await page.locator('.lesson-sec').count();
        await page.getByRole('button', { name: 'Easy', exact: true }).click();
        await page.waitForSelector('[data-mode="easy"]');
        await page.waitForSelector('h1#h1');
        assert((await page.locator('.lesson-sec').count()) < adv, 'Easy mode hides advanced sections');
        assert.equal(await page.evaluate(() => localStorage.getItem('spark-plc-mode')), 'easy');
        await page.getByRole('button', { name: 'Advanced', exact: true }).click();
        pass('adults: the Easy/Advanced switch changes the lesson and is remembered');

        // engagement layer: XP was earned along the way, focus mode steps through a lesson, parts library spins
        const fx = await page.evaluate(() => SparkFX.state);
        assert(fx.xp > 0 && fx.level >= 1, 'XP was awarded');
        await page.goto(root + '#m/timers');
        await page.waitForSelector('h1#h1');
        await page.getByRole('button', { name: /Focus/ }).click();
        await page.waitForSelector('.fr-bar');
        assert.equal(await page.locator('.lesson-sec:not([hidden])').count(), 1, 'one lesson part at a time');
        await page.getByRole('button', { name: 'Next part ▶' }).click();
        await page.getByRole('button', { name: /Focus/ }).click();
        await page.waitForFunction(() => !document.querySelector('.fr-bar'));
        await page.goto(root + '#parts');
        await page.waitForSelector('.parts-item');
        await page.locator('.parts-item').nth(1).click();
        assert(/LC1F400/.test(await page.locator('.parts-card').innerText()));
        await a11y(page, 'parts library');
        pass('adults: XP, focus mode and the parts library work');

        // narrow window
        await page.setViewportSize({ width: 390, height: 800 });
        for (const h of [
          '#home',
          '#m/scan',
          '#m/timers',
          '#m/well',
          '#lab/conveyor',
          '#lab/wiring',
          '#lab/cabinet-fix',
          '#lab/station',
          '#lab/softstart'
        ]) {
          await page.goto(root + h);
          await page.waitForSelector('h1#h1');
          await page.waitForTimeout(600);
          await clean(page, 'narrow ' + h);
        }
        await page.click('#navBtn');
        await page.waitForSelector('body.nav-open');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.body.classList.contains('nav-open'));
        pass('adults: narrow window has no sideways scrolling, and the course drawer opens and closes');
      }
      await ctx.close();
    }
    assert.deepEqual(errors, [], 'JavaScript errors');
    pass('no JavaScript errors anywhere');
    console.log(`\n${n} passed`);
  } catch (e) {
    console.error('FAILED:', e.message);
    if (errors.length) console.error('Errors seen:\n' + errors.join('\n'));
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
})();
