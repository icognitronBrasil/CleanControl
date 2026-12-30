const fs = require('fs');
const path = require('path');

const traverseDir = (dir, callback) => {
  fs.readdirSync(dir).forEach(file => {
    let fullPath = path.join(dir, file);
    if (fs.lstatSync(fullPath).isDirectory()) {
      traverseDir(fullPath, callback);
    } else {
      if (fullPath.endsWith('.tsx') || fullPath.endsWith('.jsx')) {
        callback(fullPath);
      }
    }
  });
};

traverseDir(path.join(__dirname, 'src'), (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Add aria-label to Trash2 buttons (both <button> and <Button>)
  content = content.replace(/<(b|B)utton([^>]*?)>\s*<Trash2/g, (match, tag, attrs) => {
    if (attrs.includes('aria-label')) return match;
    return `<${tag}utton aria-label="Excluir" ${attrs}> <Trash2`;
  });
  
  content = content.replace(/<(b|B)utton([^>]*?)>\s*<Edit/g, (match, tag, attrs) => {
    if (attrs.includes('aria-label')) return match;
    return `<${tag}utton aria-label="Editar" ${attrs}> <Edit`;
  });
  content = content.replace(/<(b|B)utton([^>]*?)>\s*<Pencil/g, (match, tag, attrs) => {
    if (attrs.includes('aria-label')) return match;
    return `<${tag}utton aria-label="Editar" ${attrs}> <Pencil`;
  });

  content = content.replace(/<(b|B)utton([^>]*?)>\s*<Plus/g, (match, tag, attrs) => {
    if (attrs.includes('aria-label')) return match;
    return `<${tag}utton aria-label="Adicionar" ${attrs}> <Plus`;
  });
  
  content = content.replace(/<(b|B)utton([^>]*?)>\s*<CheckCircle/g, (match, tag, attrs) => {
    if (attrs.includes('aria-label')) return match;
    return `<${tag}utton aria-label="Concluir" ${attrs}> <CheckCircle`;
  });

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Added a11y labels in ${path.basename(filePath)}`);
  }
});
