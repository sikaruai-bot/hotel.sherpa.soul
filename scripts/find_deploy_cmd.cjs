const fs = require('fs');
const path = 'C:\\Users\\lenovo\\.gemini\\antigravity\\brain\\4f2550fa-3073-42a6-b378-a6ebfa8f955b\\.system_generated\\logs\\transcript_full.jsonl';
if (!fs.existsSync(path)) process.exit(0);
const readline = require('readline');
const rl = readline.createInterface({ input: fs.createReadStream(path) });
rl.on('line', line => {
  if (line.includes('"step_index":6176') || line.includes('"step_index\":6177') || line.includes('"step_index":6070')) {
    console.log(line.substring(0, 500));
  }
});
