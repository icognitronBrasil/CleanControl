import fs from 'fs';
import path from 'path';

function processDirectory(dirPath) {
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts') || fullPath.endsWith('.css')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      // Remove specific theme tokens like `dark:...` or `hover:dark:...` or `focus:dark:...`
      // Also potentially classes doing `settings.theme === '...' ? ... : ...`
      const original = content;
      
      // Regex to remove `dark:[a-z0-9\-\/\[\]#\.]+`
      content = content.replace(/(?:\b|:)dark:[a-z0-9\-/\\[\]#\.]+\b/g, '');
      // Clean up multiple spaces that might result
      content = content.replace(/\s{2,}/g, ' ');
      
      if (original !== content) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated ${fullPath}`);
      }
    }
  });
}

processDirectory('./src');
