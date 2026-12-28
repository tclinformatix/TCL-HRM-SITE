const { defineConfig, devices } = require('@playwright/test');
const { baseUrl, target, isLocal } = require('./tests/hrm-shared/network/targets');

require('./tests/hrm-shared/env-file').loadEnvFile(); // tests/hrm-system-tests/.env

// Specs that call the backend directly must use the same server as the screen.
if (process.env.E2E_TARGET) process.env.NEXT_PUBLIC_BACKEND_API_URL ||= target().backend;

module.exports = defineConfig({
  testDir: './tests',
  // the Python virtual environments hold Playwright's own sample specs
  testIgnore: ['**/.venv*/**', '**/node_modules/**'],
  timeout: 60000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  // Results are Markdown only: no screenshots, traces or other output files.
  reporter: [
    [process.env.PW_FULL_ERRORS ? 'list' : './tests/hrm-shared/reporting/line_reporter.js'], // one line per failure
    ['./tests/hrm-shared/reporting/md_reporter.js'],
  ],
  preserveOutput: 'never',
  use: {
    baseURL: baseUrl(), // E2E_TARGET=old|new|staging, see tests/hrm-shared/network/targets.js
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    // Authentication Setup Project
    {
      name: 'setup',
      testMatch: /hrm-ui-functional[\\/]auth\.setup\.js/,
    },
    // Screen Viewports / Ratios
    {
      name: 'Desktop-1920x1080',
      use: {
        viewport: { width: 1920, height: 1080 },
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'Laptop-1366x768',
      use: {
        viewport: { width: 1366, height: 768 },
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'Tablet-Landscape-1024x768',
      use: {
        viewport: { width: 1024, height: 768 },
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'Tablet-Portrait-768x1024',
      use: {
        viewport: { width: 768, height: 1024 },
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'Mobile-375x812',
      use: {
        viewport: { width: 375, height: 812 },
        isMobile: true,
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
    {
      name: 'Mobile-Large-414x896',
      use: {
        viewport: { width: 414, height: 896 },
        isMobile: true,
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
    },
  ],
  ...(process.env.SKIP_WEBSERVER === '1' || !isLocal(baseUrl()) // nothing to start for a remote server
    ? {}
    : {
        webServer: {
          command: 'npm run dev',
          url: process.env.E2E_BASE_URL || process.env.BASE_URL || 'http://localhost:3000',
          reuseExistingServer: true,
          timeout: 120 * 1000,
        },
      }),
});
