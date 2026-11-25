const fs = require('fs');
const path = require('path');

const gatePath = path.join(__dirname, '..', 'scripts', 'ci_lighthouse_gate.cjs');
let code = fs.readFileSync(gatePath, 'utf8');

// Replace single /book-now audit with 3-run median
const oldBookNowAudit = `  console.log('\\nAuditing /book-now...');
  const bookRes = await runSingleLighthouse(\`http://127.0.0.1:\${PORT}/book-now\`, path.join(OUTPUT_DIR, 'ci-booknow.json'));
  console.log(\`  /book-now: Perf: \${bookRes.perf} | A11y: \${bookRes.a11y} | BP: \${bookRes.bp} | SEO: \${bookRes.seo} | LCP: \${bookRes.lcp} | TBT: \${bookRes.tbt} | CLS: \${bookRes.cls}\`);`;

const newBookNowAudit = `  console.log('\\nAuditing /book-now (3 runs)...');
  const bookRuns = [];
  for (let i = 1; i <= 3; i++) {
    console.log(\`Auditing /book-now (run \${i}/3)...\`);
    const r = await runSingleLighthouse(\`http://127.0.0.1:\${PORT}/book-now\`, path.join(OUTPUT_DIR, \`ci-booknow-\${i}.json\`));
    bookRuns.push(r);
    console.log(\`  Run \${i}: Perf: \${r.perf} | A11y: \${r.a11y} | BP: \${r.bp} | SEO: \${r.seo} | LCP: \${r.lcp} | TBT: \${r.tbt} | CLS: \${r.cls}\`);
    await new Promise(res => setTimeout(res, 3000));
  }
  const sortedBookPerf = [...bookRuns].sort((a, b) => a.perf - b.perf);
  const bookRes = sortedBookPerf[1]; // Median run
  fs.copyFileSync(path.join(OUTPUT_DIR, \`ci-booknow-\${sortedBookPerf.indexOf(bookRes) + 1}.json\`), path.join(OUTPUT_DIR, 'ci-booknow.json'));
  console.log(\`\\n★ /book-now Median Score -> Perf: \${bookRes.perf} | A11y: \${bookRes.a11y} | BP: \${bookRes.bp} | SEO: \${bookRes.seo} | LCP: \${bookRes.lcp} | TBT: \${bookRes.tbt} | CLS: \${bookRes.cls}\`);`;

code = code.replace(oldBookNowAudit, newBookNowAudit);

// Add Gate 7: TBT <= 200ms
const oldGate6 = `  // Gate 6: Zero Console Errors
  if (totalConsoleErrors > 0) failures.push(\`Detected \${totalConsoleErrors} client-side console/hydration error(s)\`);`;

const newGate6And7 = `  // Gate 6: Zero Console Errors
  if (totalConsoleErrors > 0) failures.push(\`Detected \${totalConsoleErrors} client-side console/hydration error(s)\`);

  // Gate 7: Total Blocking Time (TBT) <= 200ms threshold
  if (medianHome.tbtNum > 200) failures.push(\`Homepage TBT (\${medianHome.tbt}) exceeded 200ms threshold\`);
  if (roomsRes.tbtNum > 200) failures.push(\`/rooms TBT (\${roomsRes.tbt}) exceeded 200ms threshold\`);
  if (bookRes.tbtNum > 200) failures.push(\`/book-now TBT (\${bookRes.tbt}) exceeded 200ms threshold\`);`;

code = code.replace(oldGate6, newGate6And7);

fs.writeFileSync(gatePath, code, 'utf8');
console.log('✓ ci_lighthouse_gate.cjs updated with 3-run median on /book-now and Gate 7 (TBT <= 200ms)');
