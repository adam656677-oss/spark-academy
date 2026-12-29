// Packs the real manufacturer parts listed in tools/cad-parts.json into assets/models-cad.js.
//
//   npm i --no-save gltfpack
//   node tools/build-cad-parts.cjs <desktop-app>/assets/models
//
// Each part is a GLB converted from the maker's STEP file (the desktop app's tools/build_models.py makes them).
// gltfpack simplifies the mesh and compresses it (meshopt), so the whole set stays small; the result is stored as
// base64 in a script so it also loads when the site is opened straight from disk.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const src = process.argv[2];
if (!src) {
  console.error('usage: node tools/build-cad-parts.cjs <folder with the part GLBs>');
  process.exit(1);
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'cad-parts.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-parts-'));
const out = {};
for (const p of manifest.parts) {
  const input = path.join(src, p.model + '.glb');
  const packed = path.join(tmp, p.model + '.glb');
  // -si: keep this share of the triangles (-sa: even past the mesh's borders, for very dense parts); -cc: meshopt compression; -kn/-km: keep node and material names
  execFileSync(
    'npx',
    [
      'gltfpack',
      '-i',
      input,
      '-o',
      packed,
      '-si',
      String(p.simplify || 0.6),
      ...(p.aggressive ? ['-sa'] : []),
      '-cc',
      '-kn',
      '-km'
    ],
    {
      stdio: 'inherit'
    }
  );
  const glb = fs.readFileSync(packed);
  out[p.asset] = {
    part: p.part_number,
    maker: p.maker,
    rot: p.rot || [0, 0, 0],
    scale: p.scale || manifest.units_per_metre,
    finish: p.finish || null,
    fit: !!p.fit,
    colors: p.colors || null,
    names: p.names || null,
    snap: p.snap || [],
    terms: p.terms || {},
    keep: p.keep || [],
    glb: glb.toString('base64')
  };
  console.log(p.asset.padEnd(14), p.model.padEnd(22), (glb.length / 1024).toFixed(0) + ' KB');
}
fs.rmSync(tmp, { recursive: true, force: true });
const js =
  '/* Spark Academy real parts: manufacturer 3D models (from their STEP files), simplified and meshopt-compressed by\n' +
  '   tools/build-cad-parts.cjs, stored as base64 so they also load from disk. They replace the simple shapes of the\n' +
  '   same asset in assets/models.js. Regenerate with: node tools/build-cad-parts.cjs <folder of part GLBs> */\n' +
  'window.SPARK_CAD_PARTS = ' +
  JSON.stringify(out) +
  ';\n';
fs.writeFileSync(path.join(root, 'assets', 'models-cad.js'), js);
console.log('wrote assets/models-cad.js', (js.length / 1024).toFixed(0) + ' KB');
