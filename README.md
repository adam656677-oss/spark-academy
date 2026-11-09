# Spark Academy

An interactive, browser-based course on electricity, electronics, single-phase and three-phase power, motors, and PLC logic. It has a Kids view and an Adults view, 21 lessons, 21 virtual labs and games, and a separate NEC 2020 visual guide.

**This is a learning aid, not a qualification.** All labs are simulations. Nothing here replaces training, supervision, or the adopted electrical code. The lesson content and the NEC guide have not yet been reviewed by a licensed electrician.

## Run it

Open `index.html` in a modern browser. There is no build step, server, account, or external dependency. Progress is stored only in the browser (`localStorage`).

## Files

| File | Purpose |
|---|---|
| `index.html`, `styles.css`, `electric-background.svg` | Page, styles, and the Kids background |
| `app.js` | Lesson reader, quizzes, saved progress, and the built-in labs |
| `curriculum.js` | The 15 original lessons |
| `questions.js` | Split-phase lesson and the question bank (shuffled 3-question quizzes) |
| `content-power.js` | 208Y/120 V and 480Y/277 V lesson and lab |
| `lab-transformer.js` | Transformers lesson and turns-ratio lab |
| `lab-ground.js` | Grounding, bonding, and fault-path lesson and lab |
| `lab-meter.js` | Meters lesson and virtual meter lab |
| `lab-ladder.js`, `lab-motor.js`, `lab-builder.js`, `lab-games.js` | Ladder logic, rotating-field motor, circuit builder, and three games plus Read aloud |
| `lab-advanced.js` | Parallel-circuit lab, and a PLC lab with OR logic and an on-delay timer |
| `ui-polish.js` | Groups the lab menu |
| `nec-guide.html` | NEC 2020 visual guide (5 starter topics, original wording and drawings) |
| `tests*.cjs` | Node logic tests, one file per area |
| `tests-all.cjs` | Whole-course check: loads every script in page order and checks counts, ids, lesson-to-lab links, menu groups and question banks |
| `tests-browser.cjs` | Opens the pages in headless Chromium and clicks through every lab, lesson and quiz |
| `run-tests.cjs`, `package.json` | Test runner (`npm test`) |
| `.github/workflows/test.yml` | Runs the logic tests on Node 18, 20 and 22 and the browser test on every push |

## Test

You need [Node.js](https://nodejs.org/) 18 or newer.

```
npm test
```

That runs every logic test file:

```
node tests.cjs
node tests-all.cjs
node tests-ladder.cjs
node tests-motor.cjs
node tests-builder.cjs
node tests-games.cjs
node tests-transformer.cjs
node tests-ground.cjs
node tests-meter.cjs
node tests-advanced.cjs
```

The browser test needs Playwright, which is not a project dependency:

```
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

GitHub runs both on every push and pull request.

## Add a lab

Create a script that pushes `{id, title, after, render(panel, helpers)}` onto `EXTRA_LABS`, and load it in `index.html` before `app.js`, and add its id to a group in `ui-polish.js`. Then run `npm test`: `tests-all.cjs` fails if the counts in this README, the progress bar, or the lab menu are out of step. To add a lesson, push `{after, lesson}` onto `EXTRA` and put its extra questions in `POOLS[id]`. See `lab-ladder.js` or `lab-meter.js` for a complete example.

## Known limits

- Models are simplified: ideal components; the circuit builder is series-only, with a separate parallel-circuit lab; PLC examples cover AND, OR and a basic on-delay timer, but not counters or analog values.
- The NEC guide covers five rules only and is written to the 2020 edition. The 2023 and 2026 editions have since been published; confirm the edition your local authority enforces.
- Every lab, lesson and quiz is tested automatically in headless Chromium, including at phone width. Not tested in Safari, Firefox, or on physical phones and tablets, and no screen reader testing has been done.

## License

MIT. See `LICENSE`.
