import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import {
  resolveActiveModuleContext,
  getDefaultRouteForGroup,
} from '@/helpers/Menu';
import { computeVisibleSubMenus } from '@/hooks/useSubMenuOverflow';

let mockPathname = '/dashboards/analytics';
const mockPush = vi.fn();
let mockMenuContext = {
  filteredMenuItems: MENU_ITEMS,
  loading: false,
};
let mockLayoutContext = {
  activeMenuSize: 'default',
};

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/context/MenuPermissionContext', () => ({
  useMenuPermissionContext: () => mockMenuContext,
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => mockLayoutContext,
}));

import TopbarSubMenuNav from '@/components/layout/TopNavigationBar/components/TopbarSubMenuNav';
import TopbarSubMenuOverflow from '@/components/layout/TopNavigationBar/components/TopbarSubMenuOverflow';
import AppMenu from '@/components/layout/VerticalNavigationBar/components/AppMenu';

describe('Navbar Pilled Sub-Menu — Pure Helpers', () => {
  describe('resolveActiveModuleContext', () => {
    it('resolves active group, active item, and visible siblings for a standard module route', () => {
      const ctx = resolveActiveModuleContext(MENU_ITEMS, '/dashboards/analytics');

      expect(ctx.activeGroup?.key).toBe('dashboards');
      expect(ctx.activeItem?.key).toBe('analytics');
      expect(ctx.isTopLevelLeaf).toBe(false);
      expect(ctx.siblingItems.length).toBeGreaterThan(5);
      expect(ctx.siblingItems.some((item) => item.key === 'analytics')).toBe(true);
      // Hidden backend-grant rows must be excluded from visible siblings
      expect(ctx.siblingItems.some((item) => item.hideInMenu === true)).toBe(false);
      expect(ctx.siblingItems.some((item) => item.key === 'hr-dashboard')).toBe(false);
    });

    it('maps employee detail routes (/employees/:id) back to Employee List and Employees siblings', () => {
      const ctx = resolveActiveModuleContext(MENU_ITEMS, '/employees/EMP-42/edit');

      expect(ctx.activeGroup?.key).toBe('employees');
      expect(ctx.activeItem?.url).toBe('/employees/employee-list');
      expect(ctx.siblingItems.length).toBeGreaterThan(1);
    });

    it('identifies top-level leaf items without children (e.g. /settings)', () => {
      const ctx = resolveActiveModuleContext(MENU_ITEMS, '/settings');

      expect(ctx.activeGroup).toBeNull();
      expect(ctx.activeItem?.key).toBe('settings');
      expect(ctx.siblingItems).toEqual([]);
      expect(ctx.isTopLevelLeaf).toBe(true);
    });

    it('returns empty context for unmapped routes', () => {
      const ctx = resolveActiveModuleContext(MENU_ITEMS, '/unknown-module/custom-page');

      expect(ctx.activeGroup).toBeNull();
      expect(ctx.activeItem).toBeNull();
      expect(ctx.siblingItems).toEqual([]);
      expect(ctx.isTopLevelLeaf).toBe(false);
    });

    it('respects RBAC filtered menu items and never leaks unpermitted sibling items', () => {
      const restrictedMenu = [
        {
          key: 'dashboards',
          label: 'Dashboards',
          children: [
            { key: 'analytics', label: 'Employee Workspace', url: '/dashboards/analytics', parentKey: 'dashboards' },
            { key: 'hr-analytics', label: 'HR Analytics', url: '/dashboards/hr-analytics', parentKey: 'dashboards' },
          ],
        },
      ];

      const ctx = resolveActiveModuleContext(restrictedMenu, '/dashboards/analytics');
      expect(ctx.activeGroup?.key).toBe('dashboards');
      expect(ctx.siblingItems.map((i) => i.key)).toEqual(['analytics', 'hr-analytics']);
    });

    it('resolves parent module from fallback tree when navigating to a hideInMenu sub-route, while still scoping siblings to permitted items', () => {
      const permittedMenu = [
        {
          key: 'payroll',
          label: 'Payroll',
          children: [
            { key: 'payroll-settings', label: 'Payroll Settings', url: '/payroll/settings', parentKey: 'payroll' },
            { key: 'tax-management', label: 'Tax Management', url: '/payroll/tax-management', parentKey: 'payroll' },
          ],
        },
      ];

      // Find an actual hideInMenu route under payroll in MENU_ITEMS
      const payrollGroup = MENU_ITEMS.find((m) => m.key === 'payroll');
      const hiddenTaxChild = payrollGroup.children.find((c) => c.hideInMenu && c.url);
      expect(hiddenTaxChild).toBeDefined();

      const ctx = resolveActiveModuleContext(permittedMenu, hiddenTaxChild.url);
      expect(ctx.activeGroup?.key).toBe('payroll');
      expect(ctx.activeItem?.key).toBe(hiddenTaxChild.key);
      expect(ctx.isHiddenActiveItem).toBe(true);
      expect(ctx.siblingItems.map((i) => i.key)).toEqual(['payroll-settings', 'tax-management']);
    });
  });

  describe('getDefaultRouteForGroup', () => {
    const group = {
      key: 'payroll',
      label: 'Payroll',
      children: [
        { key: 'hidden-one', label: 'Hidden', url: '/payroll/hidden', hideInMenu: true },
        { key: 'payroll-settings', label: 'Settings', url: '/payroll/settings' },
        { key: 'pay-period', label: 'Pay Period', url: '/payroll/pay-period' },
        { key: 'bank-advice', label: 'Bank Advice', url: '/payroll/bank-advice' },
      ],
    };

    it('returns the first visible accessible child URL when no last-visited route exists', () => {
      expect(getDefaultRouteForGroup(group, {})).toBe('/payroll/settings');
    });

    it('returns the last-visited child URL when it is still present in permitted children', () => {
      expect(getDefaultRouteForGroup(group, { payroll: '/payroll/bank-advice' })).toBe('/payroll/bank-advice');
    });

    it('falls back to the first visible child if the cached last-visited URL is no longer permitted', () => {
      expect(getDefaultRouteForGroup(group, { payroll: '/payroll/revoked-route' })).toBe('/payroll/settings');
    });

    it('matches cached URLs regardless of trailing slash', () => {
      expect(getDefaultRouteForGroup(group, { payroll: '/payroll/pay-period/' })).toBe('/payroll/pay-period');
    });
  });

  describe('computeVisibleSubMenus (Priority+ Overflow Solver)', () => {
    const items = [
      { key: 'a', label: 'Alpha', url: '/a' },
      { key: 'b', label: 'Beta', url: '/b' },
      { key: 'c', label: 'Gamma', url: '/c' },
      { key: 'd', label: 'Delta', url: '/d' },
      { key: 'e', label: 'Epsilon Long Label', url: '/e' },
      { key: 'f', label: 'Zeta', url: '/f' },
    ];

    const widths = { a: 100, b: 100, c: 100, d: 100, e: 140, f: 100 };

    it('returns all items visible with empty overflow when total width fits container', () => {
      // Total width = 640 + 5*4 = 660
      const res = computeVisibleSubMenus({
        items,
        itemWidths: widths,
        containerWidth: 700,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'b',
      });

      expect(res.visibleItems.map((i) => i.key)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
      expect(res.overflowItems).toEqual([]);
      expect(res.promotedActive).toBe(false);
    });

    it('splits items cleanly and reserves space for overflow trigger when overflowing', () => {
      // containerWidth 500 -> availableForPills = 500 - 60 - 4 = 436
      // a(100)+4+b(100)+4+c(100)+4+d(100) = 412 <= 436; +e(144)=556 > 436
      const res = computeVisibleSubMenus({
        items,
        itemWidths: widths,
        containerWidth: 500,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'b',
      });

      expect(res.visibleItems.map((i) => i.key)).toEqual(['a', 'b', 'c', 'd']);
      expect(res.overflowItems.map((i) => i.key)).toEqual(['e', 'f']);
      expect(res.promotedActive).toBe(false);
    });

    it('promotes a wider active pill from overflow into the visible rail without exceeding width budget', () => {
      // availableForPills = 436; active is e (140px)
      // prefix budget = 436 - 140 - 4 = 292 -> fits a(100) + 4 + b(100) = 204 (c would be 308 > 292)
      // visible = [a, b, e] (total 348 <= 436); overflow = [c, d, f] in natural order
      const res = computeVisibleSubMenus({
        items,
        itemWidths: widths,
        containerWidth: 500,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'e',
      });

      expect(res.visibleItems.map((i) => i.key)).toEqual(['a', 'b', 'e']);
      expect(res.overflowItems.map((i) => i.key)).toEqual(['c', 'd', 'f']);
      expect(res.promotedActive).toBe(true);
    });

    it('promotes a standard-width active pill from overflow into the last visible slot', () => {
      // availableForPills = 436; active is f (100px)
      // prefix budget = 436 - 100 - 4 = 332 -> fits a+b+c = 308
      const res = computeVisibleSubMenus({
        items,
        itemWidths: widths,
        containerWidth: 500,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'f',
      });

      expect(res.visibleItems.map((i) => i.key)).toEqual(['a', 'b', 'c', 'f']);
      expect(res.overflowItems.map((i) => i.key)).toEqual(['d', 'e']);
      expect(res.promotedActive).toBe(true);
    });

    it('handles single-item modules with no overflow', () => {
      const single = [{ key: 'gen', label: 'Generate Documents', url: '/core-hr/generate-documents' }];
      const res = computeVisibleSubMenus({
        items: single,
        itemWidths: { gen: 150 },
        containerWidth: 400,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'gen',
      });

      expect(res.visibleItems.map((i) => i.key)).toEqual(['gen']);
      expect(res.overflowItems).toEqual([]);
    });

    it('handles unmeasured containerWidth=0 gracefully for SSR initial render', () => {
      const res = computeVisibleSubMenus({
        items,
        itemWidths: {},
        containerWidth: 0,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'a',
      });

      expect(res.visibleItems).toEqual(items);
      expect(res.overflowItems).toEqual([]);
      expect(res.isMeasured).toBe(false);
    });

    it('handles very tight container width by pinning only the active item when prefix cannot fit', () => {
      // containerWidth = 220 -> availableForPills = 220 - 60 - 4 = 156 -> fits only e (140)
      const res = computeVisibleSubMenus({
        items,
        itemWidths: widths,
        containerWidth: 220,
        overflowTriggerWidth: 60,
        gap: 4,
        activeKey: 'e',
      });

      expect(res.visibleItems.map((i) => i.key)).toEqual(['e']);
      expect(res.overflowItems.map((i) => i.key)).toEqual(['a', 'b', 'c', 'd', 'f']);
      expect(res.promotedActive).toBe(true);
    });
  });

  describe('TopbarSubMenuNav & TopbarSubMenuOverflow Components', () => {
    beforeEach(() => {
      mockPathname = '/dashboards/analytics';
      mockMenuContext = {
        filteredMenuItems: MENU_ITEMS.filter((item) => item.isTitle || !item.hideInMenu).map((item) =>
          item.children
            ? { ...item, children: item.children.filter((c) => !c.hideInMenu) }
            : item
        ),
        loading: false,
      };
      mockLayoutContext = { activeMenuSize: 'default' };
    });

    it('renders module sub-menu pills with aria-current="page" on the active pill', () => {
      const html = renderToStaticMarkup(<TopbarSubMenuNav />);

      expect(html).toContain('topbar-submenu-rail');
      expect(html).toContain('Employee Workspace');
      expect(html).toContain('HR Analytics');
      expect(html).toContain('aria-current="page"');
      expect(html).toContain('topbar-submenu-pill is-active');
      expect(html).not.toContain('My Attendance Report');
    });

    it('renders skeleton pills while permissions are loading initially', () => {
      mockMenuContext = { filteredMenuItems: [], loading: true };
      const html = renderToStaticMarkup(<TopbarSubMenuNav />);

      expect(html).toContain('topbar-submenu-skeleton');
      expect(html).toContain('aria-busy="true"');
    });

    it('falls back to TopbarPageTitle for top-level leaf routes like /settings', () => {
      mockPathname = '/settings';
      const html = renderToStaticMarkup(<TopbarSubMenuNav />);

      expect(html).toContain('Settings');
      expect(html).not.toContain('topbar-submenu-rail');
    });

    it('renders the overflow trigger pill with +N count badge', () => {
      const overflowItems = [
        { key: 'a', label: 'Finance Analytics', url: '/dashboards/finance' },
        { key: 'b', label: 'Inventory Analytics', url: '/dashboards/inventory' },
        { key: 'c', label: 'Approval Reports', url: '/dashboards/approvals' },
      ];

      const html = renderToStaticMarkup(
        <TopbarSubMenuOverflow items={overflowItems} moduleLabel="Dashboards" variant="more" />
      );

      expect(html).toContain('topbar-submenu-more-btn');
      expect(html).toContain('+3');
      expect(html).toContain('aria-haspopup="menu"');
    });
  });

  describe('AppMenu Flat Desktop Module Rail', () => {
    beforeEach(() => {
      mockPathname = '/dashboards/analytics';
      mockLayoutContext = { activeMenuSize: 'default' };
    });

    it('renders top-level modules as flat direct links without vertical sub-menu accordions on desktop', () => {
      const filtered = MENU_ITEMS.map((item) =>
        item.children ? { ...item, children: item.children.filter((c) => !c.hideInMenu) } : item
      );
      const html = renderToStaticMarkup(<AppMenu menuItems={filtered} />);

      expect(html).toContain('Dashboards');
      expect(html).toContain('Business &amp; Company');
      expect(html).toContain('href="/dashboards/analytics"');
      expect(html).toContain('nav-link active');
      // No vertical sub-menu expansion or dropdown chevrons on desktop
      expect(html).not.toContain('sub-navbar-nav');
      expect(html).not.toContain('menu-arrow');
    });
  });

  describe('TopbarSubMenuOverflow Interactive Popover (DOM)', () => {
    let container;
    let root;

    beforeEach(() => {
      globalThis.IS_REACT_ACT_ENVIRONMENT = true;
      mockPush.mockReset();
      mockPathname = '/sales-management/quotations';
      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);
    });

    afterEach(() => {
      act(() => {
        root.unmount();
      });
      container.remove();
      globalThis.IS_REACT_ACT_ENVIRONMENT = false;
    });

    const largeOverflowItems = Array.from({ length: 10 }, (_, idx) => ({
      key: `sales-${idx + 1}`,
      label: idx === 7 ? 'Credit Notes' : `Sales Menu ${idx + 1}`,
      url: `/sales-management/item-${idx + 1}`,
    }));

    it('opens portal popover on click, displays quick filter for >7 items, filters items, navigates via keyboard Enter, and closes on Escape', () => {
      act(() => {
        root.render(
          <TopbarSubMenuOverflow
            items={largeOverflowItems}
            activeKey="sales-1"
            moduleLabel="Sales Management"
            variant="more"
          />
        );
      });

      const trigger = container.querySelector('.topbar-submenu-more-btn');
      expect(trigger).not.toBeNull();
      expect(trigger.textContent).toContain('+10');
      expect(document.body.querySelector('.topbar-submenu-popover')).toBeNull();

      // Open popover
      act(() => {
        trigger.click();
      });

      const popover = document.body.querySelector('.topbar-submenu-popover');
      expect(popover).not.toBeNull();
      expect(popover.querySelectorAll('.topbar-submenu-popover-item').length).toBe(10);

      // Quick filter should appear when > 7 overflow items
      const filterInput = popover.querySelector('.topbar-submenu-filter-input');
      expect(filterInput).not.toBeNull();

      // Filter down to "Credit Notes"
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      ).set;
      act(() => {
        nativeInputValueSetter.call(filterInput, 'credit');
        filterInput.dispatchEvent(new Event('input', { bubbles: true }));
      });

      const filteredRows = popover.querySelectorAll('.topbar-submenu-popover-item');
      expect(filteredRows.length).toBe(1);
      expect(filteredRows[0].textContent).toContain('Credit Notes');

      // Press Enter to navigate to highlighted item
      act(() => {
        popover.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });

      expect(mockPush).toHaveBeenCalledWith('/sales-management/item-8');
      expect(document.body.querySelector('.topbar-submenu-popover')).toBeNull();

      // Reopen and close with Escape
      act(() => {
        trigger.click();
      });
      const reopened = document.body.querySelector('.topbar-submenu-popover');
      expect(reopened).not.toBeNull();

      act(() => {
        reopened.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      expect(document.body.querySelector('.topbar-submenu-popover')).toBeNull();
    });

    it('renders mobile active-pill dropdown switcher and closes on outside mousedown', () => {
      const mobileItems = [
        { key: 'a', label: 'Employee Workspace', url: '/dashboards/analytics' },
        { key: 'b', label: 'HR Analytics', url: '/dashboards/hr-analytics' },
      ];

      act(() => {
        root.render(
          <TopbarSubMenuOverflow
            items={mobileItems}
            activeKey="a"
            activeLabel="Employee Workspace"
            moduleLabel="Dashboards"
            variant="mobile"
          />
        );
      });

      const mobileBtn = container.querySelector('.topbar-submenu-mobile-trigger');
      expect(mobileBtn).not.toBeNull();
      expect(mobileBtn.textContent).toContain('Employee Workspace');

      act(() => {
        mobileBtn.click();
      });
      expect(document.body.querySelector('.topbar-submenu-popover')).not.toBeNull();

      // Outside click closes popover
      act(() => {
        document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      });
      expect(document.body.querySelector('.topbar-submenu-popover')).toBeNull();
    });
  });
});
