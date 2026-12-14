import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import { assertNoConsoleErrors } from '../helpers/checklist_assertions';

test.describe('Attendance — Record Attendance Dashboard & Reports Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/attendance-record/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          summary: {
            total_employees: 150,
            present: 138,
            absent: 8,
            late: 4,
          },
          results: [],
        }),
      });
    });

    await page.goto('/attendance/record-attendance');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-RA-001: Record attendance filters and analytics widgets render [Checklist Cat 1 & 5]', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /attendance records/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/filters/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('input[type="date"], input[type="text"], [role="textbox"]').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /analytics/i }).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-RA-002: Export modals open cleanly without error [Checklist Cat 6]', async ({ page }) => {
    const exportBtn = page.getByRole('button', { name: /export|report|download/i }).first();
    if (await exportBtn.isVisible()) {
      await exportBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });

  test('TC-RA-003: Zero critical console errors on Record Attendance [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
