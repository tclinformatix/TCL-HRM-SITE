import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { CrudSubTable, useSubTableState } from '@/core';

// Mock next/navigation
const mockSearchParams = new Map();
const mockPatchUrl = vi.fn();

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => mockSearchParams.get(key) || null,
    toString: () => '',
  }),
  usePathname: () => '/salary/test-details/10',
  useRouter: () => ({
    replace: vi.fn(),
    push: vi.fn(),
  }),
}));

vi.mock('@/core/hooks/useUrlFilter', () => ({
  default: () => mockPatchUrl,
  useUrlFilter: () => mockPatchUrl,
}));

const sampleEmployees = [
  { employee_id: 'EMP001', name: 'Alice Smith', dept: 'Engineering' },
  { employee_id: 'EMP002', name: 'Bob Jones', dept: 'Finance' },
  { employee_id: 'EMP003', name: 'Charlie Brown', dept: 'Engineering' },
  { employee_id: 'EMP004', name: 'Diana Prince', dept: 'HR' },
  { employee_id: 'EMP005', name: 'Edward Norton', dept: 'Finance' },
  { employee_id: 'EMP006', name: 'Fiona Apple', dept: 'Engineering' },
];

describe('useSubTableState Hook Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockSearchParams.clear();
  });

  it('correctly reads namespaced URL parameters on initial load', () => {
    mockSearchParams.set('exemptions_page', '2');
    mockSearchParams.set('exemptions_page_size', '2');
    mockSearchParams.set('exemptions_search', 'Brown');

    let stateResult;
    function TestHookComponent() {
      stateResult = useSubTableState({
        tableKey: 'exemptions',
        data: sampleEmployees,
        rowKey: 'employee_id',
        defaultPageSize: 2,
        searchKeys: ['name', 'employee_id'],
      });
      return null;
    }

    renderToStaticMarkup(<TestHookComponent />);

    expect(stateResult.currentPage).toBe(1); // Charlie Brown is 1 match, so only 1 page
    expect(stateResult.searchText).toBe('Brown');
    expect(stateResult.totalRecords).toBe(1);
    expect(stateResult.records[0].name).toBe('Charlie Brown');
  });

  it('isolates multiple sub-tables on the same URL without parameter collision', () => {
    mockSearchParams.set('allowances_page', '2');
    mockSearchParams.set('allowances_page_size', '5');
    mockSearchParams.set('deductions_page', '3');
    mockSearchParams.set('deductions_page_size', '10');

    let allowancesState;
    let deductionsState;

    function MultiTableComponent() {
      allowancesState = useSubTableState({
        tableKey: 'allowances',
        data: Array.from({ length: 20 }, (_, i) => ({ id: `all-${i + 1}` })),
        defaultPageSize: 5,
      });

      deductionsState = useSubTableState({
        tableKey: 'deductions',
        data: Array.from({ length: 40 }, (_, i) => ({ id: `ded-${i + 1}` })),
        defaultPageSize: 10,
      });

      return null;
    }

    renderToStaticMarkup(<MultiTableComponent />);

    // Table 1 (Allowances)
    expect(allowancesState.currentPage).toBe(2);
    expect(allowancesState.pageSize).toBe(5);
    expect(allowancesState.records[0].id).toBe('all-6');

    // Table 2 (Deductions)
    expect(deductionsState.currentPage).toBe(3);
    expect(deductionsState.pageSize).toBe(10);
    expect(deductionsState.records[0].id).toBe('ded-21');
  });

  it('slices data in-memory when paginated', () => {
    let stateResult;
    function TestHookComponent() {
      stateResult = useSubTableState({
        tableKey: 'test',
        data: sampleEmployees,
        defaultPageSize: 2,
        syncUrl: false,
      });
      return null;
    }

    renderToStaticMarkup(<TestHookComponent />);

    expect(stateResult.totalRecords).toBe(6);
    expect(stateResult.totalPages).toBe(3);
    expect(stateResult.records).toHaveLength(2);
    expect(stateResult.records[0].employee_id).toBe('EMP001');
    expect(stateResult.records[1].employee_id).toBe('EMP002');
  });
});

