const fs = require('fs');

const transcript = fs.readFileSync('C:/Users/55519/.gemini/antigravity/brain/287cfafb-dfa0-42ef-b1b0-927eb809f99d/.system_generated/logs/transcript.jsonl', 'utf8');
const lines = transcript.split('\n');

for (let i = 0; i < lines.length; i++) {
  if (!lines[i]) continue;
  try {
    const obj = JSON.parse(lines[i]);
    if (obj.source === 'SYSTEM' && obj.type === 'TOOL_RESPONSE' && obj.content) {
      if (obj.content.includes('File Path: `file:///c:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios.tsx`') && 
          obj.content.includes('Total Lines: 676')) {
        
        // This is a view_file response!
        // The first few lines are metadata.
        const contentLines = obj.content.split('\n');
        let fileContent = '';
        
        for (const line of contentLines) {
          // Lines with code look like "1: import React from 'react';"
          // Or "123: " for empty lines
          // So we match /^\d+: (.*)$/ or /^\d+:$/
          const match = line.match(/^\d+:(?:\s(.*))?$/);
          if (match) {
            fileContent += (match[1] || '') + '\n';
          }
        }
        
        if (fileContent.length > 10000) { // Should be ~30k
          fs.writeFileSync(`C:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/pages/Relatorios_recovered.tsx`, fileContent);
          console.log(`Recovered file! (${fileContent.length} bytes)`);
          process.exit(0);
        }
      }
    }
  } catch (e) {}
}
console.log('Not found');
