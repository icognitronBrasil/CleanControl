import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/CleanControl/',
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY || ""),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      outDir: 'dist',
      assetsDir: 'static',
      emptyOutDir: true,
    },
    server: {
      watch: {
        ignored: ['**/dist-installer/**', '**/release/**', '**/dist-electron/**', '**/build/**', '**/Versoescleancontrol/**']
      },
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
