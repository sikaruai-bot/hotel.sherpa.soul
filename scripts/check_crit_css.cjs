const fs = require('fs');
const html = fs.readFileSync('dist/index.html', 'utf-8');
const critStyle = html.substring(html.indexOf('<style id="critical-css">'), html.indexOf('</style>'));
console.log('space-y-5 in critical-css:', critStyle.includes('space-y-5'));
console.log('min-h-screen in critical-css:', critStyle.includes('min-h-screen'));
console.log('pt-28 in critical-css:', critStyle.includes('pt-28'));
console.log('font-serif in critical-css:', critStyle.includes('font-serif'));
console.log('critical-css length:', critStyle.length);
