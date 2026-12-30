import fs from 'fs';
import path from 'path';

const SECRET_KEY = 'CleanControl#2026!Licenca';

// Adicione aqui os usuários pagantes e a data de vencimento do contrato (YYYY-MM-DD)
const LICENSES = [
  {
    email: 'admin@cleancontrol.com.br',
    password: 'Clean@2026',
    companyName: 'CleanControl Matriz',
    expiresAt: '2027-12-31',
  },
];

function xorEncrypt(text, key) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    out += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return Buffer.from(out, 'binary').toString('base64');
}

const encrypted = xorEncrypt(JSON.stringify(LICENSES), SECRET_KEY);
const targetPath = path.resolve('src/data/licensedUsers.ts');
let content = fs.readFileSync(targetPath, 'utf-8');
content = content.replace(
  /const ENCRYPTED_LICENSES_PAYLOAD = '.*?';/,
  `const ENCRYPTED_LICENSES_PAYLOAD = '${encrypted}';`
);
fs.writeFileSync(targetPath, content, 'utf-8');
console.log('Licencas criptografadas atualizadas com sucesso em src/data/licensedUsers.ts!');
