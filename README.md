# Spark Academy

An interactive website for Windows computers that teaches electricity, electronics, single-phase and three-phase power, motors, and PLC logic. It has a Kids side and an Adults side, 28 lessons, 31 virtual labs and games, a word bank, a guided tour, a separate NEC 2020 visual guide with eight topics, and **PLC Academy**: a separate section with 32 modules in five stages (PLC programming through a full industrial electricity stage), twelve 3D labs (including a three-phase water well, control cabinets you build and troubleshoot, and two real well panels: one with an autotransformer starter, one with a soft starter and bypass), a ladder logic workbench, Easy and Advanced lesson modes, course search, a progress dashboard and a parts library of the real components.

**This is a learning aid, not a qualification.** All labs are simulations. Nothing here replaces training, supervision, or the adopted electrical code. The lesson content and the NEC guide have not yet been reviewed by a licensed electrician; a ready-to-sign review packet is in `review/electrician-review.html`.

## Run it

Open `index.html` in Microsoft Edge, Chrome or Firefox on Windows, or host the folder on any web server. There is no build step, server, account, or external dependency. Progress is stored only in the browser (`localStorage`). Learners can download their progress to a file, load it in another browser, and print a certificate or progress report from the About section.

## Kids and Adults

The first page asks who is learning, with one big button for Kids and one for Adults. The chosen side is remembered in that browser, and there is no switch inside the site, so kids stay on the Kids side; a small "Change side" link at the bottom of the page goes back to the start screen. The NEC guide follows the chosen side.

The two sides look different on purpose, in one "Live Panel" design (`theme-live.css`) with no blue anywhere in the interface: Adults is a dark powder-coated control panel (screwed-down steel plates, illuminated push buttons, hazard-stripe trims, HMI screens with glass and scanlines); Kids is a bright workshop (cream enamel plates, chunky black outlines, safety-orange and hazard-yellow buttons). Type is Chakra Petch, Barlow, Barlow Condensed and JetBrains Mono, bundled in `vendor/fonts` (SIL Open Font License) so the site still works offline. Real-world blues are kept only where they are physical: water and sky in the well and tank scenes, and the blue face of the real IDEC timers.

## Built for focus (ADHD-friendly)

Every page carries a small progress panel (`spark-fx.js`) designed for learners who need fast feedback and visible progress, which many people with ADHD say helps them stay with a task:

- **XP and levels** with trade titles (Apprentice → Chief Engineer) for answering, reading, opening labs, passing lessons, commissioning cabinets and solving call-outs; a **combo** for answers in a row and a **daily streak**.
- **Instant feedback:** quizzes show one question at a time and light up green or red as soon as you answer, with spark bursts, a short sound and a phone buzz on correct answers, and a shake on wrong ones.
- **Beat the clock:** every well-panel call-out has a stopwatch and keeps your personal best time.
- **Focus mode:** hides the side menus and turns a lesson into one part at a time with a big Next button.
- **Sprint timer:** a 10, 15 or 25 minute focus sprint, then a 3 minute movement break.
- **Sound effects are synthesized** (button clicks, contactor clunks, chimes) and can be muted; everything respects "reduce motion"; progress stays in the browser (`spark-fx-v1`).

These features follow published guidance on game-based learning for ADHD (immediate feedback, rewards, short chunks, visible progress). They have not been tested with ADHD learners in a study; tell us what helps and what distracts.

Both sides cover the same 28 lessons. The Kids side has its own plain-language steps, examples and question bank for every lesson (six questions each), and a short tip above every lab. The Adults side has nine or more questions per lesson. Quizzes draw three questions from the bank, shuffle the answers, and mix in review questions from lessons already passed.

## How a lesson explains things

Every lesson follows the same order, so learners always know what comes next:

1. **The big idea**: one sentence, worded separately for Kids and Adults, beside a small picture.
2. **What is going on**: the full explanation, then an everyday comparison ("Think of it like this").
3. **Step by step**: four steps revealed one at a time; earlier steps stay on screen.
4. **An example**, then a **common mix-up** with its correction, then **key words** in plain language.
5. **Try it yourself**: a link to the matching lab, which opens with a three-step guide.
6. **A three-question quiz** with the reason shown after every answer.

All key words are collected in the Word bank section. "Take the tour" on the home screen walks through each part of the site.

