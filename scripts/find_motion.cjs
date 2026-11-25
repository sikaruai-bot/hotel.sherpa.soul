const fs = require('fs');
const path = require('path');
function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (f.endsWith('.js') || f.endsWith('.jsx')) {
      const c = fs.readFileSync(full, 'utf8');
      if (c.includes('framer-motion') || c.includes('from "motion"') || c.includes("from 'motion'")) {
        console.log(full);
      }
    }
  }
}
walk('src');
