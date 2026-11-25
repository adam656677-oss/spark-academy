# Vendored libraries

## three.js r160.1 with add-ons (`three-bundle.js`) — used by the 3D toolkit

- Built with esbuild from `three@0.160.1` plus these files from `three/examples/jsm`: EffectComposer, RenderPass,
  UnrealBloomPass, OutputPass, SMAAPass, GTAOPass, OutlinePass, RoomEnvironment, CSS2DRenderer, GLTFLoader,
  RoundedBoxGeometry, BufferGeometryUtils (mergeGeometries) and RectAreaLightUniformsLib. All MIT.
- Exposes one global, `THREE`, holding the core classes and the add-ons. Unmodified source.
- Rebuild: `npm i three@0.160.1 esbuild` then bundle an entry file that imports those modules and assigns them
  onto `window.THREE` (see `tools/README.md`).
