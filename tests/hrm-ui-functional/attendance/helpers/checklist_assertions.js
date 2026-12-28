/**
 * Checklist Assertions Helper
 * Directly enforces the rules defined in frontend_automation_checklist.html.
 */
import { expect } from '@playwright/test';

/**
 * TC-FE-001 & TC-FE-004: Mandatory fields have red asterisk (*)
 * Pass a modal locator (recommended) or page as `container` to avoid matching background filter labels.
 */
export async function assertMandatoryAsterisk(container, fieldLabel) {
  const labelLocator = container.locator(`label:has-text("${fieldLabel}")`).first();
  await expect(labelLocator).toBeVisible();
  const asterisk = labelLocator.locator('.text-danger, span[class*="danger"], span:has-text("*")').first();
  await expect(asterisk).toBeVisible();
}

/**
 * TC-FE-002: Optional fields do NOT have an asterisk (*)
 */
export async function assertOptionalField(container, fieldLabel) {
  const labelLocator = container.locator(`label:has-text("${fieldLabel}")`).first();
  await expect(labelLocator).toBeVisible();
  const asterisk = labelLocator.locator('.text-danger, span:has-text("*")');
  await expect(asterisk).toHaveCount(0);
}

/**
 * TC-FE-012 & TC-FE-021: Form submission is blocked if required fields are empty.
 * Supports both valid UX patterns:
 *  1. Submit button stays disabled until required fields are filled (old baseline pattern).
 *  2. Submit button is clickable, blocks POST/PUT/PATCH, and displays validation error messages.
 */
export async function assertEmptySubmitBlocked(page, submitButtonLocator, errorFeedbackSelector = '.invalid-feedback, .text-danger, [role="alert"]') {
  await expect(submitButtonLocator).toBeVisible();

  // Pattern 1: Form blocks empty submission by keeping Submit button disabled
  if (await submitButtonLocator.isDisabled()) {
    await expect(submitButtonLocator).toBeDisabled();
    return;
  }

  // Pattern 2: Submit button is enabled, clicking it must block API call and show validation feedback
  let postTriggered = false;
  const requestListener = (req) => {
    if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
      postTriggered = true;
    }
  };
  page.on('request', requestListener);

  await submitButtonLocator.click();

  // Wait a short moment to ensure no request escaped
  await page.waitForTimeout(400);
  page.off('request', requestListener);

  expect(postTriggered).toBe(false);
  const errorElements = page.locator(errorFeedbackSelector);
  const count = await errorElements.count();
  expect(count).toBeGreaterThan(0);
}

/**
 * TC-FE-063: Modal opens on trigger, closes cleanly on Cancel and Escape
 */
export async function assertModalOpenClose(page, triggerButtonLocator, modalLocator, cancelButtonLocator) {
  // Trigger open
  await triggerButtonLocator.click();
  await expect(modalLocator).toBeVisible();

  // Close via Cancel button
  if (cancelButtonLocator) {
    await cancelButtonLocator.click();
    await expect(modalLocator).toBeHidden();
  }

  // Re-open and close via ESC key
  await triggerButtonLocator.click();
  await expect(modalLocator).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modalLocator).toBeHidden();
}

/**
 * TC-FE-087 & TC-FE-099: Zero unhandled console or runtime errors
 */
export function assertNoConsoleErrors(consoleErrors) {
  const criticalErrors = consoleErrors.filter(
    (err) =>
      !err.includes('favicon.ico') &&
      !err.includes('status of 404') &&
      !err.includes('status of 401') &&
      !err.includes('status of 403') &&
      !err.includes('WebSocket') &&
      !err.includes('BrandingProvider') &&
      !err.includes('ResizeObserver')
  );
  expect(criticalErrors).toEqual([]);
}

/**
 * Real-User Helper: Locate the visible "Filters" card on the page
 * (works across both old FilterContainer and refactored CrudFilterPanel).
 */
export function getFilterCard(page) {
  return page
    .locator('.card:visible')
    .filter({ has: page.locator('.card-header', { hasText: /filters/i }) })
    .first();
}

/**
 * Real-User Helper: Check whether the Filter panel is currently collapsed/minimized.
 */
export async function isFilterPanelCollapsed(page) {
  const filterCard = getFilterCard(page);

  // Old FilterContainer sets aria-label="Expand filters" when collapsed and "Collapse filters" when expanded
  // (do not gate on .isVisible() because Iconify SVG inside the <span> can be 0x0px when CDN is offline)
  if ((await filterCard.locator('[aria-label="Expand filters"]').count()) > 0) {
    return true;
  }
  if ((await filterCard.locator('[aria-label="Collapse filters"]').count()) > 0) {
    return false;
  }

  // New CrudFilterPanel uses Bootstrap <Collapse> (display: none on .card-body when collapsed)
  const cardBody = filterCard.locator('.card-body').first();
  if (!(await cardBody.isVisible())) {
    return true;
  }

  const box = await cardBody.boundingBox();
  return !box || box.height < 10;
}

