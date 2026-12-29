// The real manufacturer parts (assets/models-cad.js) must match the simple library they stand in for.
const assert = require('node:assert');
const fs = require('node:fs');

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
};

// node names inside a base64 glTF binary (JSON chunk only)
const glbNodes = b64 => {
  const buf = Buffer.from(b64, 'base64');
  assert.equal(buf.toString('ascii', 0, 4), 'glTF', 'a glTF binary');
  const len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + len));
  return new Set((json.nodes || []).map(n => n.name));
};
const read = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const lib = glbNodes(read('assets/models.js').match(/SPARK_MODELS_GLB = '([^']+)'/)[1]);
const win = {};
new Function('window', read('assets/models-cad.js'))(win);
const cad = win.SPARK_CAD_PARTS;
const manifest = JSON.parse(read('tools/cad-parts.json'));

t('every listed part was built, and nothing else', () => {
  assert.deepEqual(Object.keys(cad).sort(), manifest.parts.map(p => p.asset).sort());
});

t('each real part replaces an asset that exists in the simple library', () => {
  for (const a of Object.keys(cad)) assert(lib.has('asset_' + a), 'no simple asset ' + a);
});

t("each moved wiring point is one of that asset's wiring points", () => {
  for (const [a, p] of Object.entries(cad))
    for (const term of Object.keys(p.terms))
      assert(lib.has('T__' + a + '__' + term), a + ' has no terminal ' + term);
});

t('parts kept visible exist in the simple model', () => {
  for (const [a, p] of Object.entries(cad))
    for (const k of p.keep) assert(lib.has(k), a + ' has no part ' + k);
});

t('each part is a meshopt-compressed glTF small enough for the web', () => {
  for (const [a, p] of Object.entries(cad)) {
    const buf = Buffer.from(p.glb, 'base64');
    const json = buf.toString('utf8', 20, 20 + buf.readUInt32LE(12));
    assert(/EXT_meshopt_compression/.test(json), a + ' is not compressed');
    assert(buf.length < 200 * 1024, a + ' is ' + buf.length + ' bytes');
    assert(p.rot.length === 3 && p.scale > 0);
  }
});

t('the decoder the loader needs is bundled with its licence', () => {
  assert(fs.existsSync(__dirname + '/vendor/meshopt_decoder.js'));
  assert(fs.existsSync(__dirname + '/vendor/LICENSE-meshoptimizer.txt'));
  assert(/MESHOPT_SRC = 'vendor\/meshopt_decoder.js'/.test(read('gfx3d.js')));
});

console.log(passed + ' real-part checks passed');
