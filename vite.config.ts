import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';

function sinaliaOfflineSwPlugin(): Plugin {
  return {
    name: 'sinalia-offline-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve('dist');
      const swPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swPath)) return;

      const assetUrls: string[] = [];
      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir).sort()) {
          if (/\.(js|css|svg|png|woff2?)$/i.test(file)) {
            assetUrls.push(`/assets/${file}`);
          }
        }
      }

      const hash = crypto
        .createHash('sha256')
        .update(assetUrls.join('|') || Date.now().toString())
        .digest('hex')
        .slice(0, 10);

      const rawSw = fs.readFileSync(swPath, 'utf-8');
      const stampedSw = rawSw
        .replace('__SINALIA_CACHE_VERSION__', `sinalia-pwa-v1-${hash}`)
        .replace(
          '/* __SINALIA_BUILD_ASSETS__ */',
          assetUrls.map((u) => `'${u}'`).join(',\n  '),
        );

      fs.writeFileSync(swPath, stampedSw, 'utf-8');
    },
  };
}

export default defineConfig({
  plugins: [react(), sinaliaOfflineSwPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
