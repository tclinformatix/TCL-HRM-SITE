import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import UniversalMultiSelectDropdown from '@/components/form/UniversalMultiSelectDropdown';
import { useDropdownSource } from '@/services/dropdown/useDropdownSource';
import { DROPDOWN_REGISTRY } from '@/core/config/dropdownRegistry';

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

describe('useDropdownSource fetchOptions Pagination', () => {
  it('correctly sets page parameter when called for page 2 even without explicit nextUrl', async () => {
    const mockUtilsApi = vi.fn().mockResolvedValue({
      employees: {
        count: 40,
        next: null,
        results: [
          { id: 21, employee_code: 'TCL70021', full_name: 'Employee 21' },
          { id: 22, employee_code: 'TCL70022', full_name: 'Employee 22' },
        ],
      },
    });

    let hookResult;
    function TestComponent() {
      hookResult = useDropdownSource('employee', {
        utilsApi: mockUtilsApi,
        companyId: '1',
      });
      return null;
    }

    renderWithProviders(<TestComponent />);

    expect(hookResult.fetchOptions).toBeDefined();

    // Call page 2 without nextUrl (or boolean append)
    await hookResult.fetchOptions('', 2, null);

    // Verify utilsApi was called with employees_page: 2
    expect(mockUtilsApi).toHaveBeenCalledWith(
      expect.objectContaining({
        employee: 'true',
        company_id: '1',
        employees_page: 2,
      })
    );
  });

  it('isolates static dropdown query keys per utilsApi so modules never share status caches', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const moduleAApi = vi.fn().mockResolvedValue({ status: [{ value: 'draft', label: 'Draft' }] });
    const moduleBApi = vi.fn().mockResolvedValue({ status: [{ value: 'present', label: 'Present' }] });

    function BothModules() {
      useDropdownSource('status', { utilsApi: moduleAApi });
      useDropdownSource('status', { utilsApi: moduleBApi });
      return null;
    }

    renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <BothModules />
      </QueryClientProvider>
    );

    const keys = queryClient.getQueryCache().getAll().map((q) => q.queryKey);
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toEqual(keys[1]);
    expect(keys[0][0]).toBe('utils');
    expect(keys[0][1]).toBe('static');
    expect(keys[0][3]).toBe('status');
    expect(keys[1][3]).toBe('status');
    expect(DROPDOWN_REGISTRY.status.filterPlaceholder).toBe('All Statuses');
  });
});

describe('UniversalMultiSelectDropdown Design & Rendering', () => {
  it('renders clean employee name and secondary text without techy monospace code badges', () => {
    const mockItems = [
      {
        id: 'TCL70060',
        name: 'Abu Hena Mohammad Nasim',
        badgeText: 'TCL70060',
        subtitle: 'Operator (TMT-7)',
      },
      {
        id: 'TCL70059',
        name: 'Md Raja Mia',
        badgeText: 'TCL70059',
        subtitle: 'Helper (Plant)',
      },
    ];

    const html = renderWithProviders(
      <UniversalMultiSelectDropdown
        label="Exempted Employees (Optional)"
        placeholder="Search employees by name or ID..."
        items={mockItems}
        selectedIds={['TCL70060']}
      />
    );

    // Trigger box should render selected item cleanly
    expect(html).toContain('Abu Hena Mohammad Nasim');
    expect(html).not.toContain('font-monospace');
  });

  it('auto-populates selected employee names from initialSelectedItems details array without "Selected (ID)" fallback', () => {
    const skipEmployeesDetails = [
      {
        employee_id: 'TCL88888',
        employee_full_name: 'Bilkis Ahmed',
      },
      {
        employee_id: 'TCL60157',
        employee_full_name: 'Shumon Ali',
      },
    ];

    const html = renderWithProviders(
      <UniversalMultiSelectDropdown
        label="Exempted Employees (Optional)"
        placeholder="Search employees by name or ID..."
        selectedIds={['TCL88888', 'TCL60157']}
        initialSelectedItems={skipEmployeesDetails}
      />
    );

    // Verify employee full names with ID are rendered inside the chips
    expect(html).toContain('Bilkis Ahmed (TCL88888)');
    expect(html).toContain('Shumon Ali (TCL60157)');
    // Ensure the raw fallback text is NOT displayed
    expect(html).not.toContain('Selected (TCL88888)');
    expect(html).not.toContain('Selected (TCL60157)');
  });
});