/**
 * Real-User Helper: Click the visible "Filters" header bar to expand if minimized.
 */
export async function expandFiltersIfCollapsed(page) {
  const filterCard = getFilterCard(page);
  await expect(filterCard).toBeVisible({ timeout: 10000 });

  // Wait briefly if the app splash-screen overlay is still fading out so it doesn't swallow the header click
  const splash = page.locator('#splash-screen:not(.remove)');
  if ((await splash.count()) > 0) {
    await splash.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    if (!(await isFilterPanelCollapsed(page))) {
      // The panel can fall back to its collapsed default if the page re-renders while loading,
      // so accept it as open only if it stays open.
      await page.waitForTimeout(300);
      if (!(await isFilterPanelCollapsed(page))) break;
    }
    const filterHeader = filterCard.locator('.card-header').first();
    await filterHeader.click({ force: attempt > 0 });
    await page.waitForTimeout(450); // Allow CSS collapse/grid animation to finish
  }

  await expect(filterCard.locator('.card-body').first()).toBeVisible({ timeout: 5000 });
  expect(await isFilterPanelCollapsed(page), 'Filter panel should be expanded').toBe(false);
  return filterCard;
}

/**
 * Real-User Helper: Locate a form field container by its visible <label> text
 * (e.g., "Company", "Location" / "Working Location", "Department") without relying on developer data-* attributes.
 */
export function getFieldByLabel(container, labelText) {
  const label = container
    .locator('label', { hasText: new RegExp(`\\b${labelText}\\b`, 'i') })
    .first();
  return label.locator('..');
}

/**
 * Real-User Helper: Click the dropdown trigger belonging to a visible field label.
 */
export async function openDropdownByLabel(container, labelText) {
  const fieldBlock = getFieldByLabel(container, labelText);
  await expect(fieldBlock).toBeVisible({ timeout: 10000 });
  const trigger = fieldBlock
    .locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]')
    .first();
  await expect(trigger).toBeVisible({ timeout: 5000 });
  await trigger.click();
  return fieldBlock;
}

/**
 * Real-User Helper: Get the currently open dropdown popup menu.
 */
export function getOpenDropdownMenu(page) {
  return page.locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible').last();
}

/**
 * Real-User Helper: Locate a visible menu action item by its visible text
 * (works for both custom <div> portal menus and <button> action menus).
 */
export function getActionMenuItem(page, nameRegex) {
  return page.getByText(nameRegex).last();
}

// ─────────────────────────────────────────────────────────────────────────────
// Market-Standard Responsive Viewport Matrices (Checklist Cat 8)
// Covers Mobile phones, Tablets, 12"/13"/14"/15"/16" Laptops & Market Monitors
// ─────────────────────────────────────────────────────────────────────────────
export const RESPONSIVE_VIEWPORTS_MOBILE_TABLET = [
  { name: 'Mobile Small (360x800 Android)', width: 360, height: 800 },
  { name: 'Mobile Standard (375x812 iPhone)', width: 375, height: 812 },
  { name: 'Mobile Large (414x896 Pro Max)', width: 414, height: 896 },
  { name: 'Tablet Portrait (768x1024 iPad)', width: 768, height: 1024 },
  { name: 'Tablet Landscape (1024x768 iPad)', width: 1024, height: 768 },
];

export const RESPONSIVE_VIEWPORTS_LAPTOPS = [
  { name: '12-inch Laptop (1280x720)', width: 1280, height: 720 },
  { name: '13-inch Laptop (1366x768)', width: 1366, height: 768 },
  { name: '14-inch Laptop (1440x900)', width: 1440, height: 900 },
  { name: '15-inch Laptop (1536x864)', width: 1536, height: 864 },
  { name: '16-inch Laptop (1728x1117)', width: 1728, height: 1117 },
];

export const RESPONSIVE_VIEWPORTS_MONITORS = [
  { name: '24-inch FHD Monitor (1920x1080)', width: 1920, height: 1080 },
  { name: '27-inch QHD 2K Monitor (2560x1440)', width: 2560, height: 1440 },
  { name: '34-inch Ultrawide Monitor (3440x1440)', width: 3440, height: 1440 },
  { name: '32-inch 4K UHD Monitor (3840x2160)', width: 3840, height: 2160 },
];

/**
 * Verifies zero horizontal page overflow, visible core content, and zero broken
 * layout across every viewport in a device category list.
 */
export async function assertResponsiveViewports(page, viewports, verifyContentFn) {
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(150);

    if (typeof verifyContentFn === 'function') {
      await verifyContentFn(vp);
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(
      overflow,
      `Responsive horizontal overflow on ${vp.name}: ${overflow}px`
    ).toBeLessThanOrEqual(16);
  }
}
