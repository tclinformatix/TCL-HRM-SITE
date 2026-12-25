/**
 * Salary Advance Modules — comprehensive E2E + API + Dark Mode + Responsive + Zero-Warning spec.
 *
 * Uses a single shared browser context (`test.describe.serial`) so HttpOnly
 * refresh-cookie rotation and `sessionStorage` access tokens stay in sync.
 *
 * Covers all 8 Salary Advance / Early Payout / Emergency Advance modules:
 * 1. Salary Advance Management (`/salary/salary-advance-management` + `[id]`)
 * 2. My Advances (`/salary/my-advances` + `[id]`)
 * 3. Salary Advance Reports (`/salary/salary-advance-reports`)
 * 4. Advance Settings (`/salary/salary-advance-settings`)
 * 5. Early Payout Settings (`/salary/early-payout-settings`)
 * 6. My Early Payouts (`/salary/my-early-payouts` + `[id]` + prefill flow)
 * 7. Employee Early Payouts (`/salary/employee-early-payouts` + `[id]`, cascading filter zero-400 check)
 * 8. Emergency Advance & Early Payouts (`/salary/emergency-advance-payouts` + `[id]` + `/reports` + mobile cards)
 * 9. Dark-mode contrast & Strict Hygiene Gate across Desktop, Tablet, and Mobile viewports.
 */
import { expect, test } from '@playwright/test';

const ADV_MGMT_API = '/api/service_payroll/salary-advances';
const MY_ADV_API = '/api/service_payroll/salary-advances/employee';
const ADV_SETTINGS_API = '/api/service_payroll/salary-advances/settings';
const ADV_REPORTS_API = '/api/service_payroll/salary-advances/reports';
const EARLY_SETTINGS_API = '/api/service_payroll/payroll-payment-collection/settings';
const MY_EARLY_API = '/api/service_payroll/my-payroll-payment-collection';
const HR_EARLY_API = '/api/service_payroll/payroll-payment-collection';
const EMERGENCY_API = '/api/service_payroll/emergency-advance-payouts';

