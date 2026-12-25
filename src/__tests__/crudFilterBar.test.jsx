import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CrudFilterBar, { getFilterPlaceholder as getFilterPlaceholderReExport } from '@/components/crud/CrudFilterBar';
import CrudFilterPanel from '@/core/components/crud/CrudFilterPanel';
import { getFilterPlaceholder } from '@/utils/filter';
import { pluralize } from '@/utils/text';
import { Col } from 'react-bootstrap';

const renderWithProviders = (ui) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

describe('getFilterPlaceholder Grammar & Pluralization Helper', () => {
  it('correctly formats "Status" as "All Statuses" instead of "All Statuss"', () => {
    expect(getFilterPlaceholder({ label: 'Status' }, 'status')).toBe('All Statuses');
    expect(getFilterPlaceholder({}, 'status')).toBe('All Statuses');
    expect(getFilterPlaceholder({ label: 'Approval Status' }, 'approval_status')).toBe('All Approval Statuses');
    expect(getFilterPlaceholder({ label: 'Declaration Status' }, 'declaration_status')).toBe('All Declaration Statuses');
  });

  it('correctly pluralizes words ending in -y to -ies', () => {
    expect(getFilterPlaceholder({ label: 'Category' }, 'category')).toBe('All Categories');
    expect(getFilterPlaceholder({ label: 'Company' }, 'company')).toBe('All Companies');
  });

  it('correctly pluralizes standard nouns with -s or -es', () => {
    expect(getFilterPlaceholder({ label: 'Employee' }, 'employee')).toBe('All Employees');
    expect(getFilterPlaceholder({ label: 'Pay Period' }, 'pay_period')).toBe('All Pay Periods');
    expect(getFilterPlaceholder({ label: 'Branch' }, 'branch')).toBe('All Branches');
    expect(getFilterPlaceholder({ label: 'Tax' }, 'tax')).toBe('All Taxes');
  });

  it('respects explicit filterPlaceholder and All-prefixed placeholder overrides', () => {
    expect(getFilterPlaceholder({ filterPlaceholder: 'Custom All Items' })).toBe('Custom All Items');
    expect(getFilterPlaceholder({ placeholder: 'All Active Records' })).toBe('All Active Records');
  });

  it('re-exports getFilterPlaceholder from CrudFilterBar for backwards compatibility', () => {
    expect(getFilterPlaceholderReExport).toBe(getFilterPlaceholder);
  });

  it('pluralize utility handles English irregulars and suffixes correctly', () => {
    expect(pluralize('Status')).toBe('Statuses');
    expect(pluralize('status')).toBe('statuses');
    expect(pluralize('Branch')).toBe('Branches');
    expect(pluralize('Tax')).toBe('Taxes');
    expect(pluralize('Category')).toBe('Categories');
    expect(pluralize('Day')).toBe('Days');
    expect(pluralize('Employee')).toBe('Employees');
    expect(pluralize('')).toBe('');
  });
});

