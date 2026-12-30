const fs = require('fs');

const transcript = fs.readFileSync('C:/Users/55519/.gemini/antigravity/brain/287cfafb-dfa0-42ef-b1b0-927eb809f99d/.system_generated/logs/transcript.jsonl', 'utf8');
const lines = transcript.split('\n');

for (let i = lines.length - 1; i >= 0; i--) {
  if (!lines[i]) continue;
  try {
    const obj = JSON.parse(lines[i]);
    if (obj.source === 'SYSTEM' && obj.type === 'TOOL_RESPONSE' && obj.content) {
      if (obj.content.includes('File Path: `file:///c:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios.tsx`')) {
        let fileContent = '';
        const contentLines = obj.content.split('\n');
        let started = false;
        for (const line of contentLines) {
          const match = line.match(/^\d+:(?:\s(.*))?$/);
          if (match) {
            fileContent += (match[1] || '') + '\n';
            started = true;
          } else if (started) {
            // Check if it's the truncation message
            if (line.includes('The above content does NOT show')) {
              break;
            }
            // else ignore
          }
        }
        
        if (fileContent.length > 5000) {
          fs.writeFileSync(`C:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios_rec_${i}.tsx`, fileContent);
          console.log(`Recovered file to Relatorios_rec_${i}.tsx (${fileContent.length} bytes)`);
        }
      }
    }
  } catch (e) {}
}
