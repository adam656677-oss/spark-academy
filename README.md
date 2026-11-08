# Spark Academy

An interactive, browser-based course on electricity, electronics, single-phase and three-phase power, motors, and PLC logic. It has a Kids view and an Adults view, 28 lessons, 28 virtual labs and games, and a separate NEC 2020 visual guide with eight topics.

**This is a learning aid, not a qualification.** All labs are simulations. Nothing here replaces training, supervision, or the adopted electrical code. The lesson content and the NEC guide have not yet been reviewed by a licensed electrician; a ready-to-sign review packet is in `review/electrician-review.html`.

## Run it

Open `index.html` in a modern browser. There is no build step, server, account, or external dependency. Progress is stored only in the browser (`localStorage`). Learners can download their progress to a file, load it in another browser, and print a certificate or progress report from the About section.

## Kids and Adults

Both views cover the same 28 lessons. The Kids view has its own plain-language steps, examples and question bank for every lesson (six questions each), and a short tip above every lab. The Adults view has nine or more questions per lesson. Quizzes draw three questions from the bank, shuffle the answers, and mix in review questions from lessons already passed.

## Files

| File | Purpose |
|---|---|
| `index.html`, `styles.css`, `electric-background.svg` | Page, styles, and the Kids background |
| `app.js` | Lesson reader, quizzes, saved progress, progress files and certificate |
| `lab-core.js` | The nine original labs and the lab menu order |
| `curriculum.js` | The 15 original lessons |
| `questions.js` | Split-phase lesson, the original question bank, and `applyContent` |
| `content-power.js` | 208Y/120 V and 480Y/277 V lesson and lab |
| `lab-transformer.js` | Transformers lesson and turns-ratio lab |
| `lab-ground.js` | Grounding, bonding, and fault-path lesson and lab |
| `lab-meter.js` | Meters lesson and virtual meter lab |
| `lab-ladder.js`, `lab-motor.js`, `lab-builder.js`, `lab-games.js` | Ladder logic, rotating-field motor, circuit builder, and three games plus Read aloud |
| `lab-advanced.js` | Parallel-circuit lab, and a PLC lab with OR logic and an on-delay timer |
| `lessons-more.js` | Batteries, solar, magnets, fuses and breakers, voltage drop, power factor, and PLC counters: lessons, questions and labs |
| `more-questions.js` | Extra Adults questions for the original lessons |
| `kids-content.js`, `kids-questions.js` | Kids steps, examples, lab tips and question banks |
| `ui-polish.js` | Lab menu groups |
| `nec-guide.html` | NEC 2020 visual guide (8 topics, original wording and drawings) |
| `build-review.cjs`, `review/electrician-review.html` | Generates the electrician review packet from the course content |
| `tests*.cjs` | Node logic tests, one file per area |
| `tests-all.cjs` | Whole-course check: loads every script in page order and checks counts, ids, lesson-to-lab links, Kids coverage, menu groups, question banks, and that the review packet is current |
| `tests-browser.cjs` | Opens the pages in a real browser, clicks through every lab, lesson, quiz and progress tool, and runs an accessibility scan |
| `run-tests.cjs`, `package.json` | Test runner (`npm test`) |
| `.github/workflows/test.yml` | Runs the logic tests on Node 18, 20 and 22, and the browser test in Chromium, Firefox and WebKit, on every push |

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
```

The browser test needs Playwright and axe-core, which are not project dependencies:

```
npm install --no-save playwright axe-core
npx playwright install chromium
npm run test:browser
```

Set `BROWSER=firefox` or `BROWSER=webkit` (the engine behind Safari) to test another browser. GitHub runs all of this on every push and pull request.

## Add a lab or lesson

Create a script that pushes `{id, title, after, render(panel, helpers)}` onto `EXTRA_LABS`, load it in `index.html` before `app.js`, add its id to a group in `ui-polish.js`, and add a Kids tip in `kids-content.js`. To add a lesson, push `{after, lesson}` onto `EXTRA`, put at least eight extra questions in `POOLS[id]`, and add Kids steps, an example and six Kids questions. See `lessons-more.js` for complete examples. Then run `node build-review.cjs` and `npm test`: `tests-all.cjs` fails if the counts in this README, the progress bar, the lab menu, the Kids content or the review packet are out of step.

Code is formatted with Prettier: `npx prettier@3 --write .`

## Known limits

- Models are simplified and say so on screen: ideal components, a fixed iron-core multiplier in the electromagnet lab, qualitative breaker timing, and approximate wire resistance.
- The NEC guide covers eight rules only and is written to the 2020 edition. The 2023 and 2026 editions have since been published; confirm the edition your local authority enforces.
- Every lab, lesson, quiz and progress tool is tested automatically in Chromium, Firefox and WebKit, including at phone width, with an automated WCAG 2.1 AA accessibility scan. Not yet tested on physical phones and tablets or with a real screen reader.

## License

MIT. See `LICENSE`.
