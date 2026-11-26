/* PLC Academy parts library: the real components in the two well panels, with datasheet facts and the
   manufacturers' own pages. Photos, logos and CAD files belong to the manufacturers, so they are linked,
   not copied; the 3D models here are our own, built in Blender to the published sizes where we have them.
   Links were checked in November 2026. */
const PARTS_LIBRARY = [
  {
    id: 'ats480',
    name: 'Soft starter, 250 A',
    maker: 'Schneider Electric',
    model: 'Altistart 480 · ATS480C25Y',
    asset: 'soft_starter',
    where: 'Second well panel (the green-faced unit)',
    what: 'Six thyristors ramp the motor voltage up with a current limit, then a bypass contactor takes over. Also protects the motor: phase loss, thermal overload, stall.',
    facts: [
      ['Size (H × W × D)', '380 × 320 × 277 mm'],
      ['Weight', '18.2 kg'],
      ['Rating', '250 A normal duty, 210 A heavy duty, 208–690 V AC'],
      ['Control supply', '110–230 V AC (CL1/CL2)'],
      ['Power terminals', '1/L1 3/L2 5/L3 in, 2/T1 4/T2 6/T3 out, A2 B2 C2 bypass']
    ],
    links: [
      [
        'Product page (se.com)',
        'https://www.se.com/us/en/product/ATS480C25Y/soft-starter-altistart-480-250a-208-to-690v-ac-control-supply-110-to-230v-ac/'
      ],
      ['Data sheet (PDF, distributor copy)', 'https://docs.rs-online.com/4627/A700000009267064.pdf']
    ]
  },
  {
    id: 'lc1f400',
    name: 'Bypass contactor, 400 A',
    maker: 'Schneider Electric (Telemecanique)',
    model: 'TeSys F · LC1F400',
    asset: 'contactor_large',
    where: 'Second well panel ("Bypass contactor" written on it)',
    what: 'Closes at the end of the soft start so the motor runs straight off the line and the thyristors stay cool.',
    facts: [
      ['Size (H × W × D)', '206 × 213 × 219 mm'],
      ['Weight', '8 kg'],
      ['Rating', '400 A AC-3 at ≤ 440 V, 3 NO poles'],
      ['Coil', 'Ordered separately (for example 110 V AC: LC1F400F7)']
    ],
    links: [
      [
        'Product page (se.com)',
        'https://www.se.com/us/en/product/LC1F400/contactor-body-without-coil-tesys-f-3p3no-ac3-440v-400a/'
      ],
      ['Data sheet LC1F400F7 (PDF)', 'https://iportal.se.com/Contents/docs/SQD-LC1F400F7.PDF']
    ]
  },
  {
    id: 'gmc300',
    name: 'Contactors 1S, 2S and RUN',
    maker: 'LS Electric',
    model: 'Metasol / MetaMEC · GMC-300',
    asset: 'contactor_large',
    where: 'First well panel (the three cream contactors marked 2-S, 1-S, RN)',
    what: 'The three contactors of the autotransformer starter: 1S makes the star point, 2S feeds the autotransformer, RUN gives full voltage.',
    facts: [
      ['Frame', '300 A class contactor'],
      ['Overload relay to match', 'GT-400 family (see the catalogue)'],
      ['Size', 'See the LS catalogue dimension tables']
    ],
    links: [
      [
        'Metasol contactors (ls-electric.com)',
        'https://www.ls-electric.com/products/view/Smart_Power_Solution/Low_Voltage/Contactor_&_Overload_Relay/Metasol_MS'
      ],
      [
        'MetaMEC MC leaflet (PDF)',
        'https://www.ls-electric.com/upload/customer/download/1059/MetaMec_MC_E_Leaflet_0901.pdf'
      ]
    ]
  },
  {
    id: 'tmax',
    name: 'Main breaker (molded case)',
    maker: 'ABB',
    model: 'SACE Tmax (T5 frame, 400/600 A)',
    asset: 'mccb_large',
    where: 'First well panel (the large grey breaker with the rotary handle)',
    what: 'Short-circuit and overload protection for the whole panel, and the lockout point.',
    facts: [
      ['Frame', 'T5, 400/600 A'],
      ['Handle', 'Rotary handle operator; lockable in OFF']
    ],
    links: [
      [
        'SACE Tmax T (electrification.us.abb.com)',
        'https://electrification.us.abb.com/products/circuit-breakers/sace-tmax-t'
      ],
      [
        'Tmax T5 data (PDF)',
        'https://library.e.abb.com/public/3f58e745cd3447cf824c05d10b9ddd59/1SXP210007D0201.pdf'
      ]
    ]
  },
  {
    id: 'qo',
    name: 'Panelboard (load centre), 12 circuits',
    maker: 'Square D by Schneider Electric',
    model: 'QO load centre with QO breakers',
    asset: 'loadcenter',
    where: 'Second well panel (top left)',
    what: 'The 120/240 V circuits for control power, lights, heaters and receptacles, fed from the transformer.',
    facts: [
      ['Breakers', 'QO ¾-inch plug-on breakers with a Visi-Trip window'],
      ['Example', 'QO312L125G: 3 phase, 12 spaces, 125 A main lugs']
    ],
    links: [['QO load centres (se.com)', 'https://www.se.com/us/en/product-range/7249-qo-load-centers/']]
  },
  {
    id: 'gv2',
    name: 'Manual motor protector',
    maker: 'Schneider Electric',
    model: 'TeSys Deca · GV2ME32 (24–32 A)',
    asset: 'mmp',
    where: 'First well panel (between the two small breakers)',
    what: 'A motor breaker with built-in thermal overload and START/STOP push buttons, here for a chemical feed pump.',
    facts: [
      ['Setting range', '24–32 A thermal'],
      ['Operation', 'Push buttons; trips on overload or short circuit']
    ],
    links: [
      [
        'Product page (se.com)',
        'https://www.se.com/us/en/product/GV2ME32/tesys-deca-manual-starter-and-protector-thermal-magnetic-circuit-protector-push-buttons-24-to-32-a-screw-clamp/'
      ]
    ]
  },
  {
    id: 'rte',
    name: 'Analog timer',
    maker: 'IDEC',
    model: 'RTE multi-function timer',
    asset: 'timer_rte',
    where: 'First well panel (BACK SPIN TR-1 and CHLORINATOR TR-3)',
    what: 'Plug-in timers for the backspin lockout and the chlorinator delay.',
    facts: [
      ['Functions', '10 timing functions, 20 time ranges'],
      ['Contacts', '10 A'],
      ['Range', 'Up to 600 hours']
    ],
    links: [
      [
        'RTE multi-function (idec.com)',
        'https://www.idec.com/en-us/industrial-components/relays-timers/timers/rte-multi-function/rte-p1ad24'
      ]
    ]
  },
  {
    id: 't100',
    name: 'Mechanical time switch',
    maker: 'Intermatic',
    model: 'T100 series (T101–T106)',
    asset: 'mech_clock',
    where: 'Second well panel (bottom left)',
    what: 'A motor-driven 24-hour dial with ON/OFF trippers. It stops during a power cut, so it must be reset afterwards.',
    facts: [
      ['Contacts', 'Up to 40 A per pole'],
      ['Program', 'Up to 12 ON/OFF operations a day (trippers on the dial)']
    ],
    links: [
      [
        'Mechanical time switches (intermatic.com)',
        'https://www.intermatic.com/Catalog/us/Products/Timer-Controls/Mechanical-Time-Switches?page=1'
      ]
    ]
  },
  {
    id: 'size00',
    name: 'NEMA size 00 starter',
    maker: 'Square D by Schneider Electric',
    model: 'Class 8536 type SA (8536SAG12)',
    asset: 'starter00',
    where: 'First well panel (fluoride and chlorine pumps)',
    what: 'A small contactor with a 120 V coil and a thermal overload below it (red reset tab).',
    facts: [
      ['Rating', 'NEMA size 00: 2 hp at 460 V, 1.5 hp at 230 V'],
      ['Coil', '120 V 60 Hz (as on the label in the photo)']
    ],
    links: []
  },
  {
    id: 'autotx',
    name: 'Starting autotransformer',
    maker: 'Panel builder supplied',
    model: 'Three-coil open-core, taps 50/65/80 %',
    asset: 'autotransformer',
    where: 'First well panel (bottom)',
    what: 'Gives the motor 50, 65 or 80 % voltage while starting. Short-time rated, with a thermal switch.',
    facts: [
      ['Line current on a tap', 'tap² × full-voltage starting current'],
      ['Duty', 'Limited starts per hour: see its nameplate']
    ],
    links: [
      [
        'Korndörfer autotransformer starter (Wikipedia)',
        'https://en.wikipedia.org/wiki/Kornd%C3%B6rfer_autotransformer_starter'
      ]
    ]
  }
];
if (typeof module !== 'undefined') module.exports = { PARTS_LIBRARY };
