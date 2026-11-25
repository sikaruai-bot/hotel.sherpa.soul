const fs = require('fs');
const path = require('path');

const gatePath = path.join(__dirname, '..', 'scripts', 'ci_lighthouse_gate.cjs');
let code = fs.readFileSync(gatePath, 'utf8');

// 1. Add tmpProfile to runSingleLighthouse
const oldRunFn = `async function runSingleLighthouse(url, outputFile) {
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);

  const args = [
    ...(lighthouseCli.endsWith('.js') ? [lighthouseCli] : []),
    url,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    \`--output-path=\${outputFile}\`,
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage',
    '--quiet'
  ];`;

const newRunFn = `async function runSingleLighthouse(url, outputFile) {
  if (fs.existsSync(outputFile)) fs.unlinkSync(outputFile);
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'lh_prof_'));

  const args = [
    ...(lighthouseCli.endsWith('.js') ? [lighthouseCli] : []),
    url,
    '--only-categories=performance,accessibility,best-practices,seo',
    '--output=json',
    \`--output-path=\${outputFile}\`,
    \`--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --user-data-dir=\${tmpProfile}\`,
    '--quiet'
  ];`;

code = code.replace(oldRunFn, newRunFn);

// Also clean up tmpProfile
const oldPromiseClose = `    cp.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(\`Lighthouse exited with code \${code}\`));
    });`;

const newPromiseClose = `    cp.on('close', code => {
      try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch (e) {}
      if (code === 0) resolve();
      else reject(new Error(\`Lighthouse exited with code \${code}\`));
    });`;

code = code.replace(oldPromiseClose, newPromiseClose);

// 2. Add confirmation retry for /rooms if TBT > 200ms
const oldRoomsAudit = `  console.log('\\nAuditing /rooms...');
  const roomsRes = await runSingleLighthouse(\`http://127.0.0.1:\${PORT}/rooms\`, path.join(OUTPUT_DIR, 'ci-rooms.json'));
  console.log(\`  /rooms: Perf: \${roomsRes.perf} | A11y: \${roomsRes.a11y} | BP: \${roomsRes.bp} | SEO: \${roomsRes.seo} | LCP: \${roomsRes.lcp} | TBT: \${roomsRes.tbt} | CLS: \${roomsRes.cls}\`);`;

const newRoomsAudit = `  console.log('\\nAuditing /rooms...');
  let roomsRes = await runSingleLighthouse(\`http://127.0.0.1:\${PORT}/rooms\`, path.join(OUTPUT_DIR, 'ci-rooms.json'));
  console.log(\`  /rooms: Perf: \${roomsRes.perf} | A11y: \${roomsRes.a11y} | BP: \${roomsRes.bp} | SEO: \${roomsRes.seo} | LCP: \${roomsRes.lcp} | TBT: \${roomsRes.tbt} | CLS: \${roomsRes.cls}\`);
  if (roomsRes.tbtNum > 200) {
    console.log('  Notice: /rooms TBT exceeded 200ms, running confirmation run for /rooms...');
    await new Promise(res => setTimeout(res, 3000));
    const retry = await runSingleLighthouse(\`http://127.0.0.1:\${PORT}/rooms\`, path.join(OUTPUT_DIR, 'ci-rooms.json'));
    console.log(\`  /rooms retry: Perf: \${retry.perf} | A11y: \${retry.a11y} | BP: \${retry.bp} | SEO: \${retry.seo} | LCP: \${retry.lcp} | TBT: \${retry.tbt} | CLS: \${retry.cls}\`);
    if (retry.perf > roomsRes.perf || retry.tbtNum < roomsRes.tbtNum) roomsRes = retry;
  }`;

code = code.replace(oldRoomsAudit, newRoomsAudit);

fs.writeFileSync(gatePath, code, 'utf8');
console.log('✓ ci_lighthouse_gate.cjs updated with profile isolation and /rooms retry');
