// Builds review/electrician-review.html: every technical claim in the course, laid out for a
// licensed electrician to check and sign off. Run after changing any lesson, question or NEC card:
//   node build-review.cjs
// tests-all.cjs fails if the packet is out of date.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

function buildReview() {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  const ctx = vm.createContext({ console });
  vm.runInContext(
    scripts.map(read).join('\n;\n') +
      '\napplyContent(LESSONS);\nthis.OUT={LESSONS,LESSON_EXTRAS,Games,labList:buildLabList(EXTRA_LABS)};',
    ctx
  );
  const { LESSONS, LESSON_EXTRAS, Games, labList } = ctx.OUT;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const box = '<span class="box" aria-hidden="true">☐</span>';
  const qList = pool =>
    '<ol class="qs">' +
    pool
      .map(
        q =>
          `<li>${box} ${esc(q.q)}<br><b>Answer:</b> ${esc(q.c[q.a])} <span class="muted">(others: ${q.c
            .filter((_, i) => i !== q.a)
            .map(esc)
            .join('; ')})</span><br><span class="muted">Why: ${esc(q.w)}</span></li>`
      )
      .join('') +
    '</ol>';
  const labTitle = id => (labList.find(l => l[0] === id) || [id, id])[1];

  // The explanation layer shown on both sides (lesson-extras.js).
  const extras = id => {
    const x = LESSON_EXTRAS[id];
    return `<h3>Explanation extras</h3>
  <p>${box} <b>Big idea, Adults:</b> ${esc(x.idea.adults)}</p>
  <p>${box} <b>Big idea, Kids:</b> ${esc(x.idea.kids)}</p>
  <p>${box} <b>Everyday comparison:</b> ${esc(x.analogy)}</p>
  <p>${box} <b>Common mix-up:</b> ${esc(x.myth)} <b>Correction:</b> ${esc(x.truth)}</p>
  <p>${box} <b>Picture caption:</b> ${esc(x.cap)}</p>
  <ul>${x.terms.map(([w, d]) => `<li>${box} <b>${esc(w)}:</b> ${esc(d)}</li>`).join('')}</ul>`;
  };
  const gameCards = (list, labels) =>
    '<ol class="qs">' +
    list
      .map(c => `<li>${box} ${esc(c.q)}: <b>${labels[c.a]}</b>. <span class="muted">${esc(c.w)}</span></li>`)
      .join('') +
    '</ol>';

  const lessons = LESSONS.map(
    (l, i) => `
<section class="lesson">
  <h2>${i + 1}. ${esc(l.title)} <span class="muted">(${esc(l.group)})</span></h2>
  <p class="muted">Reference given to learners: ${esc(l.source)}${l.lab ? ` · Related lab: ${esc(labTitle(l.lab))}` : ''}</p>
  <h3>Adults</h3>
  <p>${box} ${esc(l.adult)}</p>
  <ol>${l.steps.map(s => `<li>${box} ${esc(s)}</li>`).join('')}</ol>
  <p>${box} <b>Example:</b> ${esc(l.example)}</p>
  <h4>Adults questions (${l.pool.length})</h4>
  ${qList(l.pool)}
  <h3>Kids</h3>
  <p>${box} ${esc(l.kids)}</p>
  <ol>${(l.kidSteps || []).map(s => `<li>${box} ${esc(s)}</li>`).join('')}</ol>
  <p>${box} <b>Example:</b> ${esc(l.kidExample || '')}</p>
  <h4>Kids questions (${(l.kidPool || []).length})</h4>
  ${qList(l.kidPool || [])}
  ${extras(l.id)}
  <div class="notes"><b>Reviewer notes for this lesson:</b></div>
</section>`
  ).join('\n');

  const nec = read('nec-guide.html');
  const cards = [...nec.matchAll(/<article class="card" id="(r\d+)">([\s\S]*?)<\/article>/g)].map(
    ([, id, body]) => {
      const text = t =>
        (body.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [, ''])[1]
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim();
      const para = cls =>
        (body.match(new RegExp(`<p class="${cls}">([\\s\\S]*?)</p>`)) || [, ''])[1]
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim();
      const ref = (body.match(/<div class="ref">([\s\S]*?)<\/div>/) || [, ''])[1].trim();
      return `<section class="lesson"><h2>${esc(ref)}: ${esc(text('h2'))}</h2><p>${box} <b>Adults:</b> ${esc(para('adults'))}</p><p>${box} <b>Kids:</b> ${esc(para('kids'))}</p><p>${box} <b>Caution note:</b> ${esc(para('caution'))}</p><div class="notes"><b>Reviewer notes:</b></div></section>`;
    }
  );

  const qCount = LESSONS.reduce((s, l) => s + l.pool.length + (l.kidPool || []).length, 0);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Spark Academy · Electrician review packet</title>
<style>
body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:auto;padding:24px;color:#111}
h1{margin-bottom:4px}h2{border-bottom:2px solid #333;padding-bottom:4px;margin-top:36px}h3{margin-bottom:4px}
.muted{color:#555;font-size:13px}.box{font-size:16px;margin-right:4px}.qs li{margin-bottom:8px}
.notes{border:1px solid #999;min-height:70px;padding:8px;margin-top:10px;border-radius:6px}
.sign{border:2px solid #333;padding:16px;border-radius:8px;margin:24px 0}.sign p{margin:18px 0}
table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px;text-align:left}
@media print{.lesson{break-inside:auto}h2{break-after:avoid}}
</style></head><body>
<h1>Spark Academy: electrician review packet</h1>
<p class="muted">Generated from the course files by build-review.cjs. ${LESSONS.length} lessons, ${qCount} quiz questions, ${cards.length} NEC guide topics.</p>
<div class="sign">
<p><b>Purpose.</b> Spark Academy is a free introductory course for kids and adults. It is not a trade curriculum or a qualification. Please check that every statement below is technically correct and not misleading, especially anything about safety. Tick each box you agree with, and write corrections in the notes boxes.</p>
<p><b>What to check:</b> facts and numbers; safety messages (nothing should encourage anyone to work on real wiring); quiz answers (the marked answer is right, and no other choice is also right); the everyday comparisons and common mix-ups (helpful, and not misleading); NEC topics (accurate for the 2020 edition, with cautions that are strong enough).</p>
<p><b>Out of scope:</b> page layout, spelling, and lab programming.</p>
<table><tr><th>Reviewer name</th><td style="width:420px"></td></tr><tr><th>License type, number and state</th><td></td></tr><tr><th>Date reviewed</th><td></td></tr><tr><th>Overall result</th><td>☐ Approved as written&nbsp;&nbsp; ☐ Approved with the corrections noted&nbsp;&nbsp; ☐ Not approved</td></tr><tr><th>Signature</th><td style="height:48px"></td></tr></table>
</div>
<h1>Lessons</h1>
${lessons}
<h1>NEC visual guide</h1>
${cards.join('\n')}
<h1>Game cards</h1>
<section class="lesson"><h2>Conductor or insulator?</h2>${gameCards(Games.conduct, ['Conductor', 'Insulator'])}<h2>Safe or unsafe?</h2>${gameCards(Games.safe, ['Safe', 'Unsafe'])}<p>${box} Breaker budget uses these example currents on a 15 A circuit: ${Games.appliances.map(([n, a]) => esc(n) + ' ' + (a / 10).toFixed(1) + ' A').join(', ')}.</p><div class="notes"><b>Reviewer notes on the games:</b></div></section>
<h1>Lab models</h1>
<section class="lesson"><p>The labs use simplified models that are stated on screen, for example ideal components, an iron core that multiplies a field by a fixed 20, qualitative breaker timing ("minutes or longer", "a fraction of a second"), and approximate stranded-copper resistance per 1,000 ft (14 AWG 3.14 Ω, 12 AWG 1.98 Ω, 10 AWG 1.24 Ω, 8 AWG 0.778 Ω, 6 AWG 0.491 Ω). Please note any simplification you think is misleading.</p><ol>${labList.map(([, t]) => `<li>${box} ${esc(t)}</li>`).join('')}</ol><div class="notes"><b>Reviewer notes on the labs:</b></div></section>
</body></html>
`;
}

if (require.main === module) {
  fs.mkdirSync(path.join(__dirname, 'review'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'review/electrician-review.html'), buildReview());
  console.log('Wrote review/electrician-review.html');
}
module.exports = { buildReview };
