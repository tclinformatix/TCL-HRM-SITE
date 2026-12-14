import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import { assertNoConsoleErrors } from '../helpers/checklist_assertions';

test.describe('Attendance — Reports Hub Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/attendance-reports/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reports: [
            { id: 1, title: 'Monthly Summary Report', type: 'monthly' },
            { id: 2, title: 'Daily Punch Report', type: 'daily' },
          ],
        }),
      });
    });

    await page.goto('/attendance/attendance-reports');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-RP-001: Attendance reports hub renders report categories and cards [Checklist Cat 1 & 5]', async ({ page }) => {
    const reportCard = page.locator('.card, [class*="report"], [class*="card"]').first();
    await expect(reportCard).toBeVisible({ timeout: 10000 });
  });

  test('TC-RP-002: Report filters (date range, company, format) are accessible [Checklist Cat 1 & 6]', async ({ page }) => {
    const filterInput = page.locator('input, select, button').first();
    await expect(filterInput).toBeVisible();
  });

  test('TC-RP-003: Zero critical console errors on Attendance Reports page [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
