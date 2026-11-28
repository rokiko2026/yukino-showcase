import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Syncs the production Vite bundle from dist/ into the repository root
 * (index.html + assets/) so Cloudflare Pages static root deployment works
 * directly without requiring a remote build command, while keeping
 * vite-entry.html intact for `npm run dev` and future `npm run build`.
 */
function syncStaticRootPlugin(): Plugin {
  return {
    name: 'sync-static-root',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/vite-entry.html';
        }
        next();
      });
    },
    closeBundle() {
      const rootDir = process.cwd();
      const distDir = path.join(rootDir, 'dist');
      const builtEntry = path.join(distDir, 'vite-entry.html');
      if (!fs.existsSync(builtEntry)) return;

      const html = fs.readFileSync(builtEntry, 'utf-8');
      fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf-8');
      fs.writeFileSync(path.join(rootDir, 'index.html'), html, 'utf-8');

      const distAssets = path.join(distDir, 'assets');
      const rootAssets = path.join(rootDir, 'assets');
      if (fs.existsSync(rootAssets)) {
        fs.rmSync(rootAssets, { recursive: true, force: true });
      }
      if (fs.existsSync(distAssets)) {
        fs.cpSync(distAssets, rootAssets, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), syncStaticRootPlugin()],
  build: {
    rollupOptions: {
      input: 'vite-entry.html',
    },
  },
  server: {
    port: 5173,
  },
});
