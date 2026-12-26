import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The end-to-end tests set these so that they never share a port with the running app.
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT ?? 8000);

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: webPort,
    strictPort: true,
    // On Windows, watching this folder stops the tests from recreating it while the app runs.
    watch: { ignored: ['**/coverage/**'] },
    // changeOrigin stays false so that the backend sees, and checks, the host the browser asked for.
    proxy: { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false } },
  },
  build: { chunkSizeWarningLimit: 1500 },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    testTimeout: 20000,
    // Started from `e:\` rather than `E:\`, Windows makes Node load Vitest twice, and jest-dom would
    // add its matchers to the wrong copy. Inlined, it gets the one the tests use.
    server: { deps: { inline: ['@testing-library/jest-dom'] } },
    coverage: {
      // Every source file counts, including those no test loads.
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test-*.{ts,tsx}'],
      reporter: ['text'],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
