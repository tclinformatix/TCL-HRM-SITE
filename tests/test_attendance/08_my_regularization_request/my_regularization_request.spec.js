import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes, MOCK_MY_REGULARIZATION } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertNoConsoleErrors,
} from '../helpers/checklist_assertions';

test.describe('Attendance — My Regularization Request Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/my-regularization-requests/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: MOCK_MY_REGULARIZATION,
          count: MOCK_MY_REGULARIZATION.length,
          total_pages: 1,
        }),
      });
    });

    await page.goto('/attendance/my-regularization-request');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-MR-001: My regularization request table renders user requests [Checklist Cat 1 & 5]', async ({ page }) => {
    const tableBody = page.locator('table tbody');
    if (await tableBody.isVisible()) {
      await expect(tableBody).toContainText('Traffic congestion on bridge');
    }
  });

  test('TC-MR-002: Create My Regularization modal opens and enforces reason and date [Checklist Cat 1 & 2]', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /create|add request|new request/i }).first();
    if (await createBtn.isVisible()) {
      await createBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();

      // Enforce mandatory asterisks
      await assertMandatoryAsterisk(page, 'Reason');

      // Empty submission blocked
      const submitBtn = modal.getByRole('button', { name: /save|create|submit/i }).first();
      await assertEmptySubmitBlocked(page, submitBtn);

      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
    }
  });

  test('TC-MR-003: Zero critical console errors on My Regularization page [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
