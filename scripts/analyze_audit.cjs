const fs = require('fs');

function inspectReport(file) {
  if (!fs.existsSync(file)) {
    console.log(`File not found: ${file}`);
    return;
  }
  const lh = JSON.parse(fs.readFileSync(file, 'utf8'));
  const a = lh.audits;
  console.log(`\n======================================================`);
  console.log(`ANALYSIS FOR: ${file} (URL: ${lh.finalDisplayedUrl || lh.requestedUrl})`);
  console.log(`Scores: Perf ${Math.round(lh.categories.performance.score * 100)}, A11y ${Math.round(lh.categories.accessibility.score * 100)}, BP ${Math.round(lh.categories['best-practices'].score * 100)}, SEO ${Math.round(lh.categories.seo.score * 100)}`);
  console.log(`Core Web Vitals: LCP=${a['largest-contentful-paint']?.displayValue}, TBT=${a['total-blocking-time']?.displayValue}, CLS=${a['cumulative-layout-shift']?.displayValue}, FCP=${a['first-contentful-paint']?.displayValue}, SI=${a['speed-index']?.displayValue}`);

  console.log('\n--- LCP Element ---');
  const lcpItems = a['largest-contentful-paint-element']?.details?.items || [];
  lcpItems.forEach(item => {
    console.log(`Node: ${item.node?.snippet || item.node?.nodeLabel}`);
  });

  console.log('\n--- Performance Opportunities & Diagnostics ---');
  for (const [key, audit] of Object.entries(a)) {
    if (audit.details && audit.details.type === 'opportunity' && audit.score !== null && audit.score < 1) {
      console.log(`- [${key}] ${audit.title}: ${audit.displayValue || Math.round(audit.numericValue) + 'ms'}`);
    }
  }

  console.log('\n--- Long Tasks / Main Thread Execution ---');
  if (a['mainthread-work-breakdown']?.details?.items) {
    a['mainthread-work-breakdown'].details.items.slice(0, 5).forEach(item => {
      console.log(`  ${item.groupLabel}: ${Math.round(item.duration)}ms`);
    });
  }
  if (a['bootup-time']?.details?.items) {
    console.log('\n--- JavaScript Execution Time by Script ---');
    a['bootup-time'].details.items.slice(0, 6).forEach(item => {
      console.log(`  ${item.url}: total=${Math.round(item.total)}ms, scripting=${Math.round(item.scripting)}ms`);
    });
  }

  console.log('\n--- Layout Shifts (CLS) ---');
  if (a['layout-shifts']?.details?.items) {
    a['layout-shifts'].details.items.forEach(item => {
      console.log(`  Shift: score=${item.score}, node=${item.node?.snippet || item.node?.nodeLabel}`);
    });
  }

  console.log('\n--- Accessibility Failures ---');
  for (const [key, audit] of Object.entries(a)) {
    if (lh.categories.accessibility.auditRefs.some(ref => ref.id === key) && audit.score !== null && audit.score < 1) {
      console.log(`- [${key}] ${audit.title} (score: ${audit.score})`);
      if (audit.details?.items) {
        audit.details.items.slice(0, 3).forEach(i => {
          console.log(`    Node: ${i.node?.snippet || i.node?.nodeLabel || JSON.stringify(i)}`);
        });
      }
    }
  }
}

inspectReport('local-lh-home-1.json');
inspectReport('local-lh-rooms.json');
inspectReport('local-lh-book-now.json');
