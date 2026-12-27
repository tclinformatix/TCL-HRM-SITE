import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import {
  PAYROLL_ACCOUNTING_BASE_PATH,
  PAYROLL_ACCOUNTING_CONFIG,
} from '../config/module.config';
import {
  PAYROLL_FIELD_GROUPS,
  PAYROLL_CONFIG_FIELDS,
  PAYROLL_ACCOUNTING_SCHEMA,
  buildInitialPayrollFormData,
  toPayrollConfigPayload,
  buildPayrollAccountingFormConfig,
} from '../config/form.config';
import { payrollAccountingConfigApi } from '../utils/payrollAccountingConfigApi';

describe('Payroll Accounting Config Module (Arch F)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PAYROLL_ACCOUNTING_CONFIG);

  it('declares all 5 sections and preserves all 19 payroll GL fields without data loss', () => {
    expect(PAYROLL_FIELD_GROUPS).toHaveLength(5);
    expect(PAYROLL_CONFIG_FIELDS).toHaveLength(19);
    expect(PAYROLL_CONFIG_FIELDS).toEqual(
      expect.arrayContaining([
        'payroll_journal',
        'employee_receipt_journal',
        'basic_salary_expense',
        'salary_payable',
        'mess_fooding_payable',
        'employee_loan_receivable',
        'employee_advance',
        'loan_interest_income',
        'default_payroll_bank_account',
        'default_cash_account',
      ])
    );

    const parsedValid = PAYROLL_ACCOUNTING_SCHEMA.safeParse({
      payroll_journal: 'j-1',
      basic_salary_expense: 'a-1',
      salary_payable: 'a-2',
      employee_loan_receivable: 'a-3',
    });
    expect(parsedValid.success).toBe(true);

    expect(
      PAYROLL_ACCOUNTING_SCHEMA.safeParse({
        payroll_journal: '-1',
        basic_salary_expense: 'a-1',
        salary_payable: 'a-2',
      }).success
    ).toBe(false);

    const payload = toPayrollConfigPayload({
      payroll_journal: 'j-1',
      basic_salary_expense: 'a-1',
      salary_payable: 'a-2',
      bonus_expense: '',
    });
    expect(payload.payroll_journal).toBe('j-1');
    expect(payload.bonus_expense).toBeNull();
    expect(Object.keys(payload)).toHaveLength(19);
  });

  it('builds formConfig sections, formats options, and annotates missing required fields', () => {
    const cfg = buildPayrollAccountingFormConfig({
      statusData: { missing: ['salary_payable'] },
    });
    expect(cfg.sections).toHaveLength(5);

    const liabilitiesSection = cfg.sections.find((s) => s.key === 'liabilities');
    const salaryField = liabilitiesSection.fields.find((f) => f.name === 'salary_payable');
    expect(salaryField.label).toContain('required, not set');

    const opts = salaryField.options({
      accounts: [{ id: 5, code: '2100', name: 'Salaries Payable' }],
    });
    expect(opts).toEqual([{ value: '5', label: '2100 — Salaries Payable' }]);
  });

  it('routes payrollAccountingConfigApi through erpHttp and normalizes -1 sentinel', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({
      accounts: [{ id: '-1', name: 'Unconfigured' }, { id: 9, code: '5000', name: 'Basic' }],
      journal: [{ id: 1, code: 'PR', name: 'Payroll' }],
      bank_accounts: [{ id: 2, account_name: 'Main Bank', account_number: '123' }],
    });
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ id: 1 });

    const utils = await payrollAccountingConfigApi.getUtils('comp-1');
    expect(utils.accountsPlaceholder).toBe(true);
    expect(utils.accounts).toEqual([{ id: 9, code: '5000', name: 'Basic' }]);
    expect(getSpy).toHaveBeenCalledWith(`${PAYROLL_ACCOUNTING_BASE_PATH}/utils/`, expect.any(Object));

    await payrollAccountingConfigApi.setConfig({ company: 'comp-1', payroll_journal: '1' });
    expect(postSpy).toHaveBeenCalledWith(`${PAYROLL_ACCOUNTING_BASE_PATH}/set-config/`, {
      company: 'comp-1',
      payroll_journal: '1',
    });

    const initial = buildInitialPayrollFormData({ employee_advance: 44 });
    expect(initial.employee_advance).toBe('44');
  });
});
