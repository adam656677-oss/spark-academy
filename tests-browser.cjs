// Opens the real pages in headless Chromium and clicks through everything:
// every lab and its controls, every lesson and quiz in both audiences, phone
// width, and the NEC guide. Fails on any JavaScript error, blank result,
// "NaN"/"undefined" on screen, or sideways scrolling on a phone.
//
// Needs Playwright:  npm install --no-save playwright && npx playwright install chromium
// Then:              npm run test:browser
// To use a Chrome that is already installed, set CHROME_PATH.
const assert = require('node:assert/strict');
const path = require('path');
const playwright = require('playwright');
// BROWSER=chromium (default), firefox, or webkit (the engine behind Safari).
const engine = process.env.BROWSER || 'chromium';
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
  const browser = await playwright[engine].launch(
    engine === 'chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  );
  console.log('Browser: ' + engine);
  // Accessibility scan (WCAG 2.1 A and AA rules) of the current page; fails on any violation.
  const a11y = async (page, where) => {
    if (!axePath) return;
    await page.addScriptTag({ path: axePath });
    const v = await page.evaluate(async () =>
      (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(
        x => `${x.id} (${x.nodes.length}): ${x.help}`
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
    const labs = await page.$$eval('[data-lab]', bs => bs.map(b => b.dataset.lab));
    assert.equal(labs.length, 28);
    assert.equal(await page.locator('[data-lesson]').count(), 28);
    pass('Page loads with 28 labs and 28 lessons');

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
      await page.click('#' + aud);
      for (let i = 0; i < 28; i++) {
        await page.click(`[data-lesson="${i}"]`);
        for (let s = 0; s < 4; s++) await page.click('#nextStep', { force: true });
        await page.click('[data-start]');
        for (let q = 0; q < 3; q++) {
          await page.click('[data-answer="0"]');
          await page.click('[data-next]');
        }
        const title = await page.innerText('#readerTitle');
        assert(
          (await page.innerText('#question')).includes('You scored'),
          `${aud} ${title}: quiz did not finish`
        );
        assert(!/undefined|NaN/.test(await page.innerText('#reader')), `${aud} ${title}: shows undefined`);
        if (await page.isVisible('#relatedLab')) await page.click('#relatedLab');
        if (i === 0) await a11y(page, aud + ' lesson reader');
        await page.click('#closeReader');
      }
    }
    await page.click('#kids');
    await page.click('[data-lab="circuit"]');
    assert(await page.locator('#labPanel .kid-tip').isVisible(), 'Kids lab tip missing');
    await page.click('#adults');
    assert.equal(await page.locator('#labPanel .kid-tip').count(), 0, 'Kids tip shown to Adults');
    await page.click('[data-lesson="1"]');
    const adultStep = await page.innerText('#stepText');
    await page.click('#kids');
    assert.notEqual(await page.innerText('#stepText'), adultStep, 'Kids view shows the Adults steps');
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

    const phone = await browser.newPage({ viewport: { width: 375, height: 800 } });
    watch(phone, 'phone');
    await phone.goto(root + '/index.html');
    for (const lab of labs) {
      await phone.click(`[data-lab="${lab}"]`);
      const w = await phone.evaluate(() => document.documentElement.scrollWidth);
      assert(w <= 380, `${lab} is ${w}px wide on a 375px phone`);
      const top = await phone.evaluate(() => document.getElementById('labPanel').getBoundingClientRect().top);
      assert(top < 800 * 0.6, `${lab}: lab panel not brought into view on a phone`);
    }
    pass('No sideways scrolling on a phone, and choosing a lab brings it into view');

    const nec = await browser.newPage({ viewport: { width: 375, height: 800 } });
    watch(nec, 'nec');
    await nec.goto(root + '/nec-guide.html');
    for (const b of await nec.locator('button').all()) await b.click();
    assert((await nec.evaluate(() => document.documentElement.scrollWidth)) <= 380);
    assert(await nec.getByText('Which edition?').isVisible());
    await a11y(nec, 'NEC guide');
    pass('NEC guide loads, switches audience, fits a phone, and shows the edition notice');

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
