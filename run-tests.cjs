// Runs every tests*.cjs file (except the browser test) and reports a summary.
// Usage: node run-tests.cjs   or   npm test
const { spawnSync } = require('child_process');
const fs = require('fs');
const files = fs
  .readdirSync(__dirname)
  .filter(f => /^tests.*\.cjs$/.test(f) && f !== 'tests-browser.cjs')
  .sort();
const failed = [];
for (const f of files) {
  const r = spawnSync(process.execPath, [__dirname + '/' + f], { encoding: 'utf8' });
  const last = (r.stdout.trim().split('\n').pop() || '').trim();
  if (r.status === 0) console.log(`ok    ${f}  (${last})`);
  else {
    failed.push(f);
    console.log(`FAIL  ${f}\n${r.stdout}${r.stderr}`);
  }
}
console.log(`\n${files.length - failed.length} of ${files.length} test files passed.`);
process.exit(failed.length ? 1 : 0);
