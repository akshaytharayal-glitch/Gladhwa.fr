import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// `--mode web` builds the website (web.html) into dist-web; the default
// build is the desktop renderer.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // Empty string base means relative paths in built HTML, needed for Electron file:// loading
  base: '',
  build: {
    outDir: mode === 'web' ? 'dist-web' : 'dist',
    ...(mode === 'web' && { rollupOptions: { input: path.resolve(__dirname, 'web.html') } }),
  },
}));
