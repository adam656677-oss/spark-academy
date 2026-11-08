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
const { chromium } = require('playwright');
const root = 'file://' + path.resolve(__dirname);

(async () => {
  const errors = [];
  const watch = (page, tag) => {
    page.on('pageerror', e => errors.push(`${tag}: ${e.message}`));
    page.on('console', m => {
      if (m.type() === 'error') errors.push(`${tag}: ${m.text()}`);
    });
    page.on('dialog', d => d.dismiss());
  };
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  );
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
    assert.equal(labs.length, 21);
    assert.equal(await page.locator('[data-lesson]').count(), 21);
    pass('Page loads with 21 labs and 21 lessons');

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
      assert.equal(errors.length, before, `${lab}: ${errors.slice(before).join('; ')}`);
    }
    pass('Every lab renders and survives every control');

    for (const aud of ['kids', 'adults']) {
      await page.click('#' + aud);
      for (let i = 0; i < 21; i++) {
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
        await page.click('#closeReader');
      }
    }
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
    pass('NEC guide loads, switches audience, fits a phone, and shows the edition notice');

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log(n + ' browser test groups passed');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
