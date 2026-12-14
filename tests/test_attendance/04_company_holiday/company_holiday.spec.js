import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes, MOCK_HOLIDAYS } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertNoConsoleErrors,
} from '../helpers/checklist_assertions';

test.describe('Attendance — Company Holiday Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/holiday-record/**/company-holidays/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: MOCK_HOLIDAYS,
          count: MOCK_HOLIDAYS.length,
          total_pages: 1,
        }),
      });
    });

    await page.goto('/attendance/holiday');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-CH-001: Company holiday table renders existing holidays [Checklist Cat 1 & 5]', async ({ page }) => {
    const tableBody = page.locator('table tbody');
    if (await tableBody.isVisible()) {
      await expect(tableBody).toContainText('Victory Day');
    }
  });

  test('TC-CH-002: Create Company Holiday modal opens and validates required fields [Checklist Cat 1 & 2]', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /create|add holiday|new holiday/i }).first();
    if (await createBtn.isVisible()) {
      await createBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();

      // Enforce mandatory asterisks
      await assertMandatoryAsterisk(page, 'Holiday Name');

      // Empty submission blocked
      const submitBtn = modal.getByRole('button', { name: /save|create|submit/i }).first();
      await assertEmptySubmitBlocked(page, submitBtn);

      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
    }
  });

  test('TC-CH-003: Zero critical console errors on Holiday page [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
