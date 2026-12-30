const fs = require('fs');
const path = require('path');
const { runBackup, pruneOldInstallers, MAX_KEPT_INSTALLERS } = require('./backup-project.cjs');

const projectDir = path.resolve(__dirname, '..');
const srcDir = path.join(projectDir, 'dist-installer');
const targetDir = path.join(projectDir, 'Versoescleancontrol');

// Lê a versão atual do package.json para copiar APENAS o instalador recém-compilado
let currentVersion = '';
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
  currentVersion = pkg.version || '';
} catch (err) {
  console.error('[CleanControl] Erro ao ler versão do package.json:', err);
}

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

if (fs.existsSync(srcDir) && currentVersion) {
  const currentExe = `CleanControl-Setup-${currentVersion}.exe`;
  const currentBlockmap = `${currentExe}.blockmap`;
  const srcFile = path.join(srcDir, currentExe);
  const destFile = path.join(targetDir, currentExe);

  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, destFile);
    console.log(`[CleanControl] Copied ${currentExe} to Versoescleancontrol/`);
  } else {
    console.warn(`[CleanControl] Instalador esperado não encontrado em dist-installer/: ${currentExe}`);
  }

  // Remove instaladores antigos em dist-installer/ para nunca mais recriá-los nem desperdiçar espaço
  const oldDistFiles = fs
    .readdirSync(srcDir)
    .filter(
      f =>
        f.startsWith('CleanControl-Setup-') &&
        (f.endsWith('.exe') || f.endsWith('.blockmap')) &&
        f !== currentExe &&
        f !== currentBlockmap
    );

  for (const oldFile of oldDistFiles) {
    try {
      fs.unlinkSync(path.join(srcDir, oldFile));
      console.log(`[CleanControl] Removed old installer from dist-installer/: ${oldFile}`);
    } catch (err) {
      console.error(`[CleanControl] Erro ao remover ${oldFile}:`, err);
    }
  }
}

// Mantém apenas os últimos 5 arquivos de versões na pasta original Versoescleancontrol/
const keptOriginal = pruneOldInstallers(targetDir, MAX_KEPT_INSTALLERS, '[CleanControl]');
console.log(`[CleanControl] Versões mantidas em Versoescleancontrol/ (${keptOriginal.length}): ${keptOriginal.join(', ')}`);

// Copia o histórico de versões como Historicodeversoescleancontrol.txt
const histSource = path.join(projectDir, 'HISTORICO_VERSOES.md');
const histTarget = path.join(targetDir, 'Historicodeversoescleancontrol.txt');
if (fs.existsSync(histSource)) {
  fs.copyFileSync(histSource, histTarget);
  console.log('[CleanControl] Copied HISTORICO_VERSOES.md to Versoescleancontrol/Historicodeversoescleancontrol.txt');
}

// Cópia de segurança automática de todo o projeto + últimos 5 instaladores para C:\copiaseg_clean_control\
try {
  runBackup();
} catch (err) {
  console.error('[CleanControl] Erro ao executar backup automático:', err);
}