## Games

The arcade has six games, each worth up to three stars: conductor or insulator, symbol match (a memory game), safe or unsafe, Ohm's law dash, breaker budget, and rung reader. None are timed. Stars and the list of labs tried are saved per side in the browser.

## PLC Academy (3D labs and a full PLC course)

Open `plc-academy.html` (linked from the home page and its menu). It follows the Kids or Adults side chosen on the start screen and keeps its own progress (`spark-plc-v1` in `localStorage`).

**32 modules in five stages:** what a PLC is, hardware, the scan cycle, I/O wiring (sinking and sourcing), ladder logic, memory (seal-in, latch, interlock, one-shot), timers, counters, data and math, analog signals and PID, the five IEC 61131-3 languages, sequences, motor control, three-phase water well pumps, networks and HMI/SCADA, machine safety, control cabinets (build and troubleshoot), real well panels (autotransformer starter and soft starter), troubleshooting and commissioning, and capstone projects. Each module has a big idea, explanations, one or more labs, a five-question quiz (4 of 5 passes), key words, and curated free tutorials.

**Stage 5 · Industrial electricity** (`industrial-content.js`, labs in `plc-labs-industrial-a.js` and `-b.js`): twelve modules that follow an industrial electrician's training, each with its own interactive lab and a timed challenge:

| Module                                                                     | Lab                                                                                                                                      |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Reading industrial drawings (one-lines, ladder schematics, device numbers) | One-line symbol hunt against the clock                                                                                                   |
| Motor circuits to NEC Article 430                                          | Branch-circuit calculator (Table 430.250 FLC, 125 % conductors, Table 430.52 protection, overloads) and a sizing challenge               |
| Conductors, ampacity and conduit fill                                      | Live derating (310.15) and a conduit cross-section that fills up (Chapter 9)                                                             |
| Transformers                                                               | kVA, full-load and fault current through %Z, rotating delta-wye phasors with the 30° shift                                               |
| System grounding                                                           | Solid, ungrounded and high-resistance grounded systems with a ground fault: phasors, detector lamps, a pulser to find the faulted feeder |
| Fault current and coordination                                             | Drag breaker settings on log-log time-current curves until they coordinate                                                               |
| Arc flash and NFPA 70E                                                     | Table-method PPE category and boundaries, and "dress the worker" against the clock                                                       |
| VFDs                                                                       | A running drive (rectifier, DC bus, PWM, V/Hz) and five drive call-outs to fix                                                           |
| MCCs and switchgear                                                        | A 3D MCC lineup: find the buckets, put the bucket lockout steps in order                                                                 |
| Generators and transfer switches                                           | Pull the utility and watch the transfer sequence and timers; order the steps                                                             |
| Power quality                                                              | Build harmonics into a wave, watch THD and the neutral current; size PF capacitors                                                       |
| Hazardous locations                                                        | Classify areas and decode markings, rapid fire                                                                                           |

NEC and NFPA 70E values are selected rows from the 2023 NEC and NFPA 70E-2024 as commonly published. They are for learning: always use the edition your authority enforces and the equipment's own labels and instructions.

**Easy and Advanced modes.** A switch in the header changes every lesson between plain-language (Easy) and full technical detail (Advanced: standards, calculations, wire-colour tables). It starts from the side (Kids → Easy, Adults → Advanced) and is remembered in `spark-plc-mode`.

**Finding your way.** A course sidebar lists all 32 modules by stage with a tick for each one passed (a drawer on phones). `Ctrl+K` or `/` opens a search palette over every module, lesson section, lab and key word. Each module has an "On this page" bar that follows your reading. The home page has a dashboard: progress ring, "continue where you left off", labs opened, cabinets commissioned, faults fixed, station call-outs solved, and eleven badges.

**Twelve 3D labs** (three.js with physically based materials, image-based lighting, ambient occlusion, bloom and SMAA; drag to orbit, keyboard and touch work too): an exploded PLC rack, the scan cycle in slow motion, a conveyor and carton packer, an analog water tank (ON/OFF and PID, 4-20 mA), a star-delta starter with a rotating magnetic field, a traffic-light sequencer, an industrial network, and:

