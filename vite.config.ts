/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    // Web tests only: mobile/ has its own node:test suite (npm test there)
    // and backend/ its Django suite; vitest must not collect either.
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', 'mobile/**', 'backend/**', 'dist/**'],
  },
});
