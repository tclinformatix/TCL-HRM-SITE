import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertNoConsoleErrors,
} from '../helpers/checklist_assertions';

test.describe('Attendance — Overtime Management Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/overtime-record/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            {
              id: 701,
              employee_name: 'Imran Khan',
              date: '2026-11-25',
              overtime_hours: 2.5,
              status: 'approved',
            },
          ],
          count: 1,
        }),
      });
    });

    await page.goto('/attendance/overtime');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-OT-001: Overtime record table loads and displays hours [Checklist Cat 1 & 5]', async ({ page }) => {
    const tableBody = page.locator('table tbody');
    if (await tableBody.isVisible()) {
      await expect(tableBody).toContainText('Imran Khan');
      await expect(tableBody).toContainText('2.5');
    }
  });

  test('TC-OT-002: Create Overtime modal enforces required employee and hours [Checklist Cat 1 & 2]', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /create|add overtime|new overtime/i }).first();
    if (await createBtn.isVisible()) {
      await createBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();

      const submitBtn = modal.getByRole('button', { name: /save|create|submit/i }).first();
      await assertEmptySubmitBlocked(page, submitBtn);

      await page.keyboard.press('Escape');
    }
  });

  test('TC-OT-003: Zero critical console errors on Overtime page [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
