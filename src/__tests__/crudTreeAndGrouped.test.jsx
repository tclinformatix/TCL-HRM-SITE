// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import {
  useLazyTree,
  CrudTreeTable,
  CrudGroupedTable,
  CrudTreeListPage,
  CrudListPage,
  normalizeTreeId,
  unwrapTreeItems,
  buildTreeFromFlat,
  flattenVisibleTree,
  groupRootsBy,
  groupRecordsBy,
  normalizeGroupedSections,
} from '@/core';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Stable next/navigation mock
const mockRouterPush = vi.fn();
const mockRouterReplace = vi.fn();
const mockRouter = { push: mockRouterPush, replace: mockRouterReplace, back: vi.fn() };
const mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/accounting/chart-of-accounts',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('nprogress', () => ({
  default: { start: vi.fn(), done: vi.fn() },
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => ({ theme: 'light' }),
}));

vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: () => ({
    loading: false,
    can: { view: true, create: true, update: true, delete: true, auditViewModel: true },
  }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

vi.mock('@/components/bulk/BulkUploadModal', () => ({
  default: ({ show, settings }) =>
    show ? <div data-testid="mock-bulk-upload-modal">{settings}</div> : null,
}));
vi.mock('@/components/bulk/BulkJobHistoryModal', () => ({
  default: () => null,
}));

vi.mock('@/core/hooks/useRecordActions', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    ModuleActionModals: () => <div data-testid="mock-action-modals" />,
  };
});

const flushAsync = async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
};

