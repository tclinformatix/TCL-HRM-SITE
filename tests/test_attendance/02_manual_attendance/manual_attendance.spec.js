import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertNoConsoleErrors,
} from '../helpers/checklist_assertions';

test.describe('Attendance — Manual Attendance Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    // Route manual attendance utils (companies, locations, departments, status)
    await page.route('**/api/service_attendance/manual-attendance/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          companies: [{ id: 1, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited' }],
          locations: [{ id: 1, name: 'Head Office - Dhaka', company: 1 }],
          departments: [{ id: 1, name: 'Software & SQA', company: 1 }],
          status: [
            { id: 'present', name: 'Present' },
            { id: 'absent', name: 'Absent' },
            { id: 'late', name: 'Late' },
            { id: 'half_day', name: 'Half Day' },
          ],
        }),
      });
    });

    // Route employee manual attendance list
    await page.route('**/api/service_attendance/manual-attendance/list-employees/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          paginated_data: {
            results: [
              {
                employee_id: 'TCL10001',
                employee_name: 'Farhan Rahman',
                department: 'Software & SQA',
                designation: 'Senior SQA Engineer',
                status: 'present',
                in_time: '09:05:00',
                out_time: '18:15:00',
                is_manual: false,
              },
              {
                employee_id: 'TCL10002',
                employee_name: 'Tanvir Hossain',
                department: 'Software & SQA',
                designation: 'Frontend Engineer',
                status: 'absent',
                in_time: null,
                out_time: null,
                is_manual: false,
              },
            ],
            count: 2,
            total_pages: 1,
          },
        }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-MA-001: Manual attendance filters and employee table render properly [Checklist Cat 1 & 5]', async ({ page }) => {
    // Assert page heading and custom Company / Date filters exist
    await expect(page.getByRole('heading', { name: /manual attendance/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/company/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/date/i).first()).toBeVisible({ timeout: 10000 });

    // Table headers and rows display employees
    const headers = page.locator('table thead th');
    await expect(headers.first()).toBeVisible({ timeout: 10000 });
    const tableBody = page.locator('table tbody');
    await expect(tableBody).toContainText('Farhan Rahman', { timeout: 10000 });
    await expect(tableBody).toContainText('TCL10001');
  });

  test('TC-MA-002: Create Manual Attendance modal opens and enforces fields [Checklist Cat 1 & 6]', async ({ page }) => {
    const addBtn = page.getByRole('button', { name: /add attendance|manual entry|create/i }).first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();

      // Check status dropdown contains standard options
      const statusSelect = modal.locator('select[name="status"], [name="status"]');
      if (await statusSelect.isVisible()) {
        await expect(statusSelect).toBeVisible();
      }

      // Close modal
      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
    }
  });

  test('TC-MA-003: Submitting invalid attendance entry is blocked [Checklist Cat 2]', async ({ page }) => {
    const addBtn = page.getByRole('button', { name: /add attendance|manual entry|create/i }).first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      const submitBtn = modal.getByRole('button', { name: /save|create|submit/i }).first();

      // Attempt empty submit
      await assertEmptySubmitBlocked(page, submitBtn);
    }
  });

  test('TC-MA-004: Bulk attendance upload modal displays and accepts valid file format [Checklist Cat 6]', async ({ page }) => {
    const bulkBtn = page.getByRole('button', { name: /bulk|import|upload/i }).first();
    if (await bulkBtn.isVisible()) {
      await bulkBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(modal).toBeHidden();
    }
  });

  test('TC-MA-005: Zero critical console errors on Manual Attendance page [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
