import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/FilloutFormAiAssisted.js'),
      name: 'FilloutFormAiAssisted',
      fileName: 'fillout-form-ai-assisted',
      formats: ['es', 'umd'],
    },
    rollupOptions: {
      external: [],
      output: {
        globals: {},
      },
    },
    sourcemap: true,
    minify: 'esbuild',
  },
  server: {
    open: '/demo/index.html',
  },
});
