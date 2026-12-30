const fs = require('fs');

const transcript = fs.readFileSync('C:/Users/55519/.gemini/antigravity/brain/287cfafb-dfa0-42ef-b1b0-927eb809f99d/.system_generated/logs/transcript.jsonl', 'utf8');
const lines = transcript.split('\n');

for (let i = 0; i < lines.length; i++) {
  if (!lines[i]) continue;
  try {
    const obj = JSON.parse(lines[i]);
    if (obj.source === 'SYSTEM' && obj.type === 'TOOL_RESPONSE' && obj.content) {
      if (obj.content.includes('File Path: `file:///c:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios.tsx`')) {
        if (obj.content.includes('Total Lines: 676')) {
          // This might be the output of view_file.
          // The output format is:
          // ...
          // <line_number>: <original_line>
          
          let fileContent = '';
          const contentLines = obj.content.split('\n');
          let started = false;
          for (const line of contentLines) {
            const match = line.match(/^\d+:\s(.*)$/);
            if (match) {
              fileContent += match[1] + '\n';
              started = true;
            } else if (started) {
              // End of the file content
              break;
            }
          }
          
          if (fileContent.length > 1000) {
            fs.writeFileSync('C:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios_recovered.tsx', fileContent);
            console.log('Recovered file to Relatorios_recovered.tsx');
            process.exit(0);
          }
        }
      }
    }
  } catch (e) {
  }
}
console.log('Not found');
