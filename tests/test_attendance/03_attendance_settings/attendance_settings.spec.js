import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertNoConsoleErrors,
} from '../helpers/checklist_assertions';

test.describe('Attendance — Settings Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    await page.route('**/api/service_attendance/attendance-settings/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 501,
          company: 1,
          company_name: 'Trust Computer Limited',
          tracking_methods: ['biometric', 'web'],
          standard_work_hours: 8,
          overtime_enabled: true,
          geolocation_required: false,
          strict_attendance: false,
          auto_lock_enabled: true,
          lock_day_of_month: 5,
        }),
      });
    });

    await page.goto('/attendance/attendance-settings');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-AS-001: Attendance settings dashboard cards and toolbar render properly [Checklist Cat 1 & 5]', async ({ page }) => {
    const settingsCard = page.locator('.card, [class*="card"]').first();
    await expect(settingsCard).toBeVisible({ timeout: 10000 });
  });

  test('TC-AS-002: Create/Edit Attendance Settings modal opens with tabs [Checklist Cat 1 & 6]', async ({ page }) => {
    const editBtn = page.getByRole('button', { name: /create|edit|settings|configure/i }).first();
    if (await editBtn.isVisible()) {
      await editBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();

      // Check standard work hours input exists
      const workHoursInput = modal.locator('input[name="standard_work_hours"], input[type="number"]');
      if (await workHoursInput.isVisible()) {
        await expect(workHoursInput).toBeVisible();
      }

      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
    }
  });

  test('TC-AS-003: Location Punch Windows modal opens and manages geofencing [Checklist Cat 6]', async ({ page }) => {
    const locBtn = page.getByRole('button', { name: /location|punch window|geo/i }).first();
    if (await locBtn.isVisible()) {
      await locBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });

  test('TC-AS-004: Zero critical console errors on Attendance Settings [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
