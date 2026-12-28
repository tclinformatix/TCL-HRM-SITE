import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http } from '@/utils/httpClient';

vi.mock('@/core', async (importOriginal) => {
  const actual = await importOriginal();
  const { useFormContext } = await import('react-hook-form');
  return {
    ...actual,
    RHFCompanyField: () => null,
    // Stands in for the remote dropdowns: shows the value, and lets a test pick one
    RHFDropdown: ({ name, onValueChange, initialOption }) => {
      const { watch } = useFormContext();
      return (
        <button
          type="button"
          data-field={name}
          data-value={String(watch(name) ?? '')}
          onClick={() => onValueChange?.('EMP-001')}
        >
          {initialOption?.label}
        </button>
      );
    },
  };
});

import CreateSalaryIncrementModal from '../modals/CreateSalaryIncrementModal';
import EditSalaryIncrementModal from '../modals/EditSalaryIncrementModal';
import { useSalaryIncrementManagementTableConfig } from '../hooks/useSalaryIncrementManagementTableConfig';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PLACEMENT = {
  designation: { id: 3, title: 'Engineer' },
  salary_structure: { id: 2, structure_name: 'Grade B' },
  working_location: { id: 1, name: 'Dhaka' },
  department: { id: 4, name: 'Product' },
};

describe('Salary increment management UI', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  const render = (ui) =>
    act(async () => {
      root.render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
    });

  const field = (name) => document.querySelector(`[data-field="${name}"]`);

  const typeFinalSalary = (value) =>
    act(async () => {
      const input = document.querySelector('input[name="final_amount"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

  it('create: fills in the current placement and shows the percentage for the entered salary', async () => {
    vi.spyOn(http, 'get').mockResolvedValue({
      current_salary: 50000,
      current_placement: PLACEMENT,
    });
    await render(<CreateSalaryIncrementModal show onHide={() => {}} companyId="1" />);
    await act(async () => field('employee').click());

    expect(field('final_designation').dataset.value).toBe('3');
    expect(field('final_designation').textContent).toBe('Engineer');
    expect(field('final_salary_structure').dataset.value).toBe('2');
    expect(field('final_working_location').dataset.value).toBe('1');
    expect(field('final_department').dataset.value).toBe('4');
    expect(document.querySelector('input[name="increment_percentage"]')).toBeNull();

    await typeFinalSalary('55000');
    expect(document.body.textContent).toContain('(10.00%)');

    await typeFinalSalary('45000');
    expect(document.body.textContent).toContain('must be greater than the current salary');
  });

  it('edit: starts from the saved final salary and submits exactly what was entered', async () => {
    const onSubmit = vi.fn();
    const record = {
      id: 9,
      current_salary: '50000.00',
      increment_percentage: '10.00',
      final_salary: '55000.00',
      final_designation: 3,
      final_salary_structure: 2,
      final_working_location: 1,
      final_department: 4,
      effective_from: '2026-12-01',
    };
    await render(
      <EditSalaryIncrementModal show onHide={() => {}} onSubmit={onSubmit} record={record} companyId="1" />
    );
    expect(document.querySelector('input[name="final_amount"]').value).toBe('55000.00');

    await typeFinalSalary('60000.55');
    await act(async () => {
      document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      final_salary: '60000.55',
      final_designation: 3,
    });
  });

  it('edit: sends a chosen document as FormData and shows the saved one', async () => {
    const onSubmit = vi.fn();
    const record = {
      id: 9,
      current_salary: '50000.00',
      final_salary: '55000.00',
      final_designation: 3,
      final_salary_structure: 2,
      final_working_location: 1,
      final_department: 4,
      effective_from: '2026-12-01',
      document: 'https://files.test/review.pdf?sig=1',
    };
    await render(
      <EditSalaryIncrementModal show onHide={() => {}} onSubmit={onSubmit} record={record} companyId="1" />
    );
    expect(document.body.textContent).toContain('Download Current Document');

    const file = new File(['x'], 'new.pdf', { type: 'application/pdf' });
    await act(async () => {
      const input = document.querySelector('input[type="file"]');
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => {
      document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const body = onSubmit.mock.calls[0][0];
    expect(body).toBeInstanceOf(FormData);
    expect(body.get('document').name).toBe('new.pdf');
    expect(body.get('final_salary')).toBe('55000.00');
    expect(body.get('effective_to')).toBe('');
  });

  it.each([
    [false, 'approved', 'Approved', 'Pending'],
    [true, 'approved', 'Approved', 'Applied'],
    [false, 'rejected', 'Rejected', '—'],
  ])('list: Applied column for is_applied=%s, status=%s', async (is_applied, status, status_display, expected) => {
    const row = { is_applied, status, status_display };
    const AppliedCell = () => {
      const { columns } = useSalaryIncrementManagementTableConfig();
      const column = columns.find((c) => c.key === 'is_applied');
      return column.render(row.is_applied, row, 0);
    };
    await render(<AppliedCell />);
    expect(container.textContent).toBe(expected);
  });
});
