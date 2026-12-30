const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const MAX_KEPT_INSTALLERS = 5;

function parseInstallerVersion(filename) {
  const match = filename.match(/^CleanControl-Setup-(\d+)\.(\d+)\.(\d+)(?:[-.].*)?\.exe$/i);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareInstallerFilesDesc(dir, fileA, fileB) {
  const verA = parseInstallerVersion(fileA);
  const verB = parseInstallerVersion(fileB);
  if (verA && verB) {
    for (let i = 0; i < 3; i++) {
      if (verB[i] !== verA[i]) return verB[i] - verA[i];
    }
  } else if (verA && !verB) {
    return -1;
  } else if (!verA && verB) {
    return 1;
  }
  try {
    return fs.statSync(path.join(dir, fileB)).mtimeMs - fs.statSync(path.join(dir, fileA)).mtimeMs;
  } catch (err) {
    return fileB.localeCompare(fileA);
  }
}

function listInstallersNewestFirst(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(f => f.startsWith('CleanControl-Setup-') && f.endsWith('.exe'))
    .sort((a, b) => compareInstallerFilesDesc(dir, a, b));
}

function pruneOldInstallers(dir, maxKeep = MAX_KEPT_INSTALLERS, logPrefix = '[CleanControl]') {
  const sorted = listInstallersNewestFirst(dir);
  const toKeep = sorted.slice(0, maxKeep);
  const toRemove = sorted.slice(maxKeep);

  for (const oldFile of toRemove) {
    try {
      fs.unlinkSync(path.join(dir, oldFile));
      console.log(`${logPrefix} Removida versão antiga (mantendo apenas as ${maxKeep} mais recentes): ${oldFile}`);
    } catch (err) {
      console.error(`${logPrefix} Erro ao remover ${oldFile}:`, err);
    }
  }

  return toKeep;
}

function getLatestVersion(projectDir) {
  // 1. Tentar ler do package.json primeiro (fonte da verdade na compilação)
  try {
    const pkgPath = path.join(projectDir, 'package.json');
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.version) return pkg.version;
    }
  } catch (err) {}

  // 2. Fallback: instalador mais recente em Versoescleancontrol
  try {
    const versoesDir = path.join(projectDir, 'Versoescleancontrol');
    const files = listInstallersNewestFirst(versoesDir);
    if (files.length > 0) {
      const match = files[0].match(/CleanControl-Setup-(.+)\.exe/i);
      if (match && match[1]) {
        return match[1];
      }
    }
  } catch (err) {}

  return '1.0.0';
}

