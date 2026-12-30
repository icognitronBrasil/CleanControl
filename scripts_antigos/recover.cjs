const fs = require('fs');

const lines = fs.readFileSync('C:/Users/55519/.gemini/antigravity/brain/287cfafb-dfa0-42ef-b1b0-927eb809f99d/.system_generated/logs/transcript.jsonl', 'utf8').split('\n');
for (let i = lines.length - 1; i >= 0; i--) {
  if (!lines[i]) continue;
  try {
    const obj = JSON.parse(lines[i]);
    if (obj.source === 'SYSTEM' && obj.type === 'TOOL_RESPONSE') {
      if (obj.content.includes('File Path: `file:///c:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios.tsx`')) {
        console.log('Found view_file output at index', i);
        fs.writeFileSync('recover.txt', obj.content);
        break;
      }
    }
  } catch(e) {}
}
