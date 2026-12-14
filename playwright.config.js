const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [
    ['list'],
    ['json', { outputFile: 'tests/test_attendance/playwright-results.json' }],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['./tests/helpers/timewise_playwright_reporter.js']
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    // Authentication Setup Project
    {
      name: 'setup',
      testMatch: /.*\.setup\.js/,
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
  ...(process.env.SKIP_WEBSERVER === '1'
    ? {}
    : {
        webServer: {
          command: 'npm run dev',
          url: process.env.BASE_URL || 'http://localhost:3000',
          reuseExistingServer: true,
          timeout: 120 * 1000,
        },
      }),
});
