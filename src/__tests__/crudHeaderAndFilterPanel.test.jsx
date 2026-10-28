import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CrudHeaderActions from '@/core/components/crud/CrudHeaderActions';
import CrudFilterPanel from '@/core/components/crud/CrudFilterPanel';

const renderWithProviders = (ui) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
};

describe('CrudHeaderActions (Decoupled Page Action Toolbar)', () => {
  it('does NOT render the Reset button when hasFilters is false (zero-filter pages)', () => {
    const html = renderWithProviders(
      <CrudHeaderActions
        config={{ modelName: 'Salary Appraisal Setting' }}
        hasFilters={false}
        onResetFilters={vi.fn()}
        canCreate={true}
        onCreateClick={vi.fn()}
      />
    );

    expect(html).not.toContain('Reset');
    expect(html).toContain('Create Salary Appraisal Setting');
  });

  it('renders the Reset button when hasFilters is true, disabled when activeFilterCount is 0', () => {
    const html = renderWithProviders(
      <CrudHeaderActions
        config={{ modelName: 'Salary Appraisal Setting' }}
        hasFilters={true}
        activeFilterCount={0}
        onResetFilters={vi.fn()}
        canCreate={true}
        onCreateClick={vi.fn()}
      />
    );

    expect(html).toContain('Reset');
    expect(html).toContain('disabled');
  });

  it('renders enabled Reset button when activeFilterCount > 0', () => {
    const html = renderWithProviders(
      <CrudHeaderActions
        config={{ modelName: 'Salary Appraisal Setting' }}
        hasFilters={true}
        activeFilterCount={2}
        onResetFilters={vi.fn()}
        canCreate={true}
        onCreateClick={vi.fn()}
      />
    );

    expect(html).toContain('Reset');
    // Button should not have disabled attribute
    expect(html).not.toMatch(/<button[^>]*disabled[^>]*>.*Reset/);
  });

  it('does NOT render "More Actions" or "Feature Audit History" by default', () => {
    const html = renderWithProviders(
      <CrudHeaderActions
        config={{ modelName: 'Salary Appraisal Setting' }}
        canCreate={true}
        onCreateClick={vi.fn()}
        canAuditViewModel={false}
      />
    );

    expect(html).not.toContain('Feature Audit History');
    expect(html).not.toContain('More Actions');
  });

  it('renders "More Actions" with Feature Audit History when canAuditViewModel is explicitly true', () => {
    const html = renderWithProviders(
      <CrudHeaderActions
        config={{ modelName: 'Salary Appraisal Setting' }}
        canCreate={true}
        onCreateClick={vi.fn()}
        canAuditViewModel={true}
        onOpenHistory={vi.fn()}
      />
    );

    expect(html).toContain('Feature Audit History');
  });
});

describe('CrudFilterPanel (Decoupled Filter Card)', () => {
  it('returns null and renders NOTHING when totalFilterCount === 0', () => {
    const html = renderWithProviders(
      <CrudFilterPanel
        config={{ filterKeys: [] }}
        companyOptions={[{ id: '1', name: 'Single Company' }]}
        totalFilterCount={0}
      />
    );

    expect(html).toBe('');
  });

  it('renders collapsible filter card when totalFilterCount > 0', () => {
    const html = renderWithProviders(
      <CrudFilterPanel
        config={{ filterKeys: ['status'] }}
        companyOptions={[]}
        totalFilterCount={1}
      />
    );

    expect(html).toContain('Filters');
  });

  it('is collapsed by default without show class', () => {
    const html = renderWithProviders(
      <CrudFilterPanel
        config={{ filterKeys: ['status'] }}
        companyOptions={[]}
        totalFilterCount={1}
      />
    );

    expect(html).toContain('class="collapse"');
    expect(html).not.toContain('class="collapse show"');
  });

  it('renders human-readable labels for applied filter badges when collapsed', () => {
    const html = renderWithProviders(
      <CrudFilterPanel
        config={{ filterKeys: ['status'] }}
        companyOptions={[]}
        totalFilterCount={1}
        filterValues={{ status: 'ACTIVE' }}
        defaultCollapsed={true}
      />
    );

    expect(html).toContain('Status: Active');
    expect(html).toContain('1 active');
  });

  it('renders UniversalDatePicker and active badges for date filterKeys (start_date, end_date)', () => {
    const html = renderWithProviders(
      <CrudFilterPanel
        config={{ filterKeys: ['start_date', 'end_date'] }}
        companyOptions={[]}
        totalFilterCount={2}
        filterValues={{ start_date: '2026-10-01', end_date: '2026-10-15' }}
        defaultCollapsed={false}
      />
    );

    expect(html).toContain('Start Date');
    expect(html).toContain('End Date');
    expect(html).toContain('2026-10-01');
    expect(html).toContain('2026-10-15');
  });
});

