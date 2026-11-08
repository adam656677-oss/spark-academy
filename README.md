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
| `tests*.cjs` | Node tests |

## Test

```
node tests.cjs
node tests-ladder.cjs
node tests-motor.cjs
node tests-builder.cjs
node tests-games.cjs
node tests-transformer.cjs
node tests-ground.cjs
node tests-meter.cjs
node tests-advanced.cjs
```

## Add a lab

Create a script that pushes `{id, title, after, render(panel, helpers)}` onto `EXTRA_LABS`, and load it in `index.html` before `app.js`. To add a lesson, push `{after, lesson}` onto `EXTRA` and put its extra questions in `POOLS[id]`. See `lab-ladder.js` or `lab-meter.js` for a complete example.

## Known limits

- Models are simplified: ideal components; the circuit builder is series-only, with a separate parallel-circuit lab; PLC examples cover AND, OR and a basic on-delay timer, but not counters or analog values.
- The NEC guide covers five rules only and cites the 2020 edition; confirm the edition your local authority enforces.
- Tested in Chromium and Node. Not tested in Safari, Firefox, or on physical phones and tablets, and no screen reader testing has been done. The new parallel and OR/timer labs have Node logic tests only and have not been opened in a browser.
