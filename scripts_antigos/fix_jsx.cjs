const fs = require('fs');
const file = 'src/pages/Relatorios.tsx';
let content = fs.readFileSync(file, 'utf8');

// Fix `setIsFinModalOpen(true ` -> `setIsFinModalOpen(true)} `
content = content.replace(/ModalOpen\(true(?!}\))/g, 'ModalOpen(true)}');

// Fix `ModalOpen(false ` -> `ModalOpen(false)} `
content = content.replace(/ModalOpen\(false(?!}\))/g, 'ModalOpen(false)}');

// Wait! If the original code was: `onClick={() => setIsFinModalOpen(false)} className=...`
// My regex replaced `)}` with nothing. So it became: `onClick={() => setIsFinModalOpen(false className=...`
// So my fix needs to add `)} ` BEFORE `className=` or `title=`.

content = content.replace(/ModalOpen\(true className/g, 'ModalOpen(true)} className');
content = content.replace(/ModalOpen\(false className/g, 'ModalOpen(false)} className');
content = content.replace(/ModalOpen\(false title/g, 'ModalOpen(false)} title');
content = content.replace(/ModalOpen\(true$/gm, 'ModalOpen(true)}');

fs.writeFileSync(file, content);
console.log('Fixed');