describe('CrudFilterBar Grid Layout & 5-in-1 / 6-as-4-2 Adaptivity', () => {
  it('applies "crud-filter-row-5" when there are exactly 5 filters to fit in 1 row', () => {
    const config = {
      filterKeys: ['employee', 'status', 'pay_period'],
    };

    const extraFilters = (
      <>
        <Col xs={12} xl={3} lg={3} md={6}>
          <input data-testid="start-date" />
        </Col>
        <Col xs={12} xl={3} lg={3} md={6}>
          <input data-testid="end-date" />
        </Col>
      </>
    );

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        companyOptions={[]}
        extraFilters={extraFilters}
      />
    );

    // 3 registered + 2 extra = 5 total filters -> Must apply crud-filter-row-5
    expect(html).toContain('crud-filter-row-5');
  });

  it('does NOT apply "crud-filter-row-5" when there are 6 filters (arranging as 4-2 layout)', () => {
    const config = {
      filterKeys: ['employee', 'status', 'pay_period'],
    };

    const extraFilters = (
      <>
        <Col xs={12} xl={3} lg={3} md={6}>
          <input data-testid="start-date" />
        </Col>
        <Col xs={12} xl={3} lg={3} md={6}>
          <input data-testid="end-date" />
        </Col>
      </>
    );

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        companyOptions={[
          { id: '1', name: 'Company 1' },
          { id: '2', name: 'Company 2' },
        ]}
        company="1"
        extraFilters={extraFilters}
      />
    );

    // 1 company + 3 registered + 2 extra = 6 total filters -> standard 4-2 layout
    expect(html).not.toContain('crud-filter-row-5');
  });

  it('does NOT apply "crud-filter-row-5" when there are 4 or fewer filters (single row standard)', () => {
    const config = {
      filterKeys: ['employee', 'status', 'pay_period'],
    };

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        companyOptions={[]}
      />
    );

    // 3 filters -> standard 1 row
    expect(html).not.toContain('crud-filter-row-5');
  });

  it('defensively wraps un-columned extraFilter elements into standard Col wrappers', () => {
    const config = {
      filterKeys: ['employee', 'status', 'pay_period'],
    };

    const extraFilters = (
      <>
        <input data-testid="start-date-bare" />
        <input data-testid="end-date-bare" />
      </>
    );

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        companyOptions={[]}
        extraFilters={extraFilters}
      />
    );

    // 5 filters total, and inputs are wrapped in Col with col-xl-3
    expect(html).toContain('crud-filter-row-5');
    expect(html).toContain('col-xl-3');
    expect(html).toContain('data-testid="start-date-bare"');
  });

  it('completely suppresses the Reset button when totalFilterCount === 0', () => {
    const config = {
      modelName: 'Salary Appraisal Setting',
      filterKeys: [], // No registered filters
    };

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        companyOptions={[{ id: '1', name: 'Single Company' }]} // single company -> auto-hidden
        canCreate={true}
        onResetFilters={() => {}}
      />
    );

    // With 0 visible filters and no filter container, Reset button must NOT be rendered
    expect(html).not.toContain('Reset');
    expect(html).toContain('Create Salary Appraisal Setting');
  });

  it('renders the Reset button when filters exist (totalFilterCount > 0)', () => {
    const config = {
      modelName: 'Salary Appraisal Setting',
      filterKeys: ['status'],
    };

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        companyOptions={[]}
        canCreate={true}
        onResetFilters={() => {}}
      />
    );

    // Filters exist -> Reset button is rendered
    expect(html).toContain('Reset');
  });

  it('does NOT render Feature Audit History unless explicitly enabled via canAuditViewModel', () => {
    const config = {
      modelName: 'Salary Appraisal Setting',
      filterKeys: [],
    };

    const htmlWithout = renderWithProviders(
      <CrudFilterBar
        config={config}
        canCreate={true}
        canAuditViewModel={false}
      />
    );
    expect(htmlWithout).not.toContain('Feature Audit History');

    const htmlWith = renderWithProviders(
      <CrudFilterBar
        config={config}
        canCreate={true}
        canAuditViewModel={true}
        onOpenHistory={() => {}}
      />
    );
    expect(htmlWith).toContain('Feature Audit History');
  });

  it('renders human-readable labels for applied filter preview badges', () => {
    const config = {
      modelName: 'Leave Request',
      filterKeys: ['status', 'is_active'],
    };

    const filterValues = {
      status: 'PENDING',
      is_active: 'true',
    };

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        filterValues={filterValues}
        companyOptions={[]}
      />
    );

    // Applied filter badges should show human-readable values, not raw machine codes
    expect(html).toContain('Pending');
    expect(html).toContain('Active');
  });

  it('renders UniversalDatePicker for globalized date filters (start_date, end_date) in filterKeys', () => {
    const config = {
      modelName: 'Leave Request',
      filterKeys: ['leave_policy', 'start_date', 'end_date'],
    };

    const filterValues = {
      start_date: '2026-10-01',
      end_date: '2026-10-05',
    };

    const html = renderWithProviders(
      <CrudFilterBar
        config={config}
        filterValues={filterValues}
        company="42"
        companyOptions={[{ id: '42', name: 'Test Corp' }]}
      />
    );

    // Should render date picker labels and values
    expect(html).toContain('Start Date');
    expect(html).toContain('End Date');
    expect(html).toContain('2026-10-01');
    expect(html).toContain('2026-10-05');
  });

  it('wraps extraFilters with flex-column class in a keyed Col without React key warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const html = renderWithProviders(
        <CrudFilterPanel
          config={{ filterKeys: [] }}
          totalFilterCount={1}
          defaultCollapsed={false}
          extraFilters={
            <div className="h-100 w-100 d-flex flex-column">
              <label>Challan No</label>
            </div>
          }
        />
      );
      expect(html).toContain('Challan No');
      expect(html).toContain('col-xl-3');
      expect(
        errorSpy.mock.calls.some((args) =>
          args.some((a) => typeof a === 'string' && a.includes('unique "key" prop'))
        )
      ).toBe(false);
    } finally {
      errorSpy.mockRestore();
    }
  });
});

