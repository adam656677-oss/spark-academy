/* PLC Academy 3D scenes, part A: the rack (hardware), built by plc-rack3d.js.
   Every scene is `Scenes.name(host, opts)` -> Promise of a controller (or null when 3D is unavailable).
   The controllers expose plain methods so the lab panels (plc-labs.js) can drive them. */
const Scenes = (() => {
  const T = () => window.THREE;
  const HEX = {
    steel: 0xb4aba0,
    dark: 0x292420,
    plastic: 0x393632,
    panel: 0x191614,
    green: 0x3ecf8e,
    blue: 0xffa64c,
    amber: 0xffc94d,
    orange: 0xff8a4c,
    purple: 0xffe88c,
    cyan: 0x4fe380,
    red: 0xff5c6c,
    copper: 0xc8793a
  };

  /* ================================================================== */
  /*  RACK: the hardware, exploded view, clickable parts                */
  /* ================================================================== */
  const RACK_MODULES = [
    { id: 'psu', name: 'Power supply', short: 'PSU', color: HEX.green },
    { id: 'cpu', name: 'CPU', short: 'CPU', color: HEX.blue },
    { id: 'di', name: 'Digital inputs', short: 'DI', color: HEX.amber },
    { id: 'do', name: 'Digital outputs', short: 'DO', color: HEX.orange },
    { id: 'ai', name: 'Analog inputs', short: 'AI', color: HEX.purple },
    { id: 'com', name: 'Communications', short: 'COM', color: HEX.cyan }
  ];

  /** The 3D PLC rack now lives in plc-rack3d.js (printed detail, real materials, a teachable scan cycle,
      see-inside and pull-apart). This keeps the old entry point so every caller works unchanged. */
  async function rack(host, o = {}) {
    if (typeof PLCRack3D === 'undefined')
      throw new Error('plc-rack3d.js must load before the rack is shown.');
    return PLCRack3D.build(host, o);
  }

  return { rack, RACK_MODULES, HEX };
})();
if (typeof window !== 'undefined') window.Scenes = Scenes;
