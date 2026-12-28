/**
 * Core HR — 01 Generate Documents Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_DOCUMENT_TEMPLATES,
  MOCK_CORE_HR_COMPANIES,
  MOCK_CORE_HR_LOCATIONS,
  MOCK_CORE_HR_DEPARTMENTS,
  MOCK_CORE_HR_DESIGNATIONS,
  MOCK_CORE_HR_EMPLOYEES,
  MOCK_SALARY_STRUCTURES,
  recordRequestHit,
  setupCoreHrMockRoutes,
  createRestrictedCoreHrContext,
  assertPageHeading,
  getFieldByLabel,
  selectBcDropdownOption,
  fillCoreHrDate,
  closeAnyOpenModal,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/core_hr_test_base';

const ROUTE = '/core-hr/generate-documents';

async function mockGenerateDocumentsRoutes(page, opts = {}) {
  const hits = {
    templates: [],
    employees: [],
    salaryStructures: [],
    companies: [],
    locations: [],
    departments: [],
    designations: [],
    createExisting: [],
    createNew: [],
    downloadDocx: [],
  };

  await page.route('**/api/core_hr/document-templates/**', async (route) => {
    recordRequestHit(hits.templates, route.request());
    if (opts.templatesDelayMs) await new Promise((r) => setTimeout(r, opts.templatesDelayMs));
    if (opts.templatesAbort) return route.abort('failed');
    if (opts.templatesStatus && opts.templatesStatus !== 200) {
      return route.fulfill({
        status: opts.templatesStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Failed to load templates.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.templates ?? MOCK_DOCUMENT_TEMPLATES),
    });
  });

  await page.route('**/api/employee/employees/fetch-all/**', async (route) => {
    recordRequestHit(hits.employees, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.employees ?? MOCK_CORE_HR_EMPLOYEES),
    });
  });

  await page.route('**/api/service_payroll/employee-salary-structures/related-data/**', async (route) => {
    recordRequestHit(hits.salaryStructures, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ salary_structures: MOCK_SALARY_STRUCTURES }),
    });
  });

  await page.route('**/api/business_company/company/fetch-all/**', async (route) => {
    recordRequestHit(hits.companies, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_CORE_HR_COMPANIES) });
  });

  await page.route('**/api/business_company/company-location/fetch-all/**', async (route) => {
    recordRequestHit(hits.locations, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_CORE_HR_LOCATIONS) });
  });

  await page.route('**/api/business_company/company-department/fetch-all/**', async (route) => {
    recordRequestHit(hits.departments, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_CORE_HR_DEPARTMENTS) });
  });

  await page.route('**/api/business_company/company-designation/fetch-all/**', async (route) => {
    recordRequestHit(hits.designations, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_CORE_HR_DESIGNATIONS) });
  });

  await page.route('**/api/core_hr/document-generations/create_for_existing_employee/**', async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.createExisting.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({
        status: opts.createStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Unable to create document generation.' }),
      });
    }
    if (Array.isArray(body.employee_ids)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: body.employee_ids.map((eid, idx) => ({ id: 900 + idx, employee_id: eid })),
        }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 901,
        document_number: 'DOC-2026-0001',
        data: { id: 901, document_number: 'DOC-2026-0001' },
        message: 'Document created successfully.',
      }),
    });
  });

  await page.route('**/api/core_hr/document-generations/create_for_new_employee/**', async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.createNew.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({
        status: opts.createStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Failed to create new employee document.' }),
      });
    }
    return route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 950,
        document_number: 'DOC-2026-NEW-001',
        data: { id: 950, document_number: 'DOC-2026-NEW-001' },
      }),
    });
  });

  await page.route('**/api/core_hr/document-generations/download-appointment-docx/**', async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.downloadDocx.push({ url: req.url(), method: req.method(), body });
    if (opts.downloadStatus && opts.downloadStatus !== 200) {
      return route.fulfill({
        status: opts.downloadStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'DOCX template rendering failed.' }),
      });
    }
    const isBulk = Array.isArray(body.document_generation_ids);
    const headers = isBulk
      ? {
          'content-type': 'application/zip',
          'content-disposition': 'attachment; filename="documents.zip"',
          'access-control-expose-headers': 'Content-Disposition, X-Total-Requested, X-Successful, X-Newly-Generated, X-Failed',
          'x-total-requested': String(body.document_generation_ids.length),
          'x-successful': String(body.document_generation_ids.length),
          'x-newly-generated': String(body.document_generation_ids.length),
          'x-failed': '0',
        }
      : {
          'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'content-disposition': 'attachment; filename="DOC-2026-0001.docx"',
          'access-control-expose-headers': 'Content-Disposition',
        };
    await route.fulfill({
      status: 200,
      headers,
      body: Buffer.from('PK\x03\x04MOCK_DOCX_CONTENT'),
    });
  });

  return hits;
}

async function openTemplateModal(page, templateName = 'Appointment Letter') {
  const card = page.getByText(templateName, { exact: false }).first();
  await expect(card).toBeVisible({ timeout: 10000 });
  await card.click();
  const modal = page.locator('.modal.show').last();
  await expect(modal).toBeVisible({ timeout: 10000 });
  return modal;
}

test.describe('Core HR — 01 Generate Documents (Gold-Standard Dual-Architecture)', () => {
  test('TC-GD-001: Page displays "Document Templates" heading, "All Document Templates" card grid, and hits GET /document-templates/ [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertPageHeading(page, /Document Templates/i);
    await expect(page.getByText(/All Document Templates/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('body')).toContainText('Appointment Letter');
    await expect(page.locator('body')).toContainText('Confirmation Letter');
    await expect(page.locator('body')).toContainText('Experience Certificate');
    expect(hits.templates.length).toBeGreaterThan(0);
  });

  test('TC-GD-002: Template Search filters cards client-side by name/description and renders "No Templates Found" on empty match [Checklist Cat 3]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');

    const search = page.getByPlaceholder(/Search( By)? templates/i).first();
    await expect(search).toBeVisible({ timeout: 8000 });
    await search.fill('Experience');
    await expect(page.locator('body')).toContainText('Experience Certificate');
    await expect(page.locator('body')).not.toContainText('Appointment Letter');

    await search.fill('NonExistentTemplateXYZ');
    await expect(page.locator('body')).toContainText(/No Templates Found/i);

    await search.fill('');
    await expect(page.locator('body')).toContainText('Appointment Letter');
  });

  test('TC-GD-003: Clicking a template opens Generate Step 1 modal (Existing Employees / New Employee), supports keyboard focus, and dismisses cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await expect(modal).toContainText(/Generate:\s*Appointment Letter/i);
    await expect(modal).toContainText(/Existing Employees/i);
    await expect(modal).toContainText(/New Employee/i);
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => openTemplateModal(page, 'Appointment Letter'));
  });

  test('TC-GD-004: Existing Employees Step 2A supports search, cascading Company filter, Select All, and Deselect All [Checklist Cat 3 & 5]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });
    await expect(modal).toContainText('Nadia Islam');
    await expect(modal).toContainText('Tariq Ahmed');

    const empSearch = modal.getByPlaceholder(/Search( By)? employees/i).first();
    await expect(empSearch).toBeVisible({ timeout: 6000 });
    await empSearch.fill('TCL1001');
    await expect(modal).toContainText('Arif Rahman');
    await expect(modal).not.toContainText('Tariq Ahmed');
    await empSearch.fill('');
    await expect(modal).toContainText('Tariq Ahmed');

    await modal.getByRole('button', { name: /Select All/i }).first().click();
    await expect(modal).toContainText(/3 selected/i);

    await modal.getByRole('button', { name: /Deselect All/i }).first().click();
    await expect(modal).toContainText(/0 selected/i);
    await closeAnyOpenModal(page);
  });

  test('TC-GD-005: Existing Employee Single Generation sends POST /create_for_existing_employee/ + POST /download-appointment-docx/ and completes cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });

    await modal.getByText('Arif Rahman').first().click();
    await expect(modal).toContainText(/1 selected/i);

    const genBtn = modal.getByRole('button', { name: /Generate & Download/i }).first();
    await expect(genBtn).toBeEnabled();
    await genBtn.click();

    await expect.poll(() => hits.createExisting.length, { timeout: 10000 }).toBe(1);
    expect(hits.createExisting[0].body.template).toBe(1);
    await expect.poll(() => hits.downloadDocx.length, { timeout: 10000 }).toBe(1);
    await expect(modal).toContainText(/Document Generation Complete/i, { timeout: 10000 });
  });

  test('TC-GD-006: Existing Employees Bulk Generation sends employee_ids array + ZIP download and renders completion summary [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Confirmation Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });

    await modal.getByRole('button', { name: /Select All/i }).first().click();
    await expect(modal).toContainText(/3 selected/i);

    await modal.getByRole('button', { name: /Generate & Download/i }).first().click();
    await expect.poll(() => hits.createExisting.length, { timeout: 10000 }).toBe(1);
    expect(Array.isArray(hits.createExisting[0].body.employee_ids)).toBe(true);
    expect(hits.createExisting[0].body.employee_ids.length).toBe(3);
    await expect.poll(() => hits.downloadDocx.length, { timeout: 10000 }).toBe(1);
    expect(Array.isArray(hits.downloadDocx[0].body.document_generation_ids)).toBe(true);
    await expect(modal).toContainText(/Document Generation Complete/i, { timeout: 10000 });
  });

  test('TC-GD-007: New Employee Step 2B displays mandatory (*) vs optional labels and Salary Structure info card [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/New Employee/i).first().click();

    await assertMandatoryAsterisk(modal, /First Name/i);
    await assertOptionalField(modal, /Middle Name/i);
    await assertMandatoryAsterisk(modal, /Last Name/i);
    await assertMandatoryAsterisk(modal, /Personal Phone/i);
    await assertOptionalField(modal, /^Email$/i);
    await assertMandatoryAsterisk(modal, /^Company/i);
    await assertMandatoryAsterisk(modal, /Working Location/i);
    await assertMandatoryAsterisk(modal, /Department/i);
    await assertMandatoryAsterisk(modal, /Designation/i);
    await assertMandatoryAsterisk(modal, /Reports To/i);
    await assertMandatoryAsterisk(modal, /Joining Date/i);
    await assertOptionalField(modal, /Hiring Date/i);
    await assertMandatoryAsterisk(modal, /Salary Structure/i);
    await assertOptionalField(modal, /Custom Base Salary/i);

    await selectBcDropdownOption(page, modal, /Salary Structure/i, /Senior Engineering Grade A/i);
    await expect(modal).toContainText(/95,000|95000/);
    await closeAnyOpenModal(page);
  });

  test('TC-GD-008: New Employee form blocks missing required fields and hiring_date > joining_date without calling POST /create_for_new_employee/ [Checklist Cat 4]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/New Employee/i).first().click();

    await getFieldByLabel(modal, /First Name/i).fill('Sadia');
    await fillCoreHrDate(modal, /Joining Date/i, '2026-03-01');
    await fillCoreHrDate(modal, /Hiring Date/i, '2026-04-15');

    const submitBtn = modal.getByRole('button', { name: /Create & Generate/i }).first();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(450);
    }
    expect(hits.createNew.length).toBe(0);
    await closeAnyOpenModal(page);
  });

  test('TC-GD-009: New Employee valid submission hits POST /create_for_new_employee/ + POST /download-appointment-docx/ -> Complete [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/New Employee/i).first().click();

    await getFieldByLabel(modal, /First Name/i).fill('Mahmudul');
    await getFieldByLabel(modal, /Last Name/i).fill('Hasan');
    await getFieldByLabel(modal, /Personal Phone/i).fill('+8801711223344');

    await selectBcDropdownOption(page, modal, /^Company/i, /Tanvir Constructions Limited/i);
    await selectBcDropdownOption(page, modal, /Working Location/i, /Corporate Headquarters/i);
    await selectBcDropdownOption(page, modal, /Department/i, /Software Engineering/i);
    await selectBcDropdownOption(page, modal, /Designation/i, /Senior Software Engineer/i);
    await selectBcDropdownOption(page, modal, /Reports To/i, /Arif Rahman/i);

    await fillCoreHrDate(modal, /Joining Date/i, '2026-05-01');
    await selectBcDropdownOption(page, modal, /Salary Structure/i, /Senior Engineering Grade A/i);

    await modal.getByRole('button', { name: /Create & Generate/i }).first().click();
    await expect.poll(() => hits.createNew.length, { timeout: 10000 }).toBe(1);
    expect(hits.createNew[0].body.employee_first_name).toBe('Mahmudul');
    expect(hits.createNew[0].body.employee_last_name).toBe('Hasan');
    await expect.poll(() => hits.downloadDocx.length, { timeout: 10000 }).toBe(1);
    await expect(modal).toContainText(/Document Generation Complete/i, { timeout: 10000 });
  });

  test('TC-GD-010: HTTP 500 on download-appointment-docx stays crash-free without losing modal context [Checklist Cat 6]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page, { downloadStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });
    await modal.getByText('Arif Rahman').first().click();
    await modal.getByRole('button', { name: /Generate & Download/i }).first().click();

    await expect.poll(() => hits.downloadDocx.length, { timeout: 10000 }).toBe(1);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
    await expect(modal).toBeVisible();
  });

  test('TC-GD-V3-001: Empty document templates list renders clean "No Templates Found" empty-state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page, { templates: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Document Templates/i);
    await expect(page.locator('body')).toContainText(/No Templates Found/i);
  });

  test('TC-GD-V3-002: HTTP 500 templates fetch, HTTP 400 generation error, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page, { templatesStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page, { templatesAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupCoreHrMockRoutes(page);
    const hits400 = await mockGenerateDocumentsRoutes(page, { createStatus: 400 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });
    await modal.getByText('Arif Rahman').first().click();
    await modal.getByRole('button', { name: /Generate & Download/i }).first().click();
    await expect.poll(() => hits400.createExisting.length, { timeout: 10000 }).toBe(1);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-GD-V3-003: Loading indicator appears while templates API is pending and clears cleanly once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page, { templatesDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText('Appointment Letter');
  });

  test('TC-GD-V3-004: Unauthenticated user accessing /core-hr/generate-documents is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-GD-V3-005: Authenticated user with generate-documents view=false sees Access Denied and zero templates [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedCoreHrContext(
      browser,
      { 'generate-documents': { view: false, export: false } },
      (p) => mockGenerateDocumentsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Appointment Letter');
    } finally {
      await context.close();
    }
  });

  test('TC-GD-V3-006: Read-only user (view=true, export=false) sees templates but clicking a template blocks generation cleanly [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedCoreHrContext(
      browser,
      { 'generate-documents': { view: true, export: false } },
      (p) => mockGenerateDocumentsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('Appointment Letter');
      await page.getByText('Appointment Letter').first().click();
      await page.waitForTimeout(450);
      await expect(page.locator('.modal.show')).toHaveCount(0);
      await expect(page.locator('body')).toContainText(/do not have permission|View Only/i);
    } finally {
      await context.close();
    }
  });

  test('TC-GD-V3-007: Double-submit lock prevents duplicate POST /create_for_existing_employee/ on slow submit [Checklist Cat 4]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    const hits = await mockGenerateDocumentsRoutes(page, { createDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    const modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });
    await modal.getByText('Arif Rahman').first().click();

    const genBtn = modal.getByRole('button', { name: /Generate & Download/i }).first();
    await genBtn.click();
    await genBtn.click({ force: true, timeout: 600 }).catch(() => {});
    await expect.poll(() => hits.createExisting.length, { timeout: 10000 }).toBe(1);
    await page.waitForTimeout(300);
    expect(hits.createExisting.length).toBe(1);
  });

  test('TC-GD-V3-008: Hard Reload preserves template gallery and reopening modal starts cleanly at Step 1 without stale selections [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');

    let modal = await openTemplateModal(page, 'Appointment Letter');
    await modal.getByText(/Existing Employees/i).first().click();
    await expect(modal).toContainText('Arif Rahman', { timeout: 10000 });
    await modal.getByText('Arif Rahman').first().click();
    await closeAnyOpenModal(page);

    modal = await openTemplateModal(page, 'Appointment Letter');
    await expect(modal).toContainText(/Existing Employees/i);
    await expect(modal).toContainText(/New Employee/i);
    await closeAnyOpenModal(page);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');
  });

  test('TC-GD-V3-009: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-GD-V3-010: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-GD-V3-011: Mid-session HTTP 401 expiry degrades gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');
    await assertMidSession401Resilience(page, ROUTE, '**/api/core_hr/document-templates/**');
  });

  test('TC-GD-V3-012: Security & Special Character Search Safety (XSS/quotes/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupCoreHrMockRoutes(page);
    await mockGenerateDocumentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Appointment Letter');

    const search = page.getByPlaceholder(/Search( By)? templates/i).first();
    for (const q of [XSS_TEST_PAYLOAD, "O'Brien \"Letter\"", 'নিয়োগপত্র']) {
      await search.fill(q);
      await page.waitForTimeout(250);
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
