// Wraps a .glb as base64 in assets/models.js so the 3D library also loads from file:// pages.
const fs = require('fs');
const [, , src = 'models.glb', out = 'assets/models.js'] = process.argv;
const b = fs.readFileSync(src);
fs.writeFileSync(
  out,
  "/* Spark Academy hardware library: a glTF binary built by tools/build_models.py (Blender), stored as base64 so it\n   also loads when the site is opened from disk. Regenerate with: npm run build:models */\nwindow.SPARK_MODELS_GLB = '" +
    b.toString('base64') +
    "';\n"
);
console.log('wrote', out, b.length, 'bytes of glb');
