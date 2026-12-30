const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

async function buildElectron() {
  const outDir = path.resolve(__dirname, '../dist-electron');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }

  console.log('[CleanControl] Bundling Electron main process...');
  await esbuild.build({
    entryPoints: [path.resolve(__dirname, '../electron/main.cjs')],
    bundle: true,
    platform: 'node',
    target: 'node20',
    external: ['electron'],
    outfile: path.join(outDir, 'main.cjs')
  });

  fs.copyFileSync(
    path.resolve(__dirname, '../electron/preload.cjs'),
    path.join(outDir, 'preload.cjs')
  );

  console.log('[CleanControl] Successfully built dist-electron/main.cjs and dist-electron/preload.cjs');
}

buildElectron().catch((err) => {
  console.error('[CleanControl] Build error:', err);
  process.exit(1);
});
