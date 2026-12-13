import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Writes the list of built files into the service worker, so the app opens without a connection. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = ['/index.html', '/manifest.webmanifest', '/icon-192.png',
        ...Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.woff')).map((f) => `/${f}`)];
      const source = readFileSync('sw.js', 'utf8');
      const version = createHash('sha1').update(source + files.join()).digest('hex').slice(0, 8);
      this.emitFile({
        type: 'asset', fileName: 'sw.js',
        source: `const VERSION = '${version}';\nconst FILES = ${JSON.stringify(files)};\n${source}`,
      });
    },
  };
}

// The app and the API share an address, here and in production, so the sign-in cookie just works.
const proxy = { '/api': { target: process.env.API_TARGET || 'http://localhost:8085', changeOrigin: false } };

export default defineConfig({
  plugins: [react(), serviceWorker()],
  server: { proxy },
  preview: { proxy },
});
