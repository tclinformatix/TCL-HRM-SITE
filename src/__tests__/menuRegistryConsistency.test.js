import { describe, it, expect } from 'vitest';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import {
  buildMenuTree,
  hiddenItem,
  menuGroup,
  menuItem,
} from '@/assets/data/menuBuilder';
import { PUBLIC_FEATURES } from '@/assets/data/publicFeatures';
import { QUICK_LINKS } from '@/components/dashboard/workspace/payroll/payrollLinks';
import { FEATURES_REGISTRY, FEATURE_KEYS } from '@/config/featuresRegistry';
import { GET as getMenuInitialize } from '@/app/api/menu-initialize/route';

const flattenMenu = (nodes, actualParent = null, out = []) => {
  for (const node of nodes) {
    out.push({
      node,
      actualParent,
      hasChildren: Array.isArray(node.children) && node.children.length > 0,
    });
    if (Array.isArray(node.children)) {
      flattenMenu(node.children, node.key, out);
    }
  }
  return out;
};

const buildRegistryByMenuKey = () => {
  const byKey = new Map();
  for (const feature of Object.values(FEATURES_REGISTRY)) {
    byKey.set(feature.key, feature);
    if (feature.menuKey) {
      byKey.set(feature.menuKey, feature);
    }
  }
  return byKey;
};

describe('Menu & Features Registry Single-Source-of-Truth Guard', () => {
  const flatNodes = flattenMenu(MENU_ITEMS);
  const nonTitleNodes = flatNodes.filter(({ node }) => !node.isTitle);
  const registryByMenuKey = buildRegistryByMenuKey();

  it('contains zero duplicate keys across the entire MENU_ITEMS tree', () => {
    const seen = new Set();
    const duplicates = [];

    for (const { node } of nonTitleNodes) {
      if (seen.has(node.key)) {
        duplicates.push(node.key);
      }
      seen.add(node.key);
    }

    expect(duplicates).toEqual([]);
  });

  it('keeps every node parentKey strictly aligned with its enclosing menuGroup', () => {
    const mismatches = nonTitleNodes
      .filter(({ node, actualParent }) => (node.parentKey || null) !== actualParent)
      .map(({ node, actualParent }) => ({
        key: node.key,
        parentKey: node.parentKey || null,
        actualParent,
      }));

    expect(mismatches).toEqual([]);
  });

  it('resolves every visible MENU_ITEMS leaf from FEATURES_REGISTRY with exact URL parity', () => {
    const visibleLeaves = nonTitleNodes.filter(
      ({ node, hasChildren }) => !hasChildren && !node.hideInMenu
    );
    expect(visibleLeaves.length).toBeGreaterThan(150);

    const missingFromRegistry = [];
    const urlDrifts = [];

    for (const { node } of visibleLeaves) {
      const feature = registryByMenuKey.get(node.key);
      if (!feature) {
        missingFromRegistry.push(node.key);
        continue;
      }
      if (node.url !== feature.url) {
        urlDrifts.push({ key: node.key, menuUrl: node.url, registryUrl: feature.url });
      }
    }

    expect(missingFromRegistry).toEqual([]);
    expect(urlDrifts).toEqual([]);
  });

  it('preserves canonical menuKey aliases for vendor-types and all-asset-return-requests', () => {
    const byKey = new Map(nonTitleNodes.map(({ node }) => [node.key, node]));

    expect(byKey.get('vendor-types')?.url).toBe('/vendor-management/vendor-types');
    expect(byKey.get('all-asset-return-requests')?.url).toBe(
      '/asset-management/all-asset-return-requests'
    );
    expect(byKey.get('portfolio-hierarchy')).toMatchObject({
      parentKey: 'planning-forecasting',
      url: '/planning-forecasting/structure?tab=hierarchy',
      hideInMenu: true,
    });
  });

  // HRM checks these names and roles hold them, but no menu page declares them. Without a
  // hidden entry, `reconcile_permissions` cannot create them on a new database.
  it('declares every permission HRM checks that has no page of its own, hidden and without a URL', () => {
    const byKey = new Map(nonTitleNodes.map(({ node }) => [node.key, node]));
    const expected = {
      'employee-list': 'employees',
      'employee-salary-management': 'employees',
      'employee-loan-request': 'employees',
      'employee-salary-advance-request': 'employees',
      'employee-investment': 'employees',
      'overtime-types': 'attendance',
      'overtime-records': 'attendance',
      'signatory-layers': 'leave-management',
      'hr-leave-requests': 'leave-management',
      'mess-fooding-collection': 'mess-fooding',
      'mess-fooding-disbursement': 'mess-fooding',
      'payment-method-management': 'payroll',
      'payroll-signatory': 'payroll',
      'payroll-approval': 'payroll',
      'salary-allowance-deduction': 'salary',
      'salary-increment-approval': 'salary-appraisal',
      'investment-signatory': 'investment-management',
      'loan-analytics': 'loan',
    };

    for (const [key, parentKey] of Object.entries(expected)) {
      expect(byKey.get(key), key).toMatchObject({ parentKey, hideInMenu: true });
      expect(byKey.get(key).url, key).toBeUndefined();
    }
  });

  it('gates the dashboard quick links with features the menu shows', () => {
    const visible = new Set(
      nonTitleNodes.filter(({ node }) => !node.hideInMenu).map(({ node }) => node.key)
    );
    expect(QUICK_LINKS.map((link) => link.feature).filter((key) => !visible.has(key))).toEqual([]);
  });

  it('self-tests menuBuilder guards against unknown feature keys and duplicate keys', () => {
    expect(() => menuItem('non-existent-feature-key-xyz')).toThrow(/Unknown featureKey/);

    expect(() =>
      buildMenuTree([
        menuGroup('g1', 'Group 1', null, [
          menuItem(FEATURE_KEYS.COMPANY),
          hiddenItem('company', 'Duplicate Company'),
        ]),
      ])
    ).toThrow(/Duplicate menu key "company"/);
  });

  it('keeps /api/menu-initialize aligned with PUBLIC_FEATURES and MENU_ITEMS', async () => {
    const res = await getMenuInitialize();
    const body = await res.json();

    expect(body.success).toBe(true);
    expect(body.publicItems).toEqual(PUBLIC_FEATURES);
    expect(body.features.dashboards.children.some((c) => c.key === 'analytics')).toBe(false);
    expect(body.features.settings).toBeUndefined();
    expect(body.features.employees.children.filter((c) => c.key === 'employee')).toHaveLength(1);
  });

  it('uses valid Iconify prefix:name identifiers across all MENU_ITEMS icons', () => {
    const invalidIcons = nonTitleNodes
      .filter(({ node }) => Boolean(node.icon))
      .filter(({ node }) => !/^[a-z0-9-]+:[a-z0-9-]+$/.test(node.icon))
      .map(({ node }) => ({ key: node.key, icon: node.icon }));

    expect(invalidIcons).toEqual([]);
  });
});
