import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { CrudTabs, useTabNavigation, checkTabPermission } from '@/core';

// Mock next/navigation
const mockSearchParams = new Map();
let mockCurrentUrl = '/salary/test-details/10';
const mockRouterReplace = vi.fn((newUrl) => {
  mockCurrentUrl = newUrl;
});

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => mockSearchParams.get(key) || null,
    toString: () => {
      const entries = Array.from(mockSearchParams.entries());
      return entries.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    },
  }),
  usePathname: () => '/salary/test-details/10',
  useRouter: () => ({
    replace: mockRouterReplace,
    push: vi.fn(),
  }),
}));

const sampleTabs = [
  {
    key: 'overview',
    label: 'Overview',
    icon: 'solar:clipboard-text-broken',
    component: ({ record }) => (
      <div id="overview-content">Overview for {record?.title}</div>
    ),
  },
  {
    key: 'schedule',
    label: 'Recovery Schedule',
    icon: 'solar:calendar-broken',
    badge: (record) => record?.installments?.length,
    permission: (can) => Boolean(can?.viewSchedule),
    component: ({ record }) => (
      <div id="schedule-content">
        Schedule count: {record?.installments?.length}
      </div>
    ),
    headerActions: () => (
      <button type="button" className="btn btn-sm btn-primary">
        Add Installment
      </button>
    ),
  },
  {
    key: 'audit',
    label: 'Audit History',
    icon: 'solar:history-broken',
    permission: 'auditView',
    component: () => <div id="audit-content">Audit trail</div>,
  },
  {
    key: 'hidden_tab',
    label: 'Hidden Tab',
    visible: false,
    component: () => <div>Hidden</div>,
  },
];

describe('useTabNavigation Hook Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockSearchParams.clear();
  });

  it('correctly filters permitted tabs based on permission functions, strings, and visibility', () => {
    const can = { viewSchedule: true, auditView: false };
    const record = { title: 'Loan 1', installments: [1, 2] };

    expect(checkTabPermission(sampleTabs[0], can, record)).toBe(true);
    expect(checkTabPermission(sampleTabs[1], can, record)).toBe(true);
    expect(checkTabPermission(sampleTabs[2], can, record)).toBe(false); // auditView is false
    expect(checkTabPermission(sampleTabs[3], can, record)).toBe(false); // visible is false
  });

  it('initializes with active tab from URL query param', () => {
    mockSearchParams.set('tab', 'schedule');
    const can = { viewSchedule: true };

    let hookResult;
    function TestComponent() {
      hookResult = useTabNavigation({
        tabs: sampleTabs,
        can,
      });
      return null;
    }

    renderToStaticMarkup(<TestComponent />);

    expect(hookResult.activeTab).toBe('schedule');
    expect(hookResult.permittedKeys).toEqual(['overview', 'schedule']);
    expect(hookResult.activeTabConfig.key).toBe('schedule');
  });

  it('safely falls back to defaultTab or first permitted tab when URL param is missing', () => {
    const can = { viewSchedule: true };

    let hookResult;
    function TestComponent() {
      hookResult = useTabNavigation({
        tabs: sampleTabs,
        can,
      });
      return null;
    }

    renderToStaticMarkup(<TestComponent />);

    expect(hookResult.activeTab).toBe('overview');
  });

  it('safely redirects and sanitizes URL when unauthorized tab is visited via deep link', () => {
    // User tries to deep-link to ?tab=audit without permission
    mockSearchParams.set('tab', 'audit');
    const can = { viewSchedule: true, auditView: false };

    let hookResult;
    function TestComponent() {
      hookResult = useTabNavigation({
        tabs: sampleTabs,
        can,
      });
      return null;
    }

    renderToStaticMarkup(<TestComponent />);

    // Active tab falls back to first permitted tab ('overview')
    expect(hookResult.activeTab).toBe('overview');
    expect(hookResult.isTabPermitted('audit')).toBe(false);
  });

  it('keeps only preserveParams + tabKey on tab switch when preserveParams is provided', () => {
    const prevUrl = window.location.href;
    window.history.replaceState(
      {},
      '',
      '/salary/test-details/10?tab=overview&company_id=3&search=Eid&page=2&location_id=7'
    );
    mockSearchParams.set('tab', 'overview');
    mockSearchParams.set('company_id', '3');
    mockSearchParams.set('search', 'Eid');
    mockSearchParams.set('page', '2');
    mockSearchParams.set('location_id', '7');
    mockRouterReplace.mockClear();

    let hookResult;
    function TestComponent() {
      hookResult = useTabNavigation({
        tabs: sampleTabs,
        can: { viewSchedule: true },
        preserveParams: ['company_id', 'company'],
      });
      return null;
    }

    renderToStaticMarkup(<TestComponent />);
    hookResult.setActiveTab('schedule');

    expect(mockRouterReplace).toHaveBeenCalledWith(
      '/salary/test-details/10?company_id=3&tab=schedule',
      { scroll: false }
    );
    window.history.replaceState({}, '', prevUrl);
  });
});

