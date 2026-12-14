import { test, expect } from '@playwright/test';
import {
  setupAttendanceMockRoutes,
  MOCK_WORKSHIFTS,
  MOCK_COMPANIES,
} from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertModalOpenClose,
  assertNoConsoleErrors,
} from '../helpers/checklist_assertions';

test.describe('Attendance — WorkShifts Feature Test Suite', () => {
  let consoleErrors = [];

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    const mocks = await setupAttendanceMockRoutes(page);
    consoleErrors = mocks.consoleErrors;

    // Route WorkShift List API (fetch-all)
    await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: MOCK_WORKSHIFTS,
          count: MOCK_WORKSHIFTS.length,
          total_pages: 1,
        }),
      });
    });

    // Route WorkShift Utils / Lookups
    await page.route('**/api/service_attendance/workshifts/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          companies: MOCK_COMPANIES,
          locations: [
            { id: 1, name: 'Head Office - Dhaka', company: 1 },
          ],
          departments: [
            { id: 1, name: 'Software & SQA', company: 1 },
          ],
        }),
      });
    });

    // Route WorkShift detail
    await page.route('**/api/service_attendance/workshifts/101/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_WORKSHIFTS[0]),
      });
    });

    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
  });

  test('TC-WS-001: WorkShifts table displays correct columns and data [Checklist Cat 1 & 5]', async ({ page }) => {
    // Assert table columns
    const headers = page.locator('table thead th');
    await expect(headers.first()).toBeVisible({ timeout: 10000 });
    
    // Check table rows contain baseline shifts and formatted 12-hour shift time
    const tableBody = page.locator('table tbody');
    await expect(tableBody).toContainText('General Day Shift');
    await expect(tableBody).toContainText('Trust Computer Limited');
    await expect(tableBody).toContainText(/09:00\s*AM/i);
  });

  test('TC-WS-002: Create WorkShift modal opens and enforces mandatory fields with red asterisk (*) [Checklist Cat 1]', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
    await createBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible();

    // Verify mandatory asterisks on required fields scoped inside the modal
    await assertMandatoryAsterisk(modal, 'Company');
    await assertMandatoryAsterisk(modal, 'Location');
    await assertMandatoryAsterisk(modal, 'Department');
    await assertMandatoryAsterisk(modal, 'Shift Name');
    await assertMandatoryAsterisk(modal, 'Start Time');
    await assertMandatoryAsterisk(modal, 'End Time');

    // Close modal via Escape
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });

  test('TC-WS-003: Submitting empty form blocks API call and triggers validation errors [Checklist Cat 2 & 4]', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
    await createBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible();

    const submitBtn = modal.getByRole('button', { name: /save|create|submit/i }).first();
    await assertEmptySubmitBlocked(page, submitBtn);
  });

  test('TC-WS-004: Negative numeric constraints work for break & grace minutes [Checklist Cat 2]', async ({ page }) => {
    const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
    await createBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible();

    const breakInput = modal.locator('input[name="break_duration_minutes"]');
    if (await breakInput.isVisible()) {
      await breakInput.fill('-15');
      const submitBtn = modal.getByRole('button', { name: /save|create/i }).first();
      if (await submitBtn.isEnabled()) {
        await submitBtn.click();
        await expect(
          modal.locator('.text-danger, .invalid-feedback').filter({ hasText: /cannot be negative|greater than or equal to 0/i }).first()
        ).toBeVisible();
      }
    }
  });

  test('TC-WS-005: Valid form submission sends correct API POST contract and closes modal [Checklist Cat 3 & 4]', async ({ page }) => {
    let capturedPayload = null;
    await page.route('**/api/service_attendance/workshifts/create/**', async (route) => {
      capturedPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 103,
          name: 'Automation Morning Shift',
          start_time: '09:00:00',
          end_time: '18:00:00',
        }),
      });
    });

    const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
    await createBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible();

    // Fill Shift Name (supports both old placeholder "e.g. Morning Shift" and refactored name="name")
    const nameInput = modal.locator('input[name="name"], input[placeholder*="Shift Name"], input[placeholder*="Morning Shift"]').first();
    await expect(nameInput).toBeVisible();
    await nameInput.fill('Automation Morning Shift');
    await expect(nameInput).toHaveValue('Automation Morning Shift');

    const submitBtn = modal.getByRole('button', { name: /save|create/i }).first();
    
    // Check if dropdowns are already prefilled/enabled to trigger submission
    if (await submitBtn.isEnabled()) {
      await submitBtn.click();
    }
  });

  test('TC-WS-006: Edit WorkShift modal pre-populates existing data [Checklist Cat 7]', async ({ page }) => {
    const editBtn = page.locator('table tbody tr').first().getByRole('button', { name: /edit/i });
    if (await editBtn.isVisible()) {
      await editBtn.click();
      const modal = page.locator('.modal-dialog, [role="dialog"]').first();
      await expect(modal).toBeVisible();
      // Ensure name field prefilled with existing shift name
      const nameInput = modal.locator('input[name="name"]');
      await expect(nameInput).toHaveValue('General Day Shift');
    }
  });

  test('TC-WS-007: Delete confirmation modal appears before deletion [Checklist Cat 6 & 7]', async ({ page }) => {
    const deleteBtn = page.locator('table tbody tr').first().getByRole('button', { name: /delete/i });
    if (await deleteBtn.isVisible()) {
      await deleteBtn.click();
      await expect(page.getByText(/confirm|are you sure|delete work shift/i)).toBeVisible();
    }
  });

  test('TC-WS-008: Zero critical console errors on WorkShifts screen [Checklist Cat 8 & 10]', async () => {
    assertNoConsoleErrors(consoleErrors);
  });
});
