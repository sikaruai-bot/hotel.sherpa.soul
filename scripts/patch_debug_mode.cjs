const fs = require('fs');
const path = require('path');

// 1. Patch src/Components/Analytics/pixelEvents.js
const pixelEventsPath = path.join(__dirname, '..', 'src', 'Components', 'Analytics', 'pixelEvents.js');
let pe = fs.readFileSync(pixelEventsPath, 'utf8');

const isDebugFunc = `export const isDebugMode = () => {
  if (typeof window === "undefined") return false;
  try {
    const hostname = window.location.hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".local")) {
      return true;
    }
    if (window.location.search && window.location.search.includes("debug_ga4=true")) {
      return true;
    }
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.DEV) {
      return true;
    }
    if (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_GA4_DEBUG === "true") {
      return true;
    }
  } catch (e) {}
  return false;
};
`;

if (!pe.includes('export const isDebugMode')) {
  pe = pe.replace('const initializedPixelIds = new Set();', `const initializedPixelIds = new Set();\n\n${isDebugFunc}`);
}

// Replace all occurrences of debug_mode: true
pe = pe.replace(/debug_mode:\s*true,?\s*\/\/[^\r\n]*/g, '...(isDebugMode() ? { debug_mode: true } : {}),');
pe = pe.replace(/debug_mode:\s*true,?/g, '...(isDebugMode() ? { debug_mode: true } : {}),');

fs.writeFileSync(pixelEventsPath, pe, 'utf8');
console.log('✓ pixelEvents.js updated with dynamic isDebugMode');

// 2. Patch src/Pages/BookNowPage.jsx
const bookNowPath = path.join(__dirname, '..', 'src', 'Pages', 'BookNowPage.jsx');
let bn = fs.readFileSync(bookNowPath, 'utf8');

// Remove top-level initializeMetaPixel() call
bn = bn.replace(
  /\/\/ Initialize Meta Pixel early to ensure tracking events fire reliably\r?\ninitializeMetaPixel\(\);\r?\n/,
  '// Meta Pixel is initialized in useEffect\n'
);

// Add cv-auto-lg to Step 2 grid
bn = bn.replace(
  /<div className="grid grid-cols-1 xl:grid-cols-5 gap-8">/,
  '<div className="grid grid-cols-1 xl:grid-cols-5 gap-8 cv-auto-lg">'
);

fs.writeFileSync(bookNowPath, bn, 'utf8');
console.log('✓ BookNowPage.jsx updated (removed module top-level init, added cv-auto-lg)');

// 3. Patch scripts/prerender.cjs
const prerenderPath = path.join(__dirname, '..', 'scripts', 'prerender.cjs');
let pr = fs.readFileSync(prerenderPath, 'utf8');

// Add cv-auto-lg to getBookingPageContent
pr = pr.replace(
  /<div class="grid grid-cols-1 lg:grid-cols-3 gap-8">/,
  '<div class="grid grid-cols-1 lg:grid-cols-3 gap-8 cv-auto-lg">'
);

// Remove modulepreload for book-now chunk so initial HTML parse stays unblocked
pr = pr.replace(
  /if \(route\.path === '\/book-now' \|\| route\.path\.startsWith\('\/book'\)\) \{[\s\S]*?routePreload \+= `\\n    <link rel="modulepreload" crossorigin href="\/assets\/\${bookNowChunk}">`;\s*\}\s*\}/,
  '// Book-now chunk modulepreload omitted to minimize initial TBT'
);

fs.writeFileSync(prerenderPath, pr, 'utf8');
console.log('✓ prerender.cjs updated (cv-auto-lg + removed book-now modulepreload)');