describe('Arch G Core Engine — treeHelpers', () => {
  it('normalizes numeric/string IDs and unwraps flat & paginated responses', () => {
    expect(normalizeTreeId(42)).toBe('42');
    expect(normalizeTreeId('abc')).toBe('abc');
    expect(normalizeTreeId('')).toBeNull();
    expect(normalizeTreeId(null)).toBeNull();

    expect(unwrapTreeItems([{ id: 1 }])).toMatchObject({
      items: [{ id: 1 }],
      hasMore: false,
      nextPage: null,
      totalCount: 1,
    });

    const paginated = unwrapTreeItems({
      results: [{ id: 10 }, { id: 11 }],
      pagination: { current_page: 1, total_pages: 3, total_records: 25 },
    });
    expect(paginated).toMatchObject({
      items: [{ id: 10 }, { id: 11 }],
      hasMore: true,
      nextPage: 2,
      currentPage: 1,
      totalPages: 3,
      totalCount: 25,
    });
  });

  it('builds normalized trees from both flat parent_id lists and nested children trees', () => {
    const flat = [
      { id: 1, name: 'Assets', parent: null },
      { id: 2, name: 'Current Assets', parent: 1 },
      { id: 3, name: 'Cash', parent: 2 },
      { id: 9, name: 'Orphan Matched Child', parent: 999 },
    ];
    const built = buildTreeFromFlat(flat);
    expect(built.rootIds).toEqual(['1', '9']);
    expect(built.childrenByParent['1']).toEqual(['2']);
    expect(built.childrenByParent['2']).toEqual(['3']);
    expect(built.expandedIds.has('1')).toBe(true);
    expect(built.expandedIds.has('2')).toBe(true);
    expect(built.expandedIds.has('3')).toBe(false);

    const nested = [
      {
        id: 'p1',
        name: 'Portfolio A',
        children: [{ id: 'pr1', name: 'Program 1' }],
      },
    ];
    const nestedBuilt = buildTreeFromFlat(nested);
    expect(nestedBuilt.rootIds).toEqual(['p1']);
    expect(nestedBuilt.childrenByParent['p1']).toEqual(['pr1']);
  });

  it('flattens visible tree rows with cycle safety and optional load-more rows', () => {
    const flatRows = flattenVisibleTree({
      rootIds: ['1'],
      nodesById: {
        '1': { id: 1, name: 'Portfolio 1', has_children: true },
        '2': { id: 2, name: 'Program 1', has_children: false },
      },
      childrenByParent: {
        '1': ['2', '1'], // Intentional cycle back to 1
      },
      expandedIds: new Set(['1']),
      childPaginationByParent: {
        '1': { page: 1, nextPage: 2, hasMore: true },
      },
      includeLoadMoreRows: true,
    });

    expect(flatRows).toHaveLength(3);
    expect(flatRows[0]).toMatchObject({ id: 1, level: 0, has_children: true });
    expect(flatRows[1]).toMatchObject({ id: 2, level: 1, has_children: false });
    expect(flatRows[2]).toMatchObject({ _isLoadMoreRow: true, _parentId: '1', level: 1 });
  });

  it('buckets root nodes with groupRootsBy (COA mother vs entity pattern)', () => {
    const roots = [
      { id: 1, name: 'Mother Assets', is_mother_coa: true },
      { id: 2, name: 'Entity Cash', is_mother_coa: false },
    ];
    const buckets = groupRootsBy(roots, (n) => (n.is_mother_coa ? 'mother' : 'entity'));
    expect(buckets.mother).toHaveLength(1);
    expect(buckets.entity).toHaveLength(1);
  });

  it('auto-groups flat records with exact erpMoney subtotals and normalizes nested Budget sections', () => {
    const rows = [
      { id: 1, type: 'material', amount: 0.1, qty: 2 },
      { id: 2, type: 'material', amount: 0.2, qty: 3 },
      { id: 3, type: 'labor', amount: 150.25, qty: 1 },
    ];
    const groups = groupRecordsBy(rows, {
      groupBy: 'type',
      labelMap: { material: 'Materials', labor: 'Labor' },
      computeSubtotal: { amount: 'sum', qty: 'sum', avgAmount: (r) => r.length },
    });

    expect(groups).toHaveLength(2);
    expect(groups[0].label).toBe('Materials');
    expect(groups[0].count).toBe(2);
    // Exact decimal math: 0.1 + 0.2 === 0.3 (no 0.30000000000000004 drift)
    expect(groups[0].subtotal.amount).toBe(0.3);
    expect(groups[0].subtotal.qty).toBe(5);

    const budgetSections = {
      material: {
        categories: [
          { name: 'Cement', data: [{ id: 1 }, { id: 2 }] },
          { name: 'Steel', data: [{ id: 3 }] },
        ],
      },
      labor: {
        categories: [{ name: 'Masons', data: [{ id: 4 }] }],
      },
    };
    const normalized = normalizeGroupedSections(budgetSections, {
      labelMap: { material: 'Material Costs', labor: 'Labor Costs' },
    });
    expect(normalized).toHaveLength(2);
    expect(normalized[0]).toMatchObject({ key: 'material', label: 'Material Costs', count: 3 });
    expect(normalized[1]).toMatchObject({ key: 'labor', label: 'Labor Costs', count: 1 });
  });
});

