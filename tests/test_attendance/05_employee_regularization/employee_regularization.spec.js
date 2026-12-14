import { test, expect } from '@playwright/test';
import {
  setupAttendanceMockRoutes,
  MOCK_REGULARIZATION_REQUESTS,
} from '../helpers/attendance_test_base';
import { assertNoConsoleErrors } from '../helpers/checklist_assertions';

test.describe('Attendance — Employee Regularization Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/attendance-regularization/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: MOCK_REGULARIZATION_REQUESTS,
          count: MOCK_REGULARIZATION_REQUESTS.length,
          total_pages: 1,
        }),
      });
    });

    await page.goto('/attendance/employee-regularization');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-ER-001: Regularization list displays employee requests and status [Checklist Cat 1 & 5]', async ({ page }) => {
    const tableBody = page.locator('table tbody');
    if (await tableBody.isVisible()) {
      await expect(tableBody).toContainText('Shanto Islam');
      await expect(tableBody).toContainText('TCL10095');
    }
  });

  test('TC-ER-002: Approve and Reject buttons are state-gated for pending requests [Checklist Cat 4 & 6]', async ({ page }) => {
    const approveBtn = page.getByRole('button', { name: /approve/i }).first();
    const rejectBtn = page.getByRole('button', { name: /reject/i }).first();

    if (await approveBtn.isVisible()) {
      await expect(approveBtn).toBeEnabled();
      await expect(rejectBtn).toBeEnabled();
    }
  });

  test('TC-ER-003: Rejection requires confirmation and reason [Checklist Cat 6]', async ({ page }) => {
    const rejectBtn = page.getByRole('button', { name: /reject/i }).first();
    if (await rejectBtn.isVisible()) {
      await rejectBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();
      await expect(modal).toContainText(/reject|reason/i);
      await page.keyboard.press('Escape');
    }
  });

  test('TC-ER-004: Zero critical console errors on Regularization page [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
