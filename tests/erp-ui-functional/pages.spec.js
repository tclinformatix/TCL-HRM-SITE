/**
 * Every ERP page that needs no record id, with a faked server.
 *   1. it opens: signed in, no script error, no error screen
 *   2. it asks the ERP only for addresses the ERP has
 *   3. it fits a desktop and a phone without sideways scrolling, and its filters line up
 *   4. its create form opens, lines up, says nothing twice, and an empty save sends nothing
 */
import { test, expect } from '../hrm-shared/network/fixtures';
import { setupLeaveMockRoutes } from '../hrm-ui-functional/leave/helpers/leave_test_base';

const formLayout = require('../hrm-shared/layout/field_alignment');
const filterLayoutProblems = require('../hrm-shared/layout/filter_layout');
const { erpPages, fakeErp } = require('./helpers/erp_base');

async function open(page, url) {
  await setupLeaveMockRoutes(page);
  const seen = await fakeErp(page);
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  // the screen is drawn after the permission answers: wait for something a user could press
  await page.locator('button:visible, a.btn:visible').first().waitFor({ timeout: 15000 });
  await page.locator('.spinner-border:visible').first().waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(2500);
  return seen;
}

const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const url of erpPages()) {
  test.describe(url, () => {
    test(`opens cleanly and calls only real ERP addresses: ${url}`, async ({ page }) => {
      const seen = await open(page, url);
      expect(page.url(), 'the page sent a signed-in user away').not.toMatch(/\/auth\/|\/(403|404)\b|not-found/);
      await expect(page.locator('body')).not.toContainText(
        /Application error|Unhandled Runtime Error|Something went wrong|This page could not be found|Page Not Found/i);
      expect(seen.errors, 'script errors').toEqual([]);
      expect([...seen.unknown], 'addresses the ERP does not have').toEqual([]);
    });

    test(`fits a desktop and a phone: ${url}`, async ({ page }) => {
      await open(page, url);
      expect(await sideways(page), 'sideways scroll on a desktop').toBeLessThanOrEqual(16);
      expect(await page.evaluate(filterLayoutProblems), 'filter layout').toEqual([]);
      await page.setViewportSize({ width: 375, height: 812 });
      await page.waitForTimeout(500);
      expect(await sideways(page), 'sideways scroll on a phone').toBeLessThanOrEqual(16);
    });

    test(`create form opens, lines up and needs its fields: ${url}`, async ({ page }) => {
      const seen = await open(page, url);
      // by the name a user sees: a button holds a hidden short label too ("CreateCreate Warehouse" as raw text)
      const create = page.getByRole('button', { name: /^\s*(create|add|new)\b/i }).first();
      const there = await create.waitFor({ timeout: 4000 }).then(() => true, () => false);
      test.skip(!there, 'no create button on this page');
      test.skip(await create.isDisabled(), 'the create button is disabled until something is picked');
      await create.click();
      const modal = page.locator('.modal.show').last();
      const opened = await modal.waitFor({ state: 'visible', timeout: 6000 }).then(() => true, () => false);
      test.skip(!opened, 'the button leads elsewhere, not to a form in a modal');

      const layout = await page.evaluate(formLayout);
      expect(layout.misaligned, 'fields on one line').toEqual([]);
      expect(layout.repeated, 'written twice').toEqual([]);

      const save = modal.getByRole('button', { name: /^\s*(save|create|submit|add)\b/i }).last();
      if (await save.count() && await save.isEnabled()) {
        const before = seen.calls.filter((c) => c.method === 'POST').length;
        await save.click();
        await page.waitForTimeout(600);
        expect(seen.calls.filter((c) => c.method === 'POST').length, 'an empty form was sent').toBe(before);
      }
      expect(seen.errors, 'script errors').toEqual([]);
    });
  });
}