- **Three-phase water well:** a cutaway from the utility pole to the house tap: casing, screen, water table and cone of depression, submersible pump and motor, drop cable, pitless adapter, pressure tank and switch, and the pump panel. An HMI faceplate shows tank pressure, flow, water level, starts per hour and the three phase currents with the unbalance calculation. Inject a low-yield well, a waterlogged tank, a leaking check valve, reversed rotation, a lost phase or a mis-set overload, and watch the protection respond.
- **Build a cabinet:** a three-phase well pump panel. Choose the right parts from a bin that includes wrong ones (wrong coil voltage, wrong overload class or range), mount them on the backplate, wire them from the schematic through the wire duct, then commission it. A circuit simulator runs your actual wiring, so a wrong wire behaves wrongly.
- **Fix a cabinet:** eight ready-built panels with a hidden fault (blown control fuse, overload set too low, two motor leads swapped, a lost phase, a burnt coil, an open neutral, a ground fault, a wrong wire). Use a simulated multimeter (AC/DC volts, ohms, megohms and a clamp meter), diagnose, repair and prove it by running the pump.
- **Well station panel (autotransformer starter):** modelled on a photo of a real municipal well panel: main and door-operated motor breakers, the 1S, 2S and RUN contactors with the copper star-point bar, the starting autotransformer, the control transformer, backspin, transition and chlorinator timers, a phase monitor, a 7-day clock and the chemical feed pump starters. Tour every part, watch the closed-transition start sequence with a live chart of motor and line current (the line draws tap² of the starting current), see the pump spin backwards after a stop, and troubleshoot eleven call-outs: a blown control fuse, a lost phase, failed timers, open coils, a loose lug, a lost clock program, a bypassed chemical interlock, a stalled feed pump and a grounded motor.
- **Well panel with a soft starter (second site):** modelled on a photo of another real well panel: a 400 A main breaker with a door handle, a power distribution block, XFMR and M2 breakers, a 12-circuit panelboard, control relays and timers (TR1 backspin, WSS), a time clock, electronic boards on the door, a MAIN (isolation) contactor, a BYPASS contactor and a solid-state soft starter. Watch the current-limited ramp, the bypass closing at full speed and the soft stop, and troubleshoot eleven call-outs: a tripped control breaker, a lost phase, an open MAIN or BYPASS coil, a shorted thyristor, a current limit set too low, a wrong motor FLA setting, a clock off schedule, a stuck backspin timer, a loose lug and a grounded motor.

The 3D parts (enclosures, breakers, contactors, overloads, terminal blocks, transformer, power supply, PLC, relays, drive, submersible motor and pump, tank, pressure switch, well cap) are modelled in Blender by `tools/build_models.py` and embedded in `assets/models.js`. To rebuild them you need Blender's Python module (`pip install bpy`): `npm run build:models`. Where a maker's 3D model exists, the cabinet labs draw the real part instead: the contactor and overload (AutomationDirect GH15BN-3-10A and RTD32-900), the Class CC fuse holder and the 3-pole fused protection module (Eaton Bussmann CHCC1DI and OPM-NG-SC3), the control transformer (CT-015-048-12-1), the phase monitor (PMRRL-1C-480A-TL) and the DIN terminal blocks (DN-T10-A and DN-G10). The two well panels also get the Stellar SR55 soft starter, ProSense T30R timers and plug-in relays, and the larger contactors drawn from the GH15ET model; where a panel shows a bigger part than any model here (a 300 A contactor, a 250 A soft starter), the nearest real model is scaled up to fill its place, and the autotransformer keeps its simple core and coils. They come from the makers' STEP files (converted for the Spark Academy desktop app), are listed in `tools/cad-parts.json`, and are simplified and compressed by `node tools/build-cad-parts.cjs <folder of part GLBs>` (needs `npm i --no-save gltfpack`) into `assets/models-cad.js`, about 870 KB. `gfx3d.js` fits each one onto the simple part's place and moves the wiring points onto its terminals; the simple shapes stay as invisible click targets, and if the real parts cannot load every view keeps the simple shapes. `tests-cad-parts.cjs` checks that the two libraries match. Choose Ultra, High, Medium, Low or Lowest graphics with the Quality button on any 3D view; Auto picks one from the measured frame time.