describe('Arch G Core Engine — useLazyTree Hook', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('supports controlled roots, lazy toggle caching, paginated loadMoreChildren, and reloadParent', async () => {
    const fetchChildren = vi.fn(async (parent, { page }) => {
      if (String(parent.id) === '1' && page === 1) {
        return {
          results: [{ id: 101, name: 'Child 1A', has_children: false }],
          pagination: { current_page: 1, total_pages: 2, total_records: 2 },
        };
      }
      if (String(parent.id) === '1' && page === 2) {
        return {
          results: [{ id: 102, name: 'Child 1B', has_children: false }],
          pagination: { current_page: 2, total_pages: 2, total_records: 2 },
        };
      }
      return [];
    });

    const initialRoots = [
      { id: 1, name: 'Root 1', has_children: true },
      { id: 2, name: 'Root 2', has_children: false },
    ];

    let treeApi;
    function Harness({ roots }) {
      treeApi = useLazyTree({
        roots,
        fetchChildren,
        includeLoadMoreRows: true,
      });
      return null;
    }

    await act(async () => {
      root.render(<Harness roots={initialRoots} />);
    });

    expect(treeApi.flatRows.map((r) => r.name)).toEqual(['Root 1', 'Root 2']);

    // Expand Root 1 -> fetches page 1 + appends synthetic load-more row
    await act(async () => {
      await treeApi.toggle(initialRoots[0]);
    });
    expect(fetchChildren).toHaveBeenCalledTimes(1);
    expect(treeApi.isExpanded(1)).toBe(true);
    expect(treeApi.hasMoreChildren(1)).toBe(true);
    expect(treeApi.flatRows.map((r) => r.name || 'LOAD_MORE')).toEqual([
      'Root 1',
      'Child 1A',
      'LOAD_MORE',
      'Root 2',
    ]);

    // Collapse & re-expand -> uses cache (still 1 fetch call!)
    await act(async () => {
      await treeApi.toggle(initialRoots[0]);
    });
    expect(treeApi.isExpanded(1)).toBe(false);
    await act(async () => {
      await treeApi.toggle(initialRoots[0]);
    });
    expect(fetchChildren).toHaveBeenCalledTimes(1);

    // Load page 2 of children -> appends Child 1B and clears load-more row
    await act(async () => {
      await treeApi.loadMoreChildren(1);
    });
    expect(fetchChildren).toHaveBeenCalledTimes(2);
    expect(treeApi.hasMoreChildren(1)).toBe(false);
    expect(treeApi.flatRows.map((r) => r.name)).toEqual(['Root 1', 'Child 1A', 'Child 1B', 'Root 2']);

    // reloadParent forces fresh page 1 fetch
    await act(async () => {
      await treeApi.reloadParent(1);
    });
    expect(fetchChildren).toHaveBeenCalledTimes(3);
  });

  it('supports imperative loadRoots, expandAll (fetchAll + recursive fallback), search, clearSearch, and upsert/remove', async () => {
    const fetchRoots = vi.fn(async () => [
      { id: '1', name: 'Assets', has_children: true },
    ]);
    const fetchAll = vi.fn(async () => [
      { id: '1', name: 'Assets', parent: null },
      { id: '2', name: 'Bank', parent: '1' },
      { id: '3', name: 'Checking', parent: '2' },
    ]);
    const searchTree = vi.fn(async (q) => [
      { id: '1', name: 'Assets', parent: null },
      { id: '3', name: `Match ${q}`, parent: '1' },
    ]);

    let treeApi;
    function Harness() {
      treeApi = useLazyTree({ fetchRoots, fetchAll, searchTree });
      return null;
    }

    await act(async () => {
      root.render(<Harness />);
    });

    await act(async () => {
      await treeApi.loadRoots({ company: 'c1' });
    });
    expect(treeApi.rootNodes).toHaveLength(1);

    await act(async () => {
      await treeApi.expandAll();
    });
    expect(fetchAll).toHaveBeenCalledWith({ company: 'c1' });
    expect(treeApi.flatRows.map((r) => `${r.level}:${r.name}`)).toEqual([
      '0:Assets',
      '1:Bank',
      '2:Checking',
    ]);

    await act(async () => {
      treeApi.collapseAll();
    });
    expect(treeApi.flatRows).toHaveLength(1);

    await act(async () => {
      await treeApi.search('Checking');
    });
    expect(treeApi.searchMode).toBe(true);
    expect(treeApi.isExpanded('1')).toBe(true);
    expect(treeApi.flatRows.map((r) => r.name)).toEqual(['Assets', 'Match Checking']);

    await act(async () => {
      await treeApi.clearSearch();
    });
    expect(treeApi.searchMode).toBe(false);
    expect(treeApi.flatRows.map((r) => r.name)).toEqual(['Assets']);

    // Local upsert & remove updates parent's has_children cleanly
    await act(async () => {
      await treeApi.expandAll();
    });
    await act(async () => {
      treeApi.removeNode('3');
    });
    expect(treeApi.getNode('3')).toBeNull();
    expect(treeApi.getNode('2').has_children).toBe(false);
  });

  it('expands recursively via fetchChildren when fetchAll is omitted', async () => {
    const fetchChildren = vi.fn(async (node) => {
      if (String(node.id) === '1') return [{ id: '1-1', name: 'Sub', has_children: true }];
      if (String(node.id) === '1-1') return [{ id: '1-1-1', name: 'Leaf', has_children: false }];
      return [];
    });

    let treeApi;
    function Harness() {
      treeApi = useLazyTree({
        roots: [{ id: '1', name: 'Top', has_children: true }],
        fetchChildren,
      });
      return null;
    }

    await act(async () => {
      root.render(<Harness />);
    });

    await act(async () => {
      await treeApi.expandAll();
    });

    expect(treeApi.flatRows.map((r) => `${r.level}:${r.name}`)).toEqual([
      '0:Top',
      '1:Sub',
      '2:Leaf',
    ]);
  });
});

