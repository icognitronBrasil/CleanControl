const fs = require('fs');
const file = 'src/pages/Dashboard.tsx';
let content = fs.readFileSync(file, 'utf8');

const endRegex = /function cn\(\.\.\.inputs: any\[\]\) \{\s*return inputs\.filter\(Boolean\)\.join\(' '\);\s*\}/;
const endMatch = content.match(endRegex);

if (endMatch) {
  const cutoff = endMatch.index + endMatch[0].length;
  const newContent = content.substring(0, cutoff) + "\n";
  fs.writeFileSync(file, newContent);
  console.log("File truncated successfully at length " + cutoff);
} else {
  console.log("Could not find the end signature.");
}
