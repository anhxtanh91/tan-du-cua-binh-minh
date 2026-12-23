import { defineConfig } from 'vite';

// base './': bản dựng chạy được ở bất kỳ thư mục con nào (GitHub Pages /three/, thư mục cục bộ).
export default defineConfig({
  base: './',
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
