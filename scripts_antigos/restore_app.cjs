const fs = require('fs');
const path = require('path');

const transcriptPath = 'C:\\Users\\55519\\.gemini\\antigravity\\brain\\0d3d34fc-01d1-4d8f-b7e9-55e5a1248590\\.system_generated\\logs\\transcript.jsonl';
const appPath = 'c:\\Users\\55519\\Desktop\\CLEANCONTROL\\cleancontrol-fase-2\\src\\App.tsx';

try {
  const lines = fs.readFileSync(transcriptPath, 'utf8').split('\n');
  let appCode = null;
  
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line) continue;
    try {
      const parsed = JSON.parse(line);
      // We are looking for the view_file tool call output for App.tsx
      if (parsed.type === 'PLANNER_RESPONSE' && parsed.content && parsed.content.includes('File Path: `file:///c:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/App.tsx`') && parsed.content.includes('Total Lines: 680')) {
        // extract the code
        const linesOfCode = parsed.content.split('\n');
        let code = [];
        for (const loc of linesOfCode) {
            // matches "1: import React from 'react';"
            const match = loc.match(/^\d+:\s(.*)$/);
            if (match) {
                code.push(match[1]);
            } else if (loc.match(/^\d+:$/)) {
                code.push(''); // empty line
            }
        }
        if (code.length > 500) {
            appCode = code.join('\n');
            break;
        }
      } else if (parsed.type === 'TOOL_OUTPUT' && parsed.content && parsed.content.includes('File Path: `file:///c:/Users/55519/Desktop/CLEANCONTROL/cleancontrol-fase-2/src/App.tsx`') && parsed.content.includes('Total Lines: 680')) {
          const linesOfCode = parsed.content.split('\n');
          let code = [];
          for (const loc of linesOfCode) {
              const match = loc.match(/^\d+:\s(.*)$/);
              if (match) {
                  code.push(match[1]);
              } else if (loc.match(/^\d+:$/)) {
                  code.push('');
              }
          }
          if (code.length > 500) {
              appCode = code.join('\n');
              break;
          }
      }
    } catch (e) {
      // ignore parsing errors
    }
  }

  if (appCode) {
    fs.writeFileSync(appPath, appCode, 'utf8');
    console.log('Successfully restored App.tsx!');
  } else {
    console.log('Could not find App.tsx in transcript.');
  }
} catch (error) {
  console.error(error);
}
