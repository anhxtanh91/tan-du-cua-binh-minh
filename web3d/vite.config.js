import { join } from 'node:path';
import { defineConfig } from 'vite';
import { packMap } from './tools/pack-map.mjs';
import { slim } from './tools/slim.mjs';

/** Bản dựng xong thì nén thêm cho người chơi tải nhanh: bản đồ trải sẵn mọi cảnh, ảnh sang WebP. */
const shrink = () => {
  let root, out;
  return {
    name: 'nén bản web', apply: 'build',
    configResolved(c) { root = c.root; out = join(c.root, c.build.outDir); if (c.build.outDir.startsWith('/')) out = c.build.outDir; },
    closeBundle: { sequential: true, async handler() { await Promise.all([packMap(root, out), slim(out)]); } },
  };
};

// base './': bản dựng chạy được ở bất kỳ thư mục con nào (GitHub Pages /three/, thư mục cục bộ).
export default defineConfig({
  base: './',
  define: { __ASSET_VER__: JSON.stringify(Date.now().toString(36)) },
  plugins: [shrink()],
  worker: { format: 'es' },
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rollupOptions: { input: { main: 'index.html', city: 'city.html', dawnlight: 'dawnlight.html', sylvalen: 'sylvalen.html', aurelia: 'aurelia.html', bengio: 'bengio.html' } } },
});
