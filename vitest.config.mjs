import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // JSX in `.js`/`.jsx` files, the way Next compiles it (no React import).
  esbuild: {
    jsx: 'automatic',
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
    exclude: [],
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.js'],
    // `tests/` holds the Playwright specs, which Vitest cannot run.
    include: ['src/**/*.test.{js,jsx}'],
  },
})