describe('CrudSubTable Component Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockSearchParams.clear();
  });

  it('renders card header with title, icon, count badge, and search box', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="exemptions"
        title="Exempted Employees"
        titleIcon="solar:users-group-two-rounded-broken"
        data={sampleEmployees}
        rowKey="employee_id"
        searchable
        searchKeys={['name', 'employee_id']}
        columns={[
          { key: 'employee_id', label: 'ID' },
          { key: 'name', label: 'Full Name' },
        ]}
      />
    );

    expect(html).toContain('Exempted Employees');
    expect(html).toContain('6 records');
    expect(html).toContain('Full Name');
    expect(html).toContain('EMP001');
    expect(html).toContain('type="search"');
    expect(html).toContain('table-search-box');
  });

  it('renders selection checkboxes and bulk actions toolbar when selectable is true', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="exemptions"
        title="Exempted Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        selectable={true}
        columns={[{ key: 'name', label: 'Full Name' }]}
        bulkActions={({ count }) => (
          <button type="button" className="bulk-remove-btn">
            Remove ({count})
          </button>
        )}
      />
    );

    // Select all checkbox in the header
    expect(html).toContain('aria-label="Select All"');
    // Row checkboxes
    expect(html).toContain('type="checkbox"');
  });

  it('renders row action buttons with tooltips and variants', () => {
    const handleRemove = vi.fn();

    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="exemptions"
        title="Exempted Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        columns={[{ key: 'name', label: 'Full Name' }]}
        rowActions={[
          {
            key: 'remove',
            label: 'Remove Exemption',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'danger',
            onClick: handleRemove,
          },
        ]}
      />
    );

    expect(html).toContain('Actions');
    expect(html).toContain('btn-soft-danger');
    expect(html).toContain('title="Remove Exemption"');
  });

  it('renders empty state placeholder and call-to-action button when data is empty', () => {
    const handleAdd = vi.fn();

    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="exemptions"
        title="Exempted Employees"
        data={[]}
        columns={[{ key: 'name', label: 'Full Name' }]}
        emptyText="No exempt employees assigned yet."
        emptyAction={{
          label: 'Add Exempt Employees',
          icon: 'solar:user-plus-broken',
          onClick: handleAdd,
        }}
      />
    );

    expect(html).toContain('No exempt employees assigned yet.');
    expect(html).toContain('Add Exempt Employees');
    expect(html).toContain('0 records');
  });

  it('correctly accepts and resolves tableConfig object with columns, placeholder, and rowActions', () => {
    const handleRemove = vi.fn();
    const mockTableConfig = {
      columns: [
        { key: 'name', label: 'Employee Name' },
        { key: 'dept', label: 'Department Unit' },
      ],
      searchPlaceholder: 'Search employee units...',
      searchKeys: ['name', 'dept'],
      rowActions: [
        {
          key: 'delete',
          label: 'Delete Record',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'danger',
          onClick: handleRemove,
        },
      ],
    };

    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="dept_table"
        title="Department Table"
        data={sampleEmployees}
        rowKey="employee_id"
        tableConfig={mockTableConfig}
        searchable
      />
    );

    expect(html).toContain('Employee Name');
    expect(html).toContain('Department Unit');
    expect(html).toContain('placeholder="Search employee units..."');
    expect(html).toContain('title="Delete Record"');
  });

  it('renders default pagination footer with record summary and PaginationBar out of the box', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="emp_default_page"
        title="Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );

    // Default pagination renders with standard Page indicator pill badge and PaginationBar
    expect(html).toContain('crud-sub-table-pagination');
    expect(html).toContain('rounded-pill px-3 py-1 text-muted fs-12 d-inline-flex align-items-center gap-1');
    expect(html).toContain('Page');
    expect(html).toContain('1</span><span class="text-muted">of</span><span class="fw-semibold text-body-emphasis font-monospace">1');
    expect(html).toContain('Rows per page:');
    expect(html).toContain('pagination-rounded');
  });

  it('supports custom defaultPageSize and renders multi-page badge', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="emp_multi_page"
        title="Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        defaultPageSize={2}
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );

    expect(html).toContain('Page');
    expect(html).toContain('1</span><span class="text-muted">of</span><span class="fw-semibold text-body-emphasis font-monospace">3');
  });

  it('supports serverPagination and totalCount without re-slicing pre-paginated payloads', () => {
    const serverPageData = [
      { employee_id: 'EMP101', name: 'Server Page Employee' },
    ];

    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="emp_server_page"
        title="Server Paginated Employees"
        data={serverPageData}
        totalCount={50}
        serverPagination={true}
        defaultPageSize={10}
        rowKey="employee_id"
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );

    expect(html).toContain('Server Page Employee');
    expect(html).toContain('1</span><span class="text-muted">of</span><span class="fw-semibold text-body-emphasis font-monospace">5');
  });

  it('supports hiding record summary with showPaginationInfo={false}', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="emp_hide_summary"
        title="Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        showPaginationInfo={false}
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );

    expect(html).not.toContain('Showing <span');
    expect(html).toContain('pagination-rounded');
  });

  it('supports custom paginationSummary render prop', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="emp_custom_summary"
        title="Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        columns={[{ key: 'name', label: 'Name' }]}
        paginationSummary={({ start, end, total }) => (
          <div className="custom-summary-text">
            Displaying items {start}-{end} of {total}
          </div>
        )}
      />
    );

    expect(html).toContain('Displaying items 1-6 of 6');
  });

  it('attaches data-guide attribute when guideId is provided', () => {
    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="emp_guided"
        guideId="workshifts/detail.employees"
        title="Assigned Employees"
        data={sampleEmployees}
        rowKey="employee_id"
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );

    expect(html).toContain('data-guide="workshifts/detail.employees"');
  });

  it('keeps search input visible and shows no-match row on server-paginated zero-result search', () => {
    mockSearchParams.set('srv_empty_search', 'Nobody');

    const html = renderToStaticMarkup(
      <CrudSubTable
        tableKey="srv_empty"
        title="Assigned Employees"
        data={[]}
        totalCount={0}
        serverPagination={true}
        searchable
        rowKey="employee_id"
        columns={[{ key: 'name', label: 'Name' }]}
      />
    );

    expect(html).toContain('type="search"');
    expect(html).toContain('No records match');
    expect(html).toContain('Nobody');
  });
});

