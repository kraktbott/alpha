import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Writes sw.js with the exact list of built files, so the game is playable offline after one visit. */
function offline(): Plugin {
  return {
    name: 'offline-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      // Phones use woff2; the older .woff copies are never fetched, so don't precache them.
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.endsWith('.woff') && f !== 'index.html');
      const extra = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
      const hash = createHash('sha256');
      for (const f of files.sort()) {
        const b = bundle[f]!;
        hash.update(f).update(b.type === 'chunk' ? b.code : b.source);
      }
      hash.update(readFileSync('index.html'));
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(['./', ...files, ...extra]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// Relative base: works on a GitHub project site whatever the repo is called.
export default defineConfig({
  base: './',
  plugins: [offline()],
  define: { __BUILD__: JSON.stringify((process.env.GITHUB_SHA ?? 'dev').slice(0, 7)) },
  build: {
    target: ['es2021', 'safari15', 'chrome100'],
    chunkSizeWarningLimit: 2000,
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'phaser', test: /node_modules[\\/]phaser/ }] } },
    },
  },
});