describe('Arch G Core Engine — Interactive DOM (CrudTreeTable, CrudGroupedTable, CrudTreeListPage)', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('CrudTreeTable renders indented hierarchy, toggles expand without bubbling row click, and loads more children', async () => {
    const onRowClick = vi.fn();
    const fetchChildren = vi.fn(async (parent, { page }) => {
      if (page === 1) {
        return {
          results: [{ id: 10, code: '1010', name: 'Cash on Hand', has_children: false }],
          pagination: { current_page: 1, total_pages: 2, total_records: 2 },
        };
      }
      return {
        results: [{ id: 11, code: '1020', name: 'Bank Balance', has_children: false }],
        pagination: { current_page: 2, total_pages: 2, total_records: 2 },
      };
    });

    function TreeDemo() {
      const tree = useLazyTree({
        roots: [{ id: 1, code: '1000', name: 'Assets', has_children: true }],
        fetchChildren,
        includeLoadMoreRows: true,
      });

      return (
        <CrudTreeTable
          title="Chart of Accounts"
          tree={tree}
          treeKey="name"
          columns={[
            { key: 'code', label: 'Code', isCode: true },
            { key: 'name', label: 'Account Name' },
          ]}
          onRowClick={onRowClick}
          isNavigation={false}
        />
      );
    }

    await act(async () => {
      root.render(<TreeDemo />);
    });
    await flushAsync();

    expect(container.textContent).toContain('Chart of Accounts');
    expect(container.textContent).toContain('Assets');

    // Click expand chevron — must NOT trigger onRowClick
    const expandBtn = container.querySelector('button[aria-label="Expand branch"]');
    expect(expandBtn).not.toBeNull();
    expect(expandBtn.getAttribute('aria-expanded')).toBe('false');

    await act(async () => {
      expandBtn.click();
    });
    await flushAsync();

    expect(onRowClick).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Cash on Hand');
    expect(container.textContent).toContain('Load more items');

    // Verify child row level & indentation
    const childRow = container.querySelector('tr[data-tree-node-id="10"]');
    expect(childRow?.getAttribute('data-tree-level')).toBe('1');

    // Click Load more items -> loads Bank Balance
    const loadMoreBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Load more items')
    );
    await act(async () => {
      loadMoreBtn.click();
    });
    await flushAsync();
    expect(container.textContent).toContain('Bank Balance');

    // Click child row body -> triggers onRowClick
    await act(async () => {
      childRow.click();
    });
    expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: 10 }), expect.anything());

    // Collapse All button collapses back to 1 root row
    const collapseAllBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Collapse All')
    );
    await act(async () => {
      collapseAllBtn.click();
    });
    expect(container.querySelector('tr[data-tree-node-id="10"]')).toBeNull();
  });

  it('CrudGroupedTable auto-groups rows with exact subtotal footer, supports collapse toggles, and renders custom sections', async () => {
    const records = [
      { id: 1, category: 'mat', name: 'Cement', total: 100.1 },
      { id: 2, category: 'mat', name: 'Sand', total: 200.2 },
      { id: 3, category: 'lab', name: 'Mason', total: 500 },
    ];

    await act(async () => {
      root.render(
        <CrudGroupedTable
          title="Budget Breakdown"
          data={records}
          groupBy="category"
          labelMap={{ mat: 'Materials', lab: 'Labor' }}
          computeSubtotal={{ total: 'sum' }}
          columns={[
            { key: 'name', label: 'Item' },
            { key: 'total', label: 'Total', align: 'end' },
          ]}
          pageTotalComponent={<div data-testid="page-total">Grand Total: 800.30</div>}
        />
      );
    });

    expect(container.textContent).toContain('Budget Breakdown');
    expect(container.textContent).toContain('3 records');
    expect(container.textContent).toContain('Materials');
    expect(container.textContent).toContain('2 items');
    expect(container.textContent).toContain('Subtotal (Materials)');
    expect(container.textContent).toContain('300.30');
    expect(container.querySelector('[data-testid="page-total"]')?.textContent).toContain('800.30');

    // Toggle first group header collapsed
    const matHeader = container.querySelector('[data-group-key="mat"] [role="button"]');
    expect(matHeader.getAttribute('aria-expanded')).toBe('true');
    await act(async () => {
      matHeader.click();
    });
    expect(matHeader.getAttribute('aria-expanded')).toBe('false');

    // Custom section renderer mode (Budget Items pattern) + requireCompany guard
    await act(async () => {
      root.render(
        <CrudGroupedTable
          title="Budget Items"
          requireCompany={true}
          company=""
          selectCompanyText="Pick a company first."
          sections={{}}
        />
      );
    });
    expect(container.textContent).toContain('Pick a company first.');
  });

  it('CrudListPage viewMode="tree"|"grouped" and CrudTreeListPage allowFlatToggle work seamlessly', async () => {
    const onViewModeChange = vi.fn();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const mockCrud = {
      company: 'comp-1',
      companyLoading: false,
      apiError: null,
      tableProps: {
        data: [{ id: 99, name: 'Flat Row Only' }],
        tableLoading: false,
        pagination: { currentPage: 1, totalPage: 1, totalRecords: 1 },
      },
      filterProps: {},
      totalFilterCount: 0,
      activeFilterCount: 0,
      handleResetFilters: vi.fn(),
      handleView: vi.fn(),
      refetch: vi.fn(),
      recordActions: { modelHistoryModal: { show: vi.fn() } },
    };

    const config = {
      title: 'Work Breakdown Structure',
      modelName: 'WBS Item',
      isNavigation: false,
      headerActions: ['create'],
    };

    function TreePageDemo() {
      const tree = useLazyTree({
        roots: [{ id: 1, name: 'Phase 1 Root', has_children: false }],
      });
      return (
        <QueryClientProvider client={queryClient}>
          <CrudTreeListPage
            config={config}
            crud={mockCrud}
            tree={tree}
            treeKey="name"
            allowFlatToggle={true}
            onViewModeChange={onViewModeChange}
            columns={[{ key: 'name', label: 'Title' }]}
          />
        </QueryClientProvider>
      );
    }

    await act(async () => {
      root.render(<TreePageDemo />);
    });
    await flushAsync();

    // In Tree mode, renders tree.flatRows ('Phase 1 Root'), NOT shadowed by crud.tableProps.data ('Flat Row Only')
    expect(container.textContent).toContain('Phase 1 Root');
    expect(container.textContent).not.toContain('Flat Row Only');

    // Switch to Flat mode via segmented toggle
    const flatBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent.trim() === 'Flat'
    );
    expect(flatBtn).not.toBeNull();

    await act(async () => {
      flatBtn.click();
    });
    expect(onViewModeChange).toHaveBeenCalledWith('table');
    expect(container.textContent).toContain('Flat Row Only');

    // Verify CrudListPage viewMode="grouped" directly
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <CrudListPage
            config={config}
            crud={mockCrud}
            viewMode="grouped"
            columns={[{ key: 'name', label: 'Title' }]}
            groupedProps={{
              sections: {
                direct: { label: 'Direct Costs', rows: [{ id: 1, name: 'Concrete' }] },
              },
            }}
          />
        </QueryClientProvider>
      );
    });
    expect(container.textContent).toContain('Direct Costs');
    expect(container.textContent).toContain('Concrete');
  });
});
