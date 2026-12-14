import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { act } from 'react';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import {
  employeeInvestmentSchema,
  editEmployeeInvestmentSchema,
} from '@/app/(admin)/investment/employee-investment-management/config/form.config';
import { myInvestmentRequestSchema } from '@/app/(admin)/investment/my-investment-requests/config/form.config';
import { useHrSalaryAppraisalTableConfig } from '@/app/(admin)/salary-appraisal/hr-salary-appraisal/hooks/useHrSalaryAppraisalTableConfig';

function HookHarness({ hook, onResult }) {
  onResult(hook());
  return null;
}

describe('Day 7 — Salary, Appraisal & Investment TDD Regression Fixes', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('1. Investment schemas validate future dates against Asia/Dhaka today (todayDhaka)', () => {
    it('accepts todayDhaka() even when browser local date is still yesterday (18:35Z = 00:35+06 Dhaka)', () => {
      const targetInstant = new Date('2026-11-29T18:35:00Z');
      const targetMs = targetInstant.getTime();
      vi.useFakeTimers();
      vi.setSystemTime(targetInstant);

      // Simulate a UTC / west-of-Dhaka browser whose local calendar date at 2026-11-29T18:35:00Z is still Nov 29
      // while Asia/Dhaka (UTC+6) is already 2026-11-30 00:35:00 (minute :35 avoids midnight collision in any timezone).
      const realGetFullYear = Date.prototype.getFullYear;
      const realGetMonth = Date.prototype.getMonth;
      const realGetDate = Date.prototype.getDate;

      vi.spyOn(Date.prototype, 'getFullYear').mockImplementation(function () {
        if (this.getTime() === targetMs) return 2026;
        return realGetFullYear.call(this);
      });
      vi.spyOn(Date.prototype, 'getMonth').mockImplementation(function () {
        if (this.getTime() === targetMs) return 10; // November
        return realGetMonth.call(this);
      });
      vi.spyOn(Date.prototype, 'getDate').mockImplementation(function () {
        if (this.getTime() === targetMs) return 29;
        return realGetDate.call(this);
      });

      const basePayload = {
        fiscal_year: '2026',
        investment_type: 'DPS',
        investment_amount: 50000,
        investment_date: '2026-11-30', // todayDhaka()
        maturity_date: '2028-11-30',
        investment_description: 'Dhaka midnight boundary test',
      };

      const mgmtCreate = employeeInvestmentSchema.safeParse({
        employee: '42',
        ...basePayload,
      });
      expect(mgmtCreate.success).toBe(true);

      const mgmtEdit = editEmployeeInvestmentSchema.safeParse(basePayload);
      expect(mgmtEdit.success).toBe(true);

      const selfReq = myInvestmentRequestSchema.safeParse(basePayload);
      expect(selfReq.success).toBe(true);

      // Tomorrow in Dhaka (2026-12-01) must still be rejected as a future date.
      const futureMgmt = employeeInvestmentSchema.safeParse({
        employee: '42',
        ...basePayload,
        investment_date: '2026-12-01',
      });
      expect(futureMgmt.success).toBe(false);
      expect(futureMgmt.error.issues[0].message).toContain('cannot be in the future');

      const futureSelf = myInvestmentRequestSchema.safeParse({
        ...basePayload,
        investment_date: '2026-12-01',
      });
      expect(futureSelf.success).toBe(false);
      expect(futureSelf.error.issues[0].message).toContain('cannot be in the future');
    });
  });

  describe('2. UniversalSearchableDropdown does not inject stale initialOption after value is cleared or changed', () => {
    it('does not offer the old initialOption when value is cleared to empty string (e.g. location change reset)', async () => {
      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[{ value: '20', label: 'Location 2 Dept' }]}
            value=""
            initialOption={{ value: '12', label: 'Location 1 Old Dept' }}
            aria-label="Proposed Department"
            searchable={false}
            renderInPortal={false}
          />
        );
      });

      const combobox = container.querySelector('[role="combobox"]');
      await act(async () => {
        combobox.click();
      });

      const optionTexts = Array.from(container.querySelectorAll('[role="option"]')).map((el) =>
        el.textContent.trim()
      );
      expect(optionTexts).toEqual(['Location 2 Dept']);
      expect(optionTexts).not.toContain('Location 1 Old Dept');
    });

    it('still displays and lists initialOption when value matches initialOption before remote options load', async () => {
      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[]}
            value="12"
            initialOption={{ value: '12', label: 'Location 1 Current Dept' }}
            aria-label="Proposed Department"
            searchable={false}
            renderInPortal={false}
          />
        );
      });

      const combobox = container.querySelector('[role="combobox"]');
      expect(combobox.textContent).toContain('Location 1 Current Dept');

      await act(async () => {
        combobox.click();
      });

      const optionTexts = Array.from(container.querySelectorAll('[role="option"]')).map((el) =>
        el.textContent.trim()
      );
      expect(optionTexts).toEqual(['Location 1 Current Dept']);
    });

    it('does not resurrect stale initialOption once a different option is selected', async () => {
      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[{ value: '20', label: 'Location 2 Dept' }]}
            value="20"
            initialOption={{ value: '12', label: 'Location 1 Old Dept' }}
            aria-label="Proposed Department"
            searchable={false}
            renderInPortal={false}
          />
        );
      });

      const combobox = container.querySelector('[role="combobox"]');
      await act(async () => {
        combobox.click();
      });

      const optionTexts = Array.from(container.querySelectorAll('[role="option"]')).map((el) =>
        el.textContent.trim()
      );
      expect(optionTexts).toEqual(['Location 2 Dept']);
    });

    it('prefers updated initialOption label in the menu when value matches the same ID', async () => {
      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[]}
            value="12"
            initialOption={{ value: '12', label: 'Old Dept Label' }}
            aria-label="Proposed Department"
            searchable={false}
            renderInPortal={false}
          />
        );
      });

      await act(async () => {
        root.render(
          <UniversalSearchableDropdown
            options={[]}
            value="12"
            initialOption={{ value: '12', label: 'Updated Dept Label' }}
            aria-label="Proposed Department"
            searchable={false}
            renderInPortal={false}
          />
        );
      });

      const combobox = container.querySelector('[role="combobox"]');
      await act(async () => {
        combobox.click();
      });

      const optionTexts = Array.from(container.querySelectorAll('[role="option"]')).map((el) =>
        el.textContent.trim()
      );
      expect(optionTexts).toEqual(['Updated Dept Label']);
    });
  });

  describe('3. HR Salary Appraisal table badge column derives variant and icon from raw row.appraisal_type', () => {
    it('renders increment badge with success variant and arrow-up icon even when appraisal_type_display differs', async () => {
      let config;
      await act(async () => {
        root.render(
          <HookHarness
            hook={useHrSalaryAppraisalTableConfig}
            onResult={(res) => {
              config = res;
            }}
          />
        );
      });

      const salaryCol = config.columns.find((c) => c.key === 'appraisal_type');
      expect(salaryCol).toBeDefined();

      // Simulate display-label cell input while raw row.appraisal_type is 'increment'
      const element = salaryCol.render('Salary increase', {
        appraisal_type: 'increment',
        appraisal_type_display: 'Salary increase',
      });

      expect(element.props.variant).toBe('success');
      expect(element.props.icon).toBe('solar:arrow-up-linear');

      await act(async () => {
        root.render(element);
      });

      expect(container.innerHTML).toContain('badge-soft-success');
      expect(container.textContent).toContain('Salary increase');
    });
  });
});
