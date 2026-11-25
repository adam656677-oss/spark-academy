# Vendored libraries

## three.js r160.1 (`three.min.js`)

- Source: the classic `build/three.min.js` from the `three@0.160.1` npm package (https://threejs.org/).
- License: MIT (`LICENSE-three.txt`).
- One change: the single `console.warn(...)` deprecation notice that the classic build prints when it loads
  was removed. Nothing else was modified.
- Why a classic (non-module) build: Spark Academy has no build step and must work when `index.html` is opened
  straight from disk (`file://`), where browsers block ES-module imports.
- It is loaded on demand by `gfx3d.js`, only on pages that show a 3D view, so the rest of the site stays light.
