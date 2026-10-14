import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { useCompanySolver } from '@/hooks/useCompanySolver';

// Mock next/navigation
const mockGet = vi.fn();
vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: mockGet,
  }),
}));

function TestSolverComponent({ onResolved, ...props }) {
  const solver = useCompanySolver(props);
  onResolved?.(solver);
  return (
    <div data-testid="solver-output">
      <span data-company-id={solver.companyId}>{solver.companyId}</span>
      <span data-count={solver.companies.length}>{solver.companies.length}</span>
    </div>
  );
}

describe('useCompanySolver Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockReturnValue(null);
  });

  it('resolves explicit companyId prop as a string without numeric casting', () => {
    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companyId={105}
        companies={[{ id: 105, name: 'TCL Corp' }]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="105"')).toBe(true);
    expect(captured.companyId).toBe('105');
    expect(typeof captured.companyId).toBe('string');
    expect(captured.selectedCompany).toEqual({ id: 105, name: 'TCL Corp' });
  });

  it('auto-selects single company when only 1 company is provided', () => {
    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[{ id: 42, name: 'Only One Company' }]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="42"')).toBe(true);
    expect(captured.companyId).toBe('42');
    expect(captured.selectedCompany).toEqual({ id: 42, name: 'Only One Company' });
  });

  it('does not auto-select when multiple companies are provided without preselected companyId', () => {
    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[
          { id: 1, name: 'Company 1' },
          { id: 2, name: 'Company 2' },
        ]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id=""')).toBe(true);
    expect(captured.companyId).toBe('');
    expect(captured.selectedCompany).toBeNull();
  });

  it('reads companyId from URL query param when multiple companies exist', () => {
    mockGet.mockImplementation((key) => (key === 'company' ? '2' : null));

    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[
          { id: 1, name: 'Company 1' },
          { id: 2, name: 'Company 2' },
        ]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="2"')).toBe(true);
    expect(captured.companyId).toBe('2');
    expect(captured.selectedCompany).toEqual({ id: 2, name: 'Company 2' });
  });
});
