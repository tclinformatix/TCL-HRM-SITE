import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/utils/httpClient';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/leave-management/leave-policy',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon }) => <span data-testid="icon" data-icon={icon} />,
}));

vi.mock('@/core/components/form/RHFCompanyField', () => ({
  default: () => <div data-testid="rhf-company-field" />,
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => ({ theme: 'light', themeMode: 'light' }),
}));

import { leaveBalanceDetailConfig } from '@/app/(admin)/leave-management/leave-balance/config/detail.config';
import { leavePolicyDetailConfig } from '@/app/(admin)/leave-management/leave-policy/config/detail.config';
import { leavePolicyApi } from '@/app/(admin)/leave-management/leave-policy/utils/leavePolicyApi';
import EditLeavePolicyModal from '@/app/(admin)/leave-management/leave-policy/modals/EditLeavePolicyModal';
import { messFoodingManagementApi } from '@/app/(admin)/mess-fooding/mess-fooding-management/utils/messFoodingManagementApi';

const mount = async (element) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>);
  });
  return {
    container,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      container.remove();
    },
  };
};

describe('Day 6 Leave & Mess Fooding CodeRabbit TDD Fixes', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  describe('1. Carry-forward detail rendering supports both percentage and days contracts', () => {
    it('renders percentage when max_carry_forward_percentage is present and days when only max_carry_forward_days is present on leave-balance detail', () => {
      const overviewFields = leaveBalanceDetailConfig.sections[0].fields;
      const cfField = overviewFields.find((f) => f.label === 'Carry Forward');
      expect(cfField).toBeTruthy();

      const resolveFieldText = (record) => {
        const raw =
          typeof cfField.value === 'function'
            ? cfField.value(record)
            : record?.leave_policy?.max_carry_forward_percentage;
        return typeof cfField.render === 'function' ? cfField.render(raw, record) : raw;
      };

      expect(
        resolveFieldText({ leave_policy: { max_carry_forward_percentage: 50 } })
      ).toBe('50% of unused days');

      expect(
        resolveFieldText({ leave_policy: { max_carry_forward_days: 15 } })
      ).toBe('15 days');

      expect(resolveFieldText({ leave_policy: {} })).toBe('—');
    });

    it('renders percentage or days cleanly on leave-policy detail KPI and general section', () => {
      const cfStat = leavePolicyDetailConfig.stats.find((s) => s.label === 'Carry Forward');
      const cfField = leavePolicyDetailConfig.sections[0].fields.find(
        (f) => f.label === 'Carry Forward'
      );
      expect(cfStat).toBeTruthy();
      expect(cfField).toBeTruthy();

      expect(cfStat.value({ max_carry_forward_percentage: 50 })).toBe('50%');
      expect(cfStat.value({ max_carry_forward_days: 12 })).toBe('12 days');

      const resolvePolicyField = (record) => {
        const raw =
          typeof cfField.value === 'function'
            ? cfField.value(record)
            : record?.max_carry_forward_percentage;
        return typeof cfField.render === 'function' ? cfField.render(raw, record) : raw;
      };

      expect(resolvePolicyField({ max_carry_forward_percentage: 50 })).toBe('50% of unused days');
      expect(resolvePolicyField({ max_carry_forward_days: 12 })).toBe('12 days');
    });
  });

  describe('2. EditLeavePolicyModal fetches full detail when carry-forward field is missing', () => {
    it('does not skip getById and overwrite carry-forward with 0 on partial records that include signatory flags', async () => {
      const getByIdSpy = vi.spyOn(leavePolicyApi, 'getById').mockResolvedValueOnce({
        id: 42,
        company: 1,
        leave_type: 'Annual Leave',
        leave_days_per_year: 20,
        max_carry_forward_percentage: 50,
        is_paid: true,
        is_active: true,
        is_department_lead_first_signatory: true,
      });

      const partialRecord = {
        id: 42,
        company: 1,
        leave_type: 'Annual Leave',
        leave_days_per_year: 20,
        is_paid: true,
        is_active: true,
        is_department_lead_first_signatory: true,
        // max_carry_forward_percentage intentionally omitted
      };

      const view = await mount(
        <EditLeavePolicyModal
          show={true}
          onHide={vi.fn()}
          record={partialRecord}
          onSubmit={vi.fn()}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      expect(getByIdSpy).toHaveBeenCalledWith(42);
      const cfInput = document.body.querySelector('input[name="max_carry_forward_percentage"]');
      expect(cfInput).toBeTruthy();
      expect(cfInput.value).toBe('50');

      await view.unmount();
    });

    it('never copies day-based max_carry_forward_days into the percentage input field', async () => {
      vi.spyOn(leavePolicyApi, 'getById').mockResolvedValueOnce({
        id: 43,
        company: 1,
        leave_type: 'Earned Leave',
        leave_days_per_year: 0,
        max_carry_forward_days: 12,
        is_paid: true,
        is_active: true,
        is_department_lead_first_signatory: true,
      });

      const view = await mount(
        <EditLeavePolicyModal
          show={true}
          onHide={vi.fn()}
          record={{ id: 43, leave_type: 'Earned Leave' }}
          onSubmit={vi.fn()}
        />
      );

      await act(async () => {
        await Promise.resolve();
      });

      const cfInput = document.body.querySelector('input[name="max_carry_forward_percentage"]');
      expect(cfInput).toBeTruthy();
      expect(cfInput.value).toBe('0');

      await view.unmount();
    });
  });

  describe('3. MessFoodingManagementApi.fetchHeaderTotals never copies totals from another header', () => {
    it('leaves detail unchanged instead of copying totals from a non-matching header row', async () => {
      const detailPayload = {
        pk: 200,
        status: 'DRAFT',
        pay_period_information: { id: 9, company: 1 },
        mess_fooding_information: { pk: 5 },
      };

      const getSpy = vi.spyOn(http, 'get')
        .mockResolvedValueOnce(detailPayload)
        .mockResolvedValueOnce({
          results: [
            {
              pk: 101, // Different header PK!
              total_disbursed: '99999.00',
              total_collectable: '88888.00',
              total_collected: '77777.00',
              net_balance: '11111.00',
            },
          ],
        });

      const result = await messFoodingManagementApi.getById(200);

      expect(getSpy).toHaveBeenCalledTimes(2);
      const listCallParams = getSpy.mock.calls[1][1]?.params;
      expect(listCallParams.page_size).toBeGreaterThan(1);
      expect(result.total_disbursed).toBeUndefined();
      expect(result.total_collectable).toBeUndefined();
      expect(result.net_balance).toBeUndefined();
    });

    it('merges totals cleanly when the matching header pk is present in the list response', async () => {
      const detailPayload = {
        pk: 200,
        status: 'DRAFT',
        pay_period_information: { id: 9, company: 1 },
        mess_fooding_information: { pk: 5 },
      };

      vi.spyOn(http, 'get')
        .mockResolvedValueOnce(detailPayload)
        .mockResolvedValueOnce({
          results: [
            { pk: 101, total_disbursed: '99999.00', total_collectable: '88888.00', total_collected: '0.00', net_balance: '11111.00' },
            { pk: 200, total_disbursed: '5000.00', total_collectable: '3000.00', total_collected: '1000.00', net_balance: '2000.00' },
          ],
        });

      const result = await messFoodingManagementApi.getById(200);

      expect(result.total_disbursed).toBe('5000.00');
      expect(result.total_collectable).toBe('3000.00');
      expect(result.total_collected).toBe('1000.00');
      expect(result.net_balance).toBe('2000.00');
    });
  });
});