function runBackup() {
  const projectDir = path.resolve(__dirname, '..');
  const projectName = path.basename(projectDir); // 'cleancontrol-fase-2'
  const baseBackupDir = 'C:\\copiaseg_clean_control';

  if (!fs.existsSync(baseBackupDir)) {
    fs.mkdirSync(baseBackupDir, { recursive: true });
  }

  const version = getLatestVersion(projectDir);

  // 1. Backup em C:\copiaseg_clean_control\Versoescleancontrol
  // Mantém exatamente os últimos 5 arquivos de versões (igual à pasta original Versoescleancontrol)
  const srcVersoesDir = path.join(projectDir, 'Versoescleancontrol');
  const targetVersoesDir = path.join(baseBackupDir, 'Versoescleancontrol');
  if (!fs.existsSync(targetVersoesDir)) {
    fs.mkdirSync(targetVersoesDir, { recursive: true });
  }

  // Garante também que a pasta original mantenha no máximo os últimos 5 instaladores
  const installersToKeep = pruneOldInstallers(srcVersoesDir, MAX_KEPT_INSTALLERS, '[Backup/Original]');

  // Copia o histórico de auditoria
  const histSrc = path.join(srcVersoesDir, 'Historicodeversoescleancontrol.txt');
  if (fs.existsSync(histSrc)) {
    fs.copyFileSync(histSrc, path.join(targetVersoesDir, 'Historicodeversoescleancontrol.txt'));
    console.log('[Backup] Historicodeversoescleancontrol.txt copiado para backup.');
  }

  // Sincroniza os últimos 5 instaladores para a pasta de backup (copia apenas os ausentes ou modificados)
  const keepSet = new Set(installersToKeep);
  for (const installerName of installersToKeep) {
    const srcPath = path.join(srcVersoesDir, installerName);
    const dstPath = path.join(targetVersoesDir, installerName);
    let shouldCopy = !fs.existsSync(dstPath);
    if (!shouldCopy) {
      try {
        const srcStat = fs.statSync(srcPath);
        const dstStat = fs.statSync(dstPath);
        shouldCopy = srcStat.size !== dstStat.size || Math.abs(srcStat.mtimeMs - dstStat.mtimeMs) > 2000;
      } catch (err) {
        shouldCopy = true;
      }
    }
    if (shouldCopy) {
      fs.copyFileSync(srcPath, dstPath);
      console.log(`[Backup] Instalador copiado para backup: ${installerName}`);
    }
  }

  // Remove instaladores excedentes/antigos da pasta de backup para manter apenas os últimos 5
  try {
    const backupFiles = fs.readdirSync(targetVersoesDir);
    for (const f of backupFiles) {
      if (f.startsWith('CleanControl-Setup-') && f.endsWith('.exe') && !keepSet.has(f)) {
        fs.unlinkSync(path.join(targetVersoesDir, f));
        console.log(`[Backup] Removida versão antiga do backup: ${f}`);
      }
    }
    pruneOldInstallers(targetVersoesDir, MAX_KEPT_INSTALLERS, '[Backup]');
  } catch (err) {
    console.error('[Backup] Erro ao limpar instaladores anteriores do backup:', err);
  }

  // 2. Backup da pasta principal do projeto (substituindo a existente, sem acumular pastas adicionais)
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const dia = pad(now.getDate());
  const mes = pad(now.getMonth() + 1);
  const ano = now.getFullYear();
  const hora = pad(now.getHours());
  const min = pad(now.getMinutes());
  const seg = pad(now.getSeconds());

  const newTimestampFolder = `${dia}-${mes}-${ano}_${hora}h${min}m${seg}s_v${version}`;
  const targetTimestampDir = path.join(baseBackupDir, newTimestampFolder);

  // Procura por pastas de backup de projeto anteriores para substituir
  const existingEntries = fs.readdirSync(baseBackupDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory() && dirent.name !== 'Versoescleancontrol');

  if (existingEntries.length > 0) {
    existingEntries.sort((a, b) => {
      const aStat = fs.statSync(path.join(baseBackupDir, a.name));
      const bStat = fs.statSync(path.join(baseBackupDir, b.name));
      return bStat.mtimeMs - aStat.mtimeMs;
    });

    const primaryToReuse = path.join(baseBackupDir, existingEntries[0].name);
    try {
      fs.renameSync(primaryToReuse, targetTimestampDir);
      console.log(`[Backup] Substituindo pasta existente [${existingEntries[0].name}] por [${newTimestampFolder}]`);
    } catch (err) {
      console.log(`[Backup] Criando nova estrutura atualizada para [${newTimestampFolder}]`);
    }

    // Remove eventuais pastas antigas secundárias para garantir que permaneça APENAS a versão mais recente
    for (let i = 1; i < existingEntries.length; i++) {
      const oldPath = path.join(baseBackupDir, existingEntries[i].name);
      try {
        fs.rmSync(oldPath, { recursive: true, force: true });
        console.log(`[Backup] Removido backup antigo residual: ${existingEntries[i].name}`);
      } catch (e) {}
    }
  }

  if (!fs.existsSync(targetTimestampDir)) {
    fs.mkdirSync(targetTimestampDir, { recursive: true });
  }

  const targetProjectDir = path.join(targetTimestampDir, projectName);
  if (!fs.existsSync(targetProjectDir)) {
    fs.mkdirSync(targetProjectDir, { recursive: true });
  }

  // Garante remoção de diretórios antigos de instaladores que possam ter ficado dentro do snapshot do projeto
  for (const excludedDir of ['dist-installer', 'release', 'Versoescleancontrol']) {
    const residualPath = path.join(targetProjectDir, excludedDir);
    if (fs.existsSync(residualPath)) {
      try {
        fs.rmSync(residualPath, { recursive: true, force: true });
        console.log(`[Backup] Removida pasta residual de instaladores do snapshot: ${excludedDir}`);
      } catch (err) {
        console.error(`[Backup] Erro ao remover pasta residual ${excludedDir}:`, err);
      }
    }
  }

  console.log(`[Backup] Versão detectada da última compilação: v${version}`);
  console.log(`[Backup] Atualizando/substituindo cópia de segurança em: ${targetProjectDir}`);

  // Executa robocopy com /MIR (Mirror) para espelhar a pasta principal e substituir a existente
  // Exclui pastas temporárias pesadas e diretórios de instaladores para não duplicar espaço
  const projectArgs = [
    projectDir,
    targetProjectDir,
    '/MIR',      // Espelha a árvore completa: substitui arquivos e remove obsoletos
    '/XD', 'dist-installer', 'release', 'Versoescleancontrol',
    '/R:1',
    '/W:1',
    '/MT:16',
    '/NFL',
    '/NDL',
    '/NJH',
    '/NJS'
  ];

  const result = spawnSync('robocopy', projectArgs, { stdio: 'inherit', shell: true });
  const exitCode = result.status;

  if (exitCode !== null && exitCode < 8) {
    console.log(`[Backup] Cópia de segurança substituída com sucesso!`);
    console.log(`[Backup] Pasta com versão, data e hora: ${targetTimestampDir}`);
    console.log(`[Backup] Pasta do projeto: ${targetProjectDir}`);
    return { success: true, path: targetProjectDir, version, timestampFolder: newTimestampFolder };
  } else {
    console.error(`[Backup] Robocopy finalizou com código de erro: ${exitCode}`);
    return { success: false, exitCode };
  }
}

if (require.main === module) {
  runBackup();
}

module.exports = {
  runBackup,
  getLatestVersion,
  MAX_KEPT_INSTALLERS,
  listInstallersNewestFirst,
  pruneOldInstallers,
};
