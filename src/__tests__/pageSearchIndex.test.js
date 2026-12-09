import { describe, it, expect } from 'vitest';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { PUBLIC_FEATURES } from '@/assets/data/publicFeatures';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import {
  DEFAULT_PROTECTED_PERMISSIONS,
  SEARCH_TAB_ITEMS,
  buildDefaultProtectedPermissions,
  buildSearchablePages,
  canViewSearchItem,
  scoreSearchResults,
  searchTab,
} from '@/assets/data/searchIndex';

describe('Global PageSearch Index & Registry Integration', () => {
  it('auto-derives protected permissions from MENU_ITEMS + FEATURES_REGISTRY excluding PUBLIC_FEATURES', () => {
    const map = buildDefaultProtectedPermissions();

    expect(Object.keys(map).length).toBeGreaterThan(250);
    // Covers newer ERP modules that were missing in the old hardcoded map
    expect(map[FEATURE_KEYS.SALES_ORDERS]).toBeDefined();
    expect(map[FEATURE_KEYS.PRODUCTION_ORDERS]).toBeDefined();
    expect(map[FEATURE_KEYS.ROLE_MANAGEMENT]).toBeDefined();
    // Never protects public features
    for (const pub of PUBLIC_FEATURES) {
      expect(map[pub]).toBeUndefined();
    }
  });

  it('keeps SEARCH_TAB_ITEMS unique, non-empty, and rejects unknown feature keys', () => {
    const keys = new Set();
    for (const tab of SEARCH_TAB_ITEMS) {
      expect(tab.key).toBeTruthy();
      expect(keys.has(tab.key), `Duplicate search tab key: ${tab.key}`).toBe(false);
      keys.add(tab.key);
      expect(tab.url).toMatch(/^\//);
      expect(Array.isArray(tab.breadcrumbs) && tab.breadcrumbs.length >= 2).toBe(true);
    }

    expect(() => searchTab('non-existent-feature-xyz', '?tab=a', 'Bad Tab')).toThrow(
      /Unknown featureKey/
    );
  });

  it('hydrates FEATURES_REGISTRY keywords so keyword-only queries match target modules', () => {
    const pages = buildSearchablePages({ menuSource: MENU_ITEMS, canView: () => true });

    // "pay scale" is a keyword on SALARY_GRADE in featuresRegistry.js, not in its label/url
    const salaryHits = scoreSearchResults(pages, 'pay scale');
    expect(salaryHits.some((p) => p.key === FEATURE_KEYS.SALARY_GRADE)).toBe(true);

    // "rbac" is a keyword on ROLE_MANAGEMENT in featuresRegistry.js
    const rbacHits = scoreSearchResults(pages, 'rbac');
    expect(rbacHits.some((p) => p.key === FEATURE_KEYS.ROLE_MANAGEMENT)).toBe(true);

    // Sub-tab search works for deep-linked Accounting Configuration steps
    const glWiringHits = scoreSearchResults(pages, 'module gl wiring');
    expect(
      glWiringHits.some((p) => p.url === '/accounting/accounting-configuration?step=module-gl')
    ).toBe(true);
  });

  it('auto-indexes permitted hidden MENU_ITEMS sub-tabs and excludes superseded redirect stubs', () => {
    const pages = buildSearchablePages({ menuSource: MENU_ITEMS, canView: () => true });

    // Hidden sub-tabs from MENU_ITEMS are indexed with canonical URLs
    expect(pages.some((p) => p.url === '/accounting/bank-management?tab=accounts')).toBe(true);
    expect(
      pages.some((p) => p.url === '/planning-forecasting/construction?tab=subcontracts&sub_tab=work_orders')
    ).toBe(true);
    expect(
      pages.some((p) => p.url === '/planning-forecasting/structure?tab=hierarchy')
    ).toBe(true);

    // Superseded redirect stubs stay out of search
    expect(pages.some((p) => p.key === 'my-attendance-report')).toBe(false);
    expect(pages.some((p) => p.key === 'hr-dashboard')).toBe(false);
  });

  it('enforces superuser, public-feature, and protected permission gating in canViewSearchItem', () => {
    const payrollItem = {
      key: FEATURE_KEYS.PAYROLL_RUN_MANAGEMENT,
      parentKey: 'payroll',
      moduleKey: 'payroll',
    };
    const settingsProfile = {
      key: 'tab-user-profile',
      parentKey: 'settings',
      moduleKey: 'settings',
    };

    // Superuser always allowed
    expect(
      canViewSearchItem(payrollItem, {
        isSuperUser: true,
        menuPermissions: { payroll: false },
      })
    ).toBe(true);

    // Public profile/settings tab always allowed even with restricted permissions
    expect(
      canViewSearchItem(settingsProfile, {
        isSuperUser: false,
        menuPermissions: { payroll: false },
      })
    ).toBe(true);

    // Denied when user lacks feature or parent grant
    expect(
      canViewSearchItem(payrollItem, {
        isSuperUser: false,
        menuPermissions: { payroll: true, 'payroll-run-management': false },
        protectedPermissionsMap: DEFAULT_PROTECTED_PERMISSIONS,
      })
    ).toBe(false);

    // Allowed when user has both module/parent and feature grant
    expect(
      canViewSearchItem(payrollItem, {
        isSuperUser: false,
        menuPermissions: { payroll: true, 'payroll-run-management': true },
        protectedPermissionsMap: DEFAULT_PROTECTED_PERMISSIONS,
      })
    ).toBe(true);
  });
});
