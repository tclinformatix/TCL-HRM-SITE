const fs = require('fs');
const path = require('path');

/**
 * Ensures the target screenshot directory exists and captures a clean screenshot
 * @param {import('@playwright/test').Page} page
 * @param {Object} testInfo Playwright testInfo object
 * @param {string} featureName Subdirectory name under accounting, e.g. "bank-management"
 * @param {string} [suffix=""] Suffix or state name, e.g. "banks-tab" or "detail-view"
 */
async function captureAccountingScreenshot(page, testInfo, featureName, suffix = '') {
  const baseDir = path.join(process.cwd(), 'test-screenshots', 'accounting', featureName);
  if (!fs.existsSync(baseDir)) {
    fs.mkdirSync(baseDir, { recursive: true });
  }

  // Settle helper - wait for loading spinners / skeleton / text to stabilize
  try {
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000);

    // Wait for common loading spinners to disappear if present
    const spinner = page.locator('.spinner-border, .loading-spinner, text="Checking permissions...", text="Loading..."').first();
    if (await spinner.isVisible({ timeout: 1500 }).catch(() => false)) {
      await spinner.waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
    }
  } catch (e) {
    // Continue if timeout
  }

  // Small delay for CSS transitions and animations
  await page.waitForTimeout(1000);

  const projectName = testInfo.project.name || 'default';
  const fileName = suffix 
    ? `${suffix}_[${projectName}].png` 
    : `overview_[${projectName}].png`;

  const screenshotPath = path.join(baseDir, fileName);

  await page.screenshot({
    path: screenshotPath,
    fullPage: true,
  });

  console.log(`[Screenshot Saved] -> ${screenshotPath}`);
  return screenshotPath;
}

/**
 * Navigates safely to a route and waits for basic load
 */
async function navigateAndSettle(page, url) {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  } catch (err) {
    console.warn(`Initial navigation warning for ${url}:`, err.message);
  }
  await page.waitForTimeout(1500);
}

module.exports = {
  captureAccountingScreenshot,
  navigateAndSettle,
};