**Six 2D labs:** the ladder workbench (14 examples plus a water well preset, or your own program, live power flow, timing diagram, Structured Text output), wiring and output modules, integer overflow and scaling, one logic in four languages, a one- versus two-channel E-stop, and a troubleshooting game.

The home page also has a 3D three-phase motor section. three.js is loaded only when a 3D view is about to be shown, so the rest of the site stays light. If WebGL is not available, each 3D lab explains that and the ladder workbench still works. Animation respects "reduce motion", and every 3D view has a Pause button.

### PLC Academy files

| File                                                                                                     | Purpose                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plc-academy.html`, `plc-academy.css`, `plc-academy.js`                                                  | The page, its styles, the router, lesson reader, quizzes, progress, sidebar, search palette, Easy/Advanced switch and dashboard                                                                                   |
| `plc-content.js`                                                                                         | The first 20 modules, quizzes, key words and the curated tutorial list                                                                                                                                            |
| `plc-engine.js`                                                                                          | The PLC engine: parses ladder text, runs scans, timers, counters, one-shots, 16-bit math, reports power flow, writes Structured Text                                                                              |
| `plc-calc.js`                                                                                            | Plain functions for wiring rules, output fit, scaling, the E-stop model and the troubleshooting scenarios                                                                                                         |
| `ladder-view.js`                                                                                         | Draws ladder logic as animated SVG and the timing diagram                                                                                                                                                         |
| `gfx3d.js`, `gfx3d.css`                                                                                  | Shared 3D toolkit: stage, post-processing and quality tiers, lighting, orbit camera, picking, HTML labels, Blender models, particle "current flow", clean dispose                                                 |
| `plc-scenes-a.js` to `plc-scenes-e.js`                                                                   | The seven original 3D scenes                                                                                                                                                                                      |
| `plc-scenes-well.js`, `plc-labs-well.js`                                                                 | The three-phase water well scene, its water and pressure model, and the HMI lab                                                                                                                                   |
| `panel-sim.js`                                                                                           | The cabinet circuit simulator: nets, three-phase voltages, coils, fuses and breakers, overload heating, phase monitor, dry-run relay, meter readings                                                              |
| `panel-designs.js`                                                                                       | The pump panel layout, reference wiring, the parts bin and the eight faults                                                                                                                                       |
| `panel-view.js`                                                                                          | The 3D cabinet: mounting, wiring through the duct, meter probes, live current flow                                                                                                                                |
| `plc-labs-workshop.js`                                                                                   | The Build a cabinet and Fix a cabinet labs, the schematic and the multimeter                                                                                                                                      |
| `station-sim.js`, `plc-scenes-station.js`, `plc-labs-station.js`                                         | The well station panel: its simulator (start sequence, timers, interlocks, meter test points, eleven faults), the 3D scene, and the lab                                                                           |
| `softstart-sim.js`, `plc-scenes-softstart.js`                                                            | The soft-starter well panel: its simulator (MAIN and BYPASS contactors, current-limited ramp, soft stop, starter protections, eleven faults) and its 3D scene; its lab is the second one in `plc-labs-station.js` |
| `parts-library.js`                                                                                       | The real components: datasheet facts, official manufacturer links, and which 3D model shows them                                                                                                                  |
| `industrial-content.js`, `plc-labs-industrial-a.js`, `plc-labs-industrial-b.js`                          | Stage 5 · Industrial electricity: the twelve modules, the shared game widgets (timed drill, put-in-order, symbol hunt) and the twelve labs                                                                        |
| `tools/build_models.py`, `tools/models-to-js.cjs`                                                        | Blender script that models the 3D parts, and the step that embeds the GLB in `assets/models.js`                                                                                                                   |
| `tools/build-cad-parts.cjs`, `tools/cad-parts.json`, `assets/models-cad.js`, `vendor/meshopt_decoder.js` | Real manufacturer parts: the list, the packing step, the packed models, and the decoder that unpacks them                                                                                                         |
| `plc-labs.js`, `plc-labs-scenes.js`, `plc-labs-more.js`                                                  | The first 13 labs and their controls                                                                                                                                                                              |
| `hero3d.js`                                                                                              | The 3D motor on the home page                                                                                                                                                                                     |
| `vendor/`                                                                                                | three.js r160.1 with its post-processing, loader and label add-ons, bundled into one file (MIT); see `vendor/README.md`                                                                                           |

### Ladder text format

One rung per line; `//` starts a comment; `[a | b]` is a parallel branch; everything else is in series.

