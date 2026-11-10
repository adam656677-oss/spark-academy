# Spark Academy

An interactive website for Windows computers that teaches electricity, electronics, single-phase and three-phase power, motors, and PLC logic. It has a Kids side and an Adults side, 28 lessons, 31 virtual labs and games, a word bank, a guided tour, and a separate NEC 2020 visual guide with eight topics.

**This is a learning aid, not a qualification.** All labs are simulations. Nothing here replaces training, supervision, or the adopted electrical code. The lesson content and the NEC guide have not yet been reviewed by a licensed electrician; a ready-to-sign review packet is in `review/electrician-review.html`.

## Run it

Open `index.html` in Microsoft Edge, Chrome or Firefox on Windows, or host the folder on any web server. There is no build step, server, account, or external dependency. Progress is stored only in the browser (`localStorage`). Learners can download their progress to a file, load it in another browser, and print a certificate or progress report from the About section.

## Kids and Adults

The first page asks who is learning, with one big button for Kids and one for Adults. The chosen side is remembered in that browser, and there is no switch inside the site, so kids stay on the Kids side; a small "Change side" link at the bottom of the page goes back to the start screen. The NEC guide follows the chosen side.

The two sides look different on purpose: Kids is a bright sticker-book theme, and Adults is a dark control-room theme. Lab drawings and readouts are dark instrument screens on both.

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

## Files

| File                                                  | Purpose                                                                                                                                                                             |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`, `styles.css`, `electric-background.svg` | Page, the design system for both themes, and the Kids background pattern                                                                                                            |
| `app.js`                                              | Home screen, lesson list and reader, quizzes, lab menu and guides, arcade, word bank, tour, saved progress, progress files and certificate                                          |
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
```

The browser test needs Playwright and axe-core, which are not project dependencies:

```
npm install --no-save playwright axe-core
npx playwright install chromium
npm run test:browser
```

Set `BROWSER=msedge` or `BROWSER=chrome` to use the installed Edge or Chrome, or `BROWSER=firefox` after `npx playwright install firefox`. GitHub runs all of this on Windows on every push and pull request.

## Add a lab or lesson

Create a script that pushes `{id, title, after, render(panel, helpers)}` onto `EXTRA_LABS`, load it in `index.html` before `app.js`, add its id to a group in `ui-polish.js`, add a Kids tip in `kids-content.js`, and add a three-step guide to `LAB_GUIDES` in `lesson-extras.js`. To add a lesson, push `{after, lesson}` onto `EXTRA`, put at least eight extra questions in `POOLS[id]`, add Kids steps, an example and six Kids questions, add an entry to `LESSON_EXTRAS` in `lesson-extras.js`, and draw its picture in `diagrams.js`. See `lessons-more.js` for complete examples. Then run `node build-review.cjs` and `npm test`: `tests-all.cjs` fails if the counts in this README, the progress bar, the lab menu, the Kids content or the review packet are out of step.

Code is formatted with Prettier: `npx prettier@3 --write .`

## Known limits

- Models are simplified and say so on screen: ideal components, a fixed iron-core multiplier in the electromagnet lab, qualitative breaker timing, and approximate wire resistance.
- The NEC guide covers eight rules only and is written to the 2020 edition. The 2023 and 2026 editions have since been published; confirm the edition your local authority enforces.
- The explanation extras, lesson pictures and game cards added in v4 are included in the review packet and are also unreviewed.
- Headings use Bahnschrift and readouts use Cascadia Mono, which ship with Windows. Other systems fall back to their default fonts.
- Built for Windows computers. Every lab, lesson, quiz and progress tool is tested automatically on Windows in Edge, Chrome and Firefox, including in a narrow window, with an automated WCAG 2.1 AA accessibility scan. Not yet tested with a real screen reader such as Windows Narrator or NVDA.

## License

MIT. See `LICENSE`.