describe('CrudTabs Component Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockSearchParams.clear();
  });

  it('renders permitted tab links, dynamic badges, and hides forbidden/invisible tabs', () => {
    const can = { viewSchedule: true, auditView: false };
    const record = { title: 'Advance Plan', installments: [100, 200, 300] };

    const html = renderToStaticMarkup(
      <CrudTabs
        tabs={sampleTabs}
        can={can}
        record={record}
      />
    );

    // Permitted tabs are visible
    expect(html).toContain('Overview');
    expect(html).toContain('Recovery Schedule');
    expect(html).toContain('3'); // Dynamic badge evaluated from record.installments.length

    // Forbidden & hidden tabs are NOT rendered
    expect(html).not.toContain('Audit History');
    expect(html).not.toContain('Hidden Tab');

    // Default active tab content is mounted
    expect(html).toContain('Overview for Advance Plan');
  });

  it('renders active tab component with injected record and permission props', () => {
    mockSearchParams.set('tab', 'schedule');
    const can = { viewSchedule: true };
    const record = { title: 'Loan 101', installments: [1, 2] };

    const html = renderToStaticMarkup(
      <CrudTabs
        tabs={sampleTabs}
        can={can}
        record={record}
      />
    );

    expect(html).toContain('Schedule count: 2');
    expect(html).toContain('Add Installment'); // Tab-specific header action button
  });

  it('supports custom children render prop function', () => {
    mockSearchParams.set('tab', 'overview');
    const can = { viewSchedule: true };

    const html = renderToStaticMarkup(
      <CrudTabs tabs={sampleTabs} can={can}>
        {({ activeTab }) => (
          <div id="custom-container">Current Active: {activeTab}</div>
        )}
      </CrudTabs>
    );

    expect(html).toContain('Current Active: overview');
    // Single-row scrollable tab strip on narrow screens (no stacked multi-row tabs)
    expect(html).toContain('flex-nowrap');
    expect(html).toContain('text-nowrap');
  });

  it('renders React.memo and React.forwardRef exotic component types cleanly', () => {
    const MemoTab = React.memo(function MemoTabInner({ record }) {
      return <div id="memo-tab">Memo {record?.title}</div>;
    });
    const ForwardRefTab = React.forwardRef(function ForwardRefTabInner({ record }, ref) {
      return (
        <div ref={ref} id="forward-tab">
          Forward {record?.title}
        </div>
      );
    });
    const exoticTabs = [
      { key: 'memo', label: 'Memo Tab', component: MemoTab },
      { key: 'forward', label: 'Forward Tab', component: ForwardRefTab },
    ];

    const htmlMemo = renderToStaticMarkup(
      <CrudTabs tabs={exoticTabs} defaultTab="memo" record={{ title: 'Alpha' }} />
    );
    expect(htmlMemo).toContain('Memo Alpha');

    mockSearchParams.set('tab', 'forward');
    const htmlForward = renderToStaticMarkup(
      <CrudTabs tabs={exoticTabs} defaultTab="memo" record={{ title: 'Beta' }} />
    );
    expect(htmlForward).toContain('Forward Beta');
  });
});