```
// Start/stop with a seal-in
[XIC(START) | XIC(MOTOR)] XIC(STOP) XIC(OVL) OTE(MOTOR)
XIC(MOTOR) TON(T1,3s)
```

Instructions: `XIC XIO ONS OTE OTL OTU TON TOF RTO CTU RES MOV ADD SUB MUL DIV EQU NEQ GRT GEQ LES LEQ`.

## Files

| File                                                  | Purpose                                                                                                                                                                             |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`, `styles.css`, `electric-background.svg` | Page, the design system for both themes, and the Kids background pattern                                                                                                            |
| `app.js`                                              | Home screen, lesson list and reader, quizzes, lab menu and guides, arcade, word bank, tour, saved progress, progress files and certificate                                          |
| `theme-live.css`, `vendor/fonts/`                     | The "Live Panel" skin for every page (both sides, no blue) and the bundled OFL fonts                                                                                                |
| `spark-fx.js`                                         | XP, levels, combos, streaks, spark bursts, synthesized sounds, haptics, focus mode and the sprint timer                                                                             |
| `tools/recolor-no-blue.py`                            | The one-off script that replaced the blue, teal and purple interface colours                                                                                                        |
| `lesson-extras.js`                                    | For every lesson: big idea, everyday comparison, common mix-up, key words and picture caption. Also the unit descriptions and the three-step guide for every lab                    |
| `diagrams.js`                                         | The picture for every lesson, drawn as SVG from shared building blocks                                                                                                              |
| `lab-core.js`                                         | The nine original labs and the lab menu order                                                                                                                                       |
| `curriculum.js`                                       | The 15 original lessons                                                                                                                                                             |
| `questions.js`                                        | Split-phase lesson, the original question bank, and `applyContent`                                                                                                                  |
| `content-power.js`                                    | 208Y/120 V and 480Y/277 V lesson and lab                                                                                                                                            |
| `lab-transformer.js`                                  | Transformers lesson and turns-ratio lab                                                                                                                                             |
| `lab-ground.js`                                       | Grounding, bonding, and fault-path lesson and lab                                                                                                                                   |
| `lab-meter.js`                                        | Meters lesson and virtual meter lab                                                                                                                                                 |
| `lab-ladder.js`, `lab-motor.js`, `lab-builder.js`     | Ladder logic, rotating-field motor, and circuit builder                                                                                                                             |
| `lab-games.js`                                        | The six arcade games; all the rules are plain functions in `Games`                                                                                                                  |
| `lab-advanced.js`                                     | Parallel-circuit lab, and a PLC lab with OR logic and an on-delay timer                                                                                                             |
| `lessons-more.js`                                     | Batteries, solar, magnets, fuses and breakers, voltage drop, power factor, and PLC counters: lessons, questions and labs                                                            |
| `more-questions.js`                                   | Extra Adults questions for the original lessons                                                                                                                                     |
| `kids-content.js`, `kids-questions.js`                | Kids steps, examples, lab tips and question banks                                                                                                                                   |
| `ui-polish.js`                                        | Lab menu groups and their order                                                                                                                                                     |
| `nec-guide.html`                                      | NEC 2020 visual guide (8 topics, original wording and drawings)                                                                                                                     |
| `build-review.cjs`, `review/electrician-review.html`  | Generates the electrician review packet from the course content                                                                                                                     |
| `tests*.cjs`                                          | Node logic tests, one file per area                                                                                                                                                 |
| `tests-all.cjs`                                       | Whole-course check: loads every script in page order and checks counts, ids, lesson-to-lab links, Kids coverage, menu groups, question banks, and that the review packet is current |
| `tests-browser.cjs`                                   | Opens the pages in a real browser, clicks through every lab, lesson, quiz and progress tool, and runs an accessibility scan                                                         |
| `run-tests.cjs`, `package.json`                       | Test runner (`npm test`)                                                                                                                                                            |
| `.github/workflows/test.yml`                          | On every push, runs on Windows: the logic tests on Node 18, 20 and 22, and the browser test in Microsoft Edge, Chrome and Firefox                                                   |

## Test

You need [Node.js](https://nodejs.org/) 18 or newer.

```
npm test
```

That runs every logic test file:

```
node tests.cjs
node tests-all.cjs
node tests-more.cjs
node tests-progress.cjs
node tests-ladder.cjs
node tests-motor.cjs
node tests-builder.cjs
node tests-games.cjs
node tests-transformer.cjs
node tests-ground.cjs
node tests-meter.cjs
node tests-advanced.cjs
node tests-plc-engine.cjs
node tests-plc-calc.cjs
node tests-plc-content.cjs
node tests-panel-sim.cjs
node tests-station-sim.cjs
node tests-softstart-sim.cjs
node tests-cad-parts.cjs
```

The browser test needs Playwright and axe-core, which are not project dependencies:

```
npm install --no-save playwright axe-core
npx playwright install chromium
npm run test:browser
```

`npm run test:browser` also runs `tests-plc-browser.cjs`, which opens every PLC Academy module and lab on both sides, plays the quizzes, tries the search palette, the Easy/Advanced switch and the course drawer, checks a narrow window, and runs the accessibility scan. `tests-panel-sim.cjs` checks the cabinet simulator: the reference panel runs, and every fault shows its symptom and is cured by its repair. `tests-station-sim.cjs` checks the well station simulator: the 1S → 2S → RUN closed-transition sequence, the tap current, backspin, the chemical interlock, the meter, and all eleven faults. `tests-softstart-sim.cjs` does the same for the soft-starter panel: MAIN then BYPASS, the current limit, the soft stop and backspin, and its eleven faults. For the 3D views in a headless browser, Chromium needs software rendering (the test passes the flags itself).

Set `BROWSER=msedge` or `BROWSER=chrome` to use the installed Edge or Chrome, or `BROWSER=firefox` after `npx playwright install firefox`. GitHub runs all of this on Windows on every push and pull request.

## Add a lab or lesson

Create a script that pushes `{id, title, after, render(panel, helpers)}` onto `EXTRA_LABS`, load it in `index.html` before `app.js`, add its id to a group in `ui-polish.js`, add a Kids tip in `kids-content.js`, and add a three-step guide to `LAB_GUIDES` in `lesson-extras.js`. To add a lesson, push `{after, lesson}` onto `EXTRA`, put at least eight extra questions in `POOLS[id]`, add Kids steps, an example and six Kids questions, add an entry to `LESSON_EXTRAS` in `lesson-extras.js`, and draw its picture in `diagrams.js`. See `lessons-more.js` for complete examples. Then run `node build-review.cjs` and `npm test`: `tests-all.cjs` fails if the counts in this README, the progress bar, the lab menu, the Kids content or the review packet are out of step.

Code is formatted with Prettier: `npx prettier@3 --write .`

## Known limits

- The PLC engine is a teaching model: ideal I/O, a fixed simulated scan time, 16-bit integers, and a small instruction set (no CTD/CTUD, no indirect addressing, no real-time tasks). Real PLC brands differ in details such as instruction names, timer bits and scan behavior.
- PLC Academy's lessons, quizzes and external tutorial links (including the industrial electricity stage and its code tables) have not been reviewed by a working controls engineer or licensed electrician. The links were checked in November 2026 and may change; some listed products are commercial.
- The 3D labs were tested in Chromium with software rendering. Performance on low-end graphics hardware has not been measured; every 3D view can be paused.
- Models are simplified and say so on screen: ideal components, a fixed iron-core multiplier in the electromagnet lab, qualitative breaker timing, and approximate wire resistance.
- The NEC guide covers eight rules only and is written to the 2020 edition. The 2023 and 2026 editions have since been published; confirm the edition your local authority enforces.
- The explanation extras, lesson pictures and game cards added in v4 are included in the review packet and are also unreviewed.
- Manufacturer photos, logos and CAD files are not included: they belong to the manufacturers. The parts library links to their official pages and data sheets instead, and the 3D models are our own, built to the published dimensions where we found them (soft starter and bypass contactor so far).
- Built for Windows computers. Every lab, lesson, quiz and progress tool is tested automatically on Windows in Edge, Chrome and Firefox, including in a narrow window, with an automated WCAG 2.1 AA accessibility scan. Not yet tested with a real screen reader such as Windows Narrator or NVDA.

## License

MIT. See `LICENSE`.