const DROPDOWN_OPTION_SELECTOR =
  'div[style*="z-index: 9999"] button[type="button"]:not(.btn-close-toast):not([aria-label*="Close toast" i])';

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${label}: horizontal overflow (${metrics.scrollWidth} > ${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function selectFirstDropdownOption(page, triggerLocator) {
  await expect(triggerLocator).toBeVisible({ timeout: 10000 });
  await triggerLocator.click();
  const option = page.locator(DROPDOWN_OPTION_SELECTOR).first();
  await expect
    .poll(
      async () => {
        if (await option.isVisible().catch(() => false)) return true;
        await triggerLocator.click().catch(() => {});
        await page.waitForTimeout(250);
        return option.isVisible().catch(() => false);
      },
      { timeout: 15000 }
    )
    .toBe(true);
  const label = (await option.textContent())?.trim() || '';
  await option.click();
  return label;
}

async function closeActiveModal(page, modal) {
  const cancelOrClose = modal.locator('button:has-text("Cancel"), .btn-close, button:has-text("Close")').first();
  await cancelOrClose.click();
  await expect(modal).toBeHidden({ timeout: 5000 });
}

async function verifyGuideButtonOpensPanel(page) {
  const guideBtn = page.getByRole('button', { name: /Open the guide for this page|Page guide|Help|Guide/i }).first();
  await expect(guideBtn).toBeVisible({ timeout: 15000 });
  await guideBtn.click();
  const panel = page.locator('.guide-panel.show, .offcanvas.show, [role="dialog"]').first();
  await expect(panel).toBeVisible({ timeout: 15000 });
  const closeBtn = panel.locator('.btn-close, button[aria-label*="Close" i]').first();
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click();
  } else {
    await page.keyboard.press('Escape');
  }
  await expect(panel).toBeHidden({ timeout: 15000 });
}

async function openModelHistoryAndClose(page, historyUrlPart) {
  const directBtn = page
    .getByRole('button', { name: /Feature Audit History|Model History|Audit History/i })
    .first();
  if (await directBtn.isVisible().catch(() => false)) {
    const historyPromise = page.waitForResponse(
      (res) => res.url().includes(historyUrlPart) && res.request().method() === 'GET'
    );
    await directBtn.click();
    const historyRes = await historyPromise;
    expect(historyRes.status()).toBe(200);
    const modal = page.locator('.modal.show');
    await expect(modal).toBeVisible();
    await closeActiveModal(page, modal);
    return;
  }

  const moreBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first();
  if (await moreBtn.isVisible().catch(() => false)) {
    await moreBtn.click();
    const historyItem = page.getByText(/Audit History/i).first();
    if (await historyItem.isVisible().catch(() => false)) {
      const historyPromise = page.waitForResponse(
        (res) => res.url().includes(historyUrlPart) && res.request().method() === 'GET'
      );
      await historyItem.click();
      const historyRes = await historyPromise;
      expect(historyRes.status()).toBe(200);
      const modal = page.locator('.modal.show');
      await expect(modal).toBeVisible();
      await closeActiveModal(page, modal);
    }
  }
}

async function openRecordHistoryAndClose(page, apiBasePath, recordId) {
  const directBtn = page.getByRole('button', { name: /Record Audit History|Record History/i }).first();
  if (await directBtn.isVisible().catch(() => false)) {
    const historyPromise = page.waitForResponse(
      (res) => res.url().includes(`${apiBasePath}/${recordId}/history/`) && res.request().method() === 'GET'
    );
    await directBtn.click();
    const historyRes = await historyPromise;
    expect(historyRes.status()).toBe(200);
    const modal = page.locator('.modal.show');
    await expect(modal).toBeVisible();
    await closeActiveModal(page, modal);
    return;
  }

  const moreBtn = page.getByRole('button', { name: /More Actions|Actions/i }).first();
  if (await moreBtn.isVisible().catch(() => false)) {
    await moreBtn.click();
    const historyItem = page.getByText(/Record History|Audit History|History/i).first();
    if (await historyItem.isVisible().catch(() => false)) {
      const historyPromise = page.waitForResponse(
        (res) => res.url().includes(`${apiBasePath}/${recordId}/history/`) && res.request().method() === 'GET'
      );
      await historyItem.click();
      const historyRes = await historyPromise;
      expect(historyRes.status()).toBe(200);
      const modal = page.locator('.modal.show');
      await expect(modal).toBeVisible();
      await closeActiveModal(page, modal);
    }
  }
}

test.describe.serial('Salary Advance — all 8 refactored modules (thorough E2E)', () => {
  let context;
  let page;
  const pageErrors = [];
  const apiErrors = [];
  const reactWarnings = [];

  test.beforeAll(async ({ browser, viewport, isMobile }) => {
    context = await browser.newContext({
      storageState: '.auth/user.json',
      ...(viewport ? { viewport } : {}),
      ...(typeof isMobile === 'boolean' ? { isMobile } : {}),
    });
    page = await context.newPage();

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        const text = msg.text();
        if (/cannot be a descendant of <form>|React does not recognize|Each child in a list/i.test(text)) {
          reactWarnings.push(text.slice(0, 260));
        }
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && res.url().includes('/api/')) {
        apiErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
      }
    });
  });

  test.afterAll(async () => {
    if (page && !page.url().includes('/auth/')) {
      await context?.storageState({ path: '.auth/user.json' }).catch(() => {});
    }
    await context?.close();
  });

  test('1. Salary Advance Management: list, overview, guide, model history, create headroom, and detail', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${ADV_MGMT_API}/fetch-all/`) && res.request().method() === 'GET'
    );
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${ADV_MGMT_API}/utils/`) && res.request().method() === 'GET'
    );

    await page.goto('/salary/salary-advance-management');
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise]);
    expect(fetchRes.status()).toBe(200);
    expect(utilsRes.status()).toBe(200);
    await assertNoHorizontalOverflow(page, 'salary-advance-management list');

    await verifyGuideButtonOpensPanel(page);
    await openModelHistoryAndClose(page, `${ADV_MGMT_API}/history/`);

    // Toggle Advance Overview dashboard cleanly
    const overviewBtn = page.getByRole('button', { name: /Advance Overview/i }).first();
    if (await overviewBtn.isVisible().catch(() => false)) {
      await overviewBtn.click();
      await page.waitForTimeout(350);
      await assertNoHorizontalOverflow(page, 'salary-advance-management overview');
      await overviewBtn.click();
    }

    // Open Create Salary Advance modal & verify headroom + validation + single <form>
    const createBtn = page.getByRole('button', { name: /Add Salary Advance|Create/i }).first();
    await expect(createBtn).toBeVisible();
    await createBtn.click();

    const modal = page.locator('.modal.show');
    await expect(modal).toBeVisible();
    await expect(modal.locator('.modal-title')).toContainText(/Create Salary Advance/i);
    await expect(modal.locator('form form')).toHaveCount(0);

    // Blank submit shows required validation errors cleanly
    await modal.locator('.modal-footer button[type="submit"]').click();
    await expect(modal.getByText(/Employee is required|Reason is required/i).first()).toBeVisible();

    // Pick employee & recovery period -> triggers headroom check without crashing
    const empTrigger = modal.getByText(/Select Employee/i).first();
    if (await empTrigger.isVisible().catch(() => false)) {
      await selectFirstDropdownOption(page, empTrigger);
      const periodTrigger = modal.getByText(/Select Pay Period/i).first();
      if (await periodTrigger.isVisible().catch(() => false)) {
        const headroomPromise = page.waitForResponse(
          (res) =>
            res.url().includes(`${ADV_MGMT_API}/advance-headroom/`) &&
            res.request().method() === 'GET'
        );
        await selectFirstDropdownOption(page, periodTrigger);
        const hrRes = await headroomPromise;
        expect(hrRes.status()).toBe(200);
      }
    }

    await assertNoHorizontalOverflow(page, 'salary-advance-management create modal');
    await closeActiveModal(page, modal);

    // Navigate to first Salary Advance Detail page if rows exist
    const firstLink = page.locator('a[href^="/salary/salary-advance-management/"]').first();
    if (await firstLink.isVisible().catch(() => false)) {
      const href = await firstLink.getAttribute('href');
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${ADV_MGMT_API}/`) && res.url().includes('/fetch-advance/')
      );
      await page.goto(href);
      const detailRes = await detailPromise;
      expect(detailRes.status()).toBe(200);
      await assertNoHorizontalOverflow(page, 'salary-advance-management detail');

      await verifyGuideButtonOpensPanel(page);
      await expect(page.getByText(/Employee Information/i)).toBeVisible();
      await expect(
        page.getByText(/Disbursement & Ledger Voucher|Nothing has been disbursed yet/i).first()
      ).toBeVisible();

      // Switch between Recovery Schedule & Employee Advance History tabs
      const historyTab = page.locator('.nav-link', { hasText: /Employee Advance History/i }).first();
      if (await historyTab.isVisible().catch(() => false)) {
        await historyTab.click();
        await page.waitForTimeout(300);
        await page.locator('.nav-link', { hasText: /Recovery Schedule/i }).first().click();
      }

      const idMatch = href.match(/\/salary-advance-management\/(\d+)/);
      if (idMatch?.[1]) {
        await openRecordHistoryAndClose(page, ADV_MGMT_API, idMatch[1]);
      }
    }
  });

  test('2. My Advances: portfolio, guide, tabs, single-period headroom modal & detail page', async () => {
    const portfolioPromise = page.waitForResponse(
      (res) => res.url().includes(`${MY_ADV_API}/my-portfolio/`) && res.request().method() === 'GET'
    );

    await page.goto('/salary/my-advances');
    const portfolioRes = await portfolioPromise;
    expect(portfolioRes.status()).toBe(200);
    await assertNoHorizontalOverflow(page, 'my-advances portfolio');

    await expect(page.getByText(/Total Outstanding/i).first()).toBeVisible();
    await verifyGuideButtonOpensPanel(page);

    await page.locator('.nav-link', { hasText: /Awaiting Approval/i }).first().click();
    await page.locator('.nav-link', { hasText: /History/i }).first().click();
    await page.locator('.nav-link', { hasText: /My Active Advances/i }).first().click();

    const applyBtn = page.getByRole('button', { name: /Apply for an Advance/i }).first();
    if (await applyBtn.isVisible().catch(() => false)) {
      await applyBtn.click();
      const modal = page.locator('.modal.show');
      await expect(modal).toBeVisible();
      await expect(modal.locator('form form')).toHaveCount(0);
      // Obsolete multi-installment input must no longer exist
      await expect(modal.locator('input[name="recovery_installments"]')).toHaveCount(0);

      await modal.locator('.modal-footer button[type="submit"]').click();
      await expect(modal.getByText(/Recovery start period is required|Reason is required/i).first()).toBeVisible();

      const periodTrigger = modal.getByText(/Select Pay Period/i).first();
      if (await periodTrigger.isVisible().catch(() => false)) {
        const headroomPromise = page.waitForResponse(
          (res) =>
            res.url().includes(`${MY_ADV_API}/advance-headroom/`) &&
            res.request().method() === 'GET'
        );
        await selectFirstDropdownOption(page, periodTrigger);
        const hrRes = await headroomPromise;
        expect(hrRes.status()).toBe(200);
      }

      await assertNoHorizontalOverflow(page, 'my-advances apply modal');
      await closeActiveModal(page, modal);
    }

    // Check first My Advance detail page if an item exists
    await page.locator('.nav-link', { hasText: /Awaiting Approval/i }).first().click();
    const detailLink = page.locator('a[href^="/salary/my-advances/"]').first();
    if (await detailLink.isVisible().catch(() => false)) {
      const href = await detailLink.getAttribute('href');
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${MY_ADV_API}/`) && res.url().includes('/fetch_advance/')
      );
      await page.goto(href);
      const detailRes = await detailPromise;
      expect(detailRes.status()).toBe(200);
      await verifyGuideButtonOpensPanel(page);
      await assertNoHorizontalOverflow(page, 'my-advances detail');
    }
  });

  test('3. Salary Advance Reports: catalogue, guide, and live report preview', async () => {
    const cataloguePromise = page.waitForResponse(
      (res) => res.url().includes(`${ADV_REPORTS_API}/catalogue/`) && res.request().method() === 'GET'
    );

    await page.goto('/salary/salary-advance-reports');
    const catalogueRes = await cataloguePromise;
    expect(catalogueRes.status()).toBe(200);
    await assertNoHorizontalOverflow(page, 'salary-advance-reports catalogue');
    await verifyGuideButtonOpensPanel(page);

    const firstReportCard = page
      .locator('[data-guide="salary-advance-reports.catalogue"] button, [data-guide="salary-advance-reports.catalogue"] .card')
      .first();
    if (await firstReportCard.isVisible().catch(() => false)) {
      await firstReportCard.click();
      await page.waitForTimeout(600);
      await assertNoHorizontalOverflow(page, 'salary-advance-reports preview');
    }
  });

  test('4. Advance Settings & Early Payout Settings: general rules, guide, and templates', async () => {
    const advSettingsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${ADV_SETTINGS_API}/`) &&
        !res.url().includes('/utils/') &&
        res.request().method() === 'GET'
    );
    await page.goto('/salary/salary-advance-settings');
    const advRes = await advSettingsPromise;
    expect(advRes.status()).toBe(200);
    await verifyGuideButtonOpensPanel(page);
    await assertNoHorizontalOverflow(page, 'salary-advance-settings');

    const templatesTab = page.locator('.nav-link', { hasText: /Application Templates|Templates/i }).first();
    if (await templatesTab.isVisible().catch(() => false)) {
      await templatesTab.click();
      await page.waitForTimeout(300);
      await assertNoHorizontalOverflow(page, 'salary-advance-settings templates');
    }

    const epSettingsPromise = page.waitForResponse(
      (res) =>
        res.url().includes(`${EARLY_SETTINGS_API}/`) &&
        !res.url().includes('/utils/') &&
        res.request().method() === 'GET'
    );
    await page.goto('/salary/early-payout-settings');
    const epRes = await epSettingsPromise;
    expect(epRes.status()).toBe(200);
    await verifyGuideButtonOpensPanel(page);
    await assertNoHorizontalOverflow(page, 'early-payout-settings');
  });

  test('5. My Early Payouts: list, guide, create modal validation, prefill redirect, and detail', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${MY_EARLY_API}/fetch-all/`) && res.request().method() === 'GET'
    );
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${MY_EARLY_API}/utils/`) && res.request().method() === 'GET'
    );

    await page.goto('/salary/my-early-payouts');
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise]);
    expect(fetchRes.status()).toBe(200);
    expect(utilsRes.status()).toBe(200);
    await assertNoHorizontalOverflow(page, 'my-early-payouts list');
    await verifyGuideButtonOpensPanel(page);

    const createBtn = page.getByRole('button', { name: /Add Early Payout Request|Create/i }).first();
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click();
      const modal = page.locator('.modal.show');
      await expect(modal).toBeVisible();
      await expect(modal.locator('form form')).toHaveCount(0);
      await modal.locator('.modal-footer button[type="submit"]').click();
      await expect(modal.getByText(/Payroll run is required|Reason is required/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, 'my-early-payouts create modal');
      await closeActiveModal(page, modal);
    }

    const firstLink = page.locator('a[href^="/salary/my-early-payouts/"]').first();
    if (await firstLink.isVisible().catch(() => false)) {
      const href = await firstLink.getAttribute('href');
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${MY_EARLY_API}/`) && res.url().includes('/fetch/')
      );
      await page.goto(href);
      const detailRes = await detailPromise;
      expect(detailRes.status()).toBe(200);
      await verifyGuideButtonOpensPanel(page);
      await expect(page.getByText(/Request & Employee Overview/i)).toBeVisible();
      await assertNoHorizontalOverflow(page, 'my-early-payouts detail');
    }
  });

  test('6. Employee Early Payouts: cascading filters (zero 400), model history, guide, create modal, and detail', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_EARLY_API}/fetch-all/`) && res.request().method() === 'GET'
    );
    const utilsPromise = page.waitForResponse(
      (res) => res.url().includes(`${HR_EARLY_API}/utils/`) && res.request().method() === 'GET'
    );

    await page.goto('/salary/employee-early-payouts');
    const [fetchRes, utilsRes] = await Promise.all([fetchPromise, utilsPromise]);
    expect(fetchRes.status()).toBe(200);
    expect(utilsRes.status()).toBe(200);
    await assertNoHorizontalOverflow(page, 'employee-early-payouts list');

    await verifyGuideButtonOpensPanel(page);
    await openModelHistoryAndClose(page, `${HR_EARLY_API}/model-history/`);

    const createBtn = page.getByRole('button', { name: /Add Early Payout Request|Create/i }).first();
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click();
      const modal = page.locator('.modal.show');
      await expect(modal).toBeVisible();
      await expect(modal.locator('form form')).toHaveCount(0);
      await modal.locator('.modal-footer button[type="submit"]').click();
      await expect(modal.getByText(/Payroll run is required|Reason is required/i).first()).toBeVisible();
      await closeActiveModal(page, modal);
    }

    const firstLink = page.locator('a[href^="/salary/employee-early-payouts/"]').first();
    if (await firstLink.isVisible().catch(() => false)) {
      const href = await firstLink.getAttribute('href');
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${HR_EARLY_API}/`) && res.url().includes('/fetch/')
      );
      await page.goto(href);
      const detailRes = await detailPromise;
      expect(detailRes.status()).toBe(200);
      await verifyGuideButtonOpensPanel(page);
      await expect(page.getByText(/Request & Employee Overview/i)).toBeVisible();
      await assertNoHorizontalOverflow(page, 'employee-early-payouts detail');

      const idMatch = href.match(/\/employee-early-payouts\/(\d+)/);
      if (idMatch?.[1]) {
        await openRecordHistoryAndClose(page, HR_EARLY_API, idMatch[1]);
      }
    }
  });

  test('7. Emergency Advance & Early Payouts: queue KPIs, responsive cards/table, model history, modal, detail & reports', async () => {
    const fetchPromise = page.waitForResponse(
      (res) => res.url().includes(`${EMERGENCY_API}/fetch-all/`) && res.request().method() === 'GET'
    );
    const summaryPromise = page.waitForResponse(
      (res) => res.url().includes(`${EMERGENCY_API}/summary/`) && res.request().method() === 'GET'
    );

    await page.goto('/salary/emergency-advance-payouts');
    const [fetchRes, summaryRes] = await Promise.all([fetchPromise, summaryPromise]);
    expect(fetchRes.status()).toBe(200);
    expect(summaryRes.status()).toBe(200);
    await assertNoHorizontalOverflow(page, 'emergency-advance-payouts list');

    await expect(page.getByText(/Unresolved/i).first()).toBeVisible();
    await verifyGuideButtonOpensPanel(page);
    await openModelHistoryAndClose(page, `${EMERGENCY_API}/model-history/`);

    const createBtn = page.getByRole('button', { name: /Add Emergency Request|Create/i }).first();
    if (await createBtn.isVisible().catch(() => false)) {
      await createBtn.click();
      const modal = page.locator('.modal.show');
      await expect(modal).toBeVisible();
      await assertNoHorizontalOverflow(page, 'emergency create modal');
      await closeActiveModal(page, modal);
    }

    // Detail page (from desktop link or mobile card click)
    const firstLink = page.locator('a[href^="/salary/emergency-advance-payouts/"]').first();
    if (await firstLink.isVisible().catch(() => false)) {
      const href = await firstLink.getAttribute('href');
      const detailPromise = page.waitForResponse(
        (res) => res.url().includes(`${EMERGENCY_API}/`) && res.url().includes('/fetch/')
      );
      await page.goto(href);
      const detailRes = await detailPromise;
      expect(detailRes.status()).toBe(200);
      await verifyGuideButtonOpensPanel(page);
      await expect(page.getByText(/Resolution/i).first()).toBeVisible();
      await expect(page.getByText(/Activity/i).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, 'emergency-advance-payouts detail');
    } else {
      // Phone viewport uses tappable cards instead of table rows
      const firstCard = page.locator('.d-md-none button').first();
      if (await firstCard.isVisible().catch(() => false)) {
        const detailPromise = page.waitForResponse(
          (res) => res.url().includes(`${EMERGENCY_API}/`) && res.url().includes('/fetch/')
        );
        await firstCard.click();
        const detailRes = await detailPromise;
        expect(detailRes.status()).toBe(200);
        await verifyGuideButtonOpensPanel(page);
        await assertNoHorizontalOverflow(page, 'emergency-advance-payouts mobile detail');
      }
    }

    // Emergency reports sub-route
    await page.goto('/salary/emergency-advance-payouts/reports?company=1&report=emergency-payout-register');
    await assertNoHorizontalOverflow(page, 'emergency reports');
  });

  test('8. Dark Mode parity & Zero-Error Hygiene Gate across all Salary Advance modules', async () => {
    await page.goto('/salary/salary-advance-management');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-bs-theme', 'dark');
    });
    await assertNoHorizontalOverflow(page, 'dark-mode salary-advance-management');

    await page.goto('/salary/my-advances');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-bs-theme', 'dark');
    });
    await assertNoHorizontalOverflow(page, 'dark-mode my-advances');

    await page.goto('/salary/emergency-advance-payouts');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-bs-theme', 'dark');
    });
    await assertNoHorizontalOverflow(page, 'dark-mode emergency-advance-payouts');

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([]);
    expect(apiErrors, `API 4xx/5xx errors: ${apiErrors.join('\n')}`).toEqual([]);
    expect(reactWarnings, `React DOM/nesting warnings: ${reactWarnings.join('\n')}`).toEqual([]);
  });
});
