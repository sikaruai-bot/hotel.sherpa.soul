const fs = require('fs');
const path = require('path');
function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (f.endsWith('.jsx')) {
      const c = fs.readFileSync(full, 'utf8');
      const m = c.match(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react['"]/);
      if (m) console.log(f + ' : ' + m[1].replace(/\s+/g, ' ').trim());
    }
  }
}
walk('src');
