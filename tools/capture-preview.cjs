// Capture real screenshots of Spark Academy in Chromium for the GitHub Actions preview artifact.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const playwright = require('playwright');

const rootDir = path.resolve(__dirname, '..');
const outputDir = path.join(rootDir, 'artifacts', 'preview');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname); }
  catch { res.writeHead(400).end(); return; }
  const file = path.resolve(rootDir, '.' + pathname);
  if (!file.startsWith(rootDir + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end(); return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

// Screens with a live 3D view: capture the window, not the whole page. A full-page capture makes Chromium redraw the
// whole tall page while the WebGL view keeps rendering in software, which can take longer than the default 30 s on
// the Windows runners.
const shot3d = { fullPage: false, timeout: 90000 };

(async () => {
  fs.mkdirSync(outputDir, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await playwright.chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  });
  try {
    const homeContext = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
    const home = await homeContext.newPage();
    await home.goto(base + '/index.html', { waitUntil: 'networkidle' });
    if (await home.locator('#welcome').isVisible()) await home.click('#pickAdults');
    await home.waitForTimeout(900);
    await home.screenshot({ path: path.join(outputDir, '01-adults-home.png'), fullPage: true });
    const heroButton = home.locator('#hero3d button').first();
    if (await heroButton.count()) {
      await heroButton.click();
      await home.locator('#hero3d canvas.g3d-canvas, #hero3d .g3d-msg').first().waitFor({ state: 'attached', timeout: 30000 });
      await home.waitForTimeout(1800);
      await home.screenshot({ path: path.join(outputDir, '02-three-phase-motor.png'), ...shot3d });
    }
    await homeContext.close();

    const plcContext = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
    await plcContext.addInitScript(() => localStorage.setItem('spark-academy-side', 'adults'));
    const plc = await plcContext.newPage();
    await plc.goto(base + '/plc-academy.html#lab/cabinet-build', { waitUntil: 'networkidle' });
    await plc.waitForSelector('.lab-panel .stage canvas, .lab-panel .g3d-msg', { timeout: 30000 });
    const autoMount = plc.getByRole('button', { name: /mount all the right parts for me/i });
    if (await autoMount.count()) await autoMount.click();
    await plc.waitForTimeout(2200);
    await plc.screenshot({ path: path.join(outputDir, '03-build-control-cabinet.png'), ...shot3d });
    await plc.goto(base + '/plc-academy.html#lab/station', { waitUntil: 'networkidle' });
    await plc.waitForSelector('.lab-panel .stage canvas, .lab-panel .g3d-msg', { timeout: 30000 });
    await plc.waitForTimeout(2500);
    await plc.screenshot({ path: path.join(outputDir, '04-well-station-panel.png'), ...shot3d });
    await plcContext.close();
    const files = fs.readdirSync(outputDir).filter(x => x.endsWith('.png'));
    if (files.length < 3) throw new Error('Expected at least three screenshots; got ' + files.length);
    console.log('Captured preview screenshots:', files.join(', '));
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
