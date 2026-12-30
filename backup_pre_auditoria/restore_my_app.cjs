const fs = require('fs');
const path = require('path');

const transcriptPath = 'C:\\Users\\55519\\.gemini\\antigravity\\brain\\774d048c-67c0-42f3-9e0e-444d69acd9f5\\.system_generated\\logs\\transcript.jsonl';
const appPath = 'c:\\Users\\55519\\Desktop\\CLEANCONTROL\\cleancontrol-fase-2\\src\\App.tsx';

try {
  const lines = fs.readFileSync(transcriptPath, 'utf8').split('\n');
  let appCode = null;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    try {
      const parsed = JSON.parse(line);
      if (parsed.type === 'TOOL_OUTPUT' && parsed.content && parsed.content.includes('App.tsx')) {
          const linesOfCode = parsed.content.split('\n');
          let code = [];
          let started = false;
          for (const loc of linesOfCode) {
              if (loc.startsWith('1: import React')) started = true;
              if (!started) continue;
              const match = loc.match(/^\d+:\s(.*)$/);
              if (match) {
                  code.push(match[1]);
              } else if (loc.match(/^\d+:$/)) {
                  code.push('');
              } else if (loc.startsWith('The above content')) {
                  break;
              }
          }
          if (code.length > 500) {
              appCode = code.join('\n');
              break; // keep the first time we read it
          }
      }
    } catch (e) {
      // ignore parsing errors
    }
  }

  if (appCode) {
    fs.writeFileSync(appPath, appCode, 'utf8');
    console.log('Successfully restored App.tsx! Total lines extracted: ' + appCode.split('\n').length);
  } else {
    console.log('Could not find App.tsx in transcript.');
  }
} catch (error) {
  console.error(error);
}
