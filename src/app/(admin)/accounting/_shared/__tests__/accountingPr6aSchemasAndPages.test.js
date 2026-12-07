import { describe, it, expect } from 'vitest';
import {
  filterRealRecords,
  hasUnconfiguredPlaceholder,
  readDropdownVal,
  unwrapUtilsList,
} from '../accountingApiUtils';
import { journalFormSchema } from '../../voucher-type-management/modals/JournalModal';
import { restrictCashSchema } from '../../cash-management/modals/RestrictCashModal';
import { eftGenerateSchema } from '../../electronic-banking/modals/EFTGenerateModal';
import PayrollAccountingConfigPage from '../../payroll-accounting-config/page';
import VoucherTypeManagementPage from '../../voucher-type-management/page';
import CashManagementPage from '../../cash-management/page';
import ElectronicBankingPage from '../../electronic-banking/page';
import ChartOfAccountsPage from '../../chart-of-accounts/page';

describe('PR 6A Accounting Helpers, Schemas & Page Exports', () => {
  it('unwraps paginated lists, detects -1 sentinel, and reads dropdown values safely', () => {
    const paginated = {
      count: 2,
      results: [{ id: '-1', name: 'Placeholder' }, { id: 'a1', name: 'Cash' }],
    };

    expect(unwrapUtilsList(paginated)).toHaveLength(2);
    expect(hasUnconfiguredPlaceholder(paginated)).toBe(true);
    expect(filterRealRecords(paginated)).toEqual([{ id: 'a1', name: 'Cash' }]);
    expect(hasUnconfiguredPlaceholder([{ id: 'a1' }])).toBe(false);

    expect(readDropdownVal({ target: { value: 'c-1' } })).toBe('c-1');
    expect(readDropdownVal('c-2')).toBe('c-2');
    expect(readDropdownVal(null)).toBe('');
  });

  it('validates journalFormSchema, restrictCashSchema, and eftGenerateSchema', () => {
    expect(
      journalFormSchema.safeParse({
        company: 'c1',
        name: 'Sales Journal',
        type: 'Sale',
        default_currency: 'cur-1',
      }).success
    ).toBe(true);
    expect(journalFormSchema.safeParse({ company: '', name: '' }).success).toBe(false);

    expect(
      restrictCashSchema.safeParse({ bank_account: 'ba-1', amount: '500' }).success
    ).toBe(true);
    expect(
      restrictCashSchema.safeParse({ bank_account: 'ba-1', amount: 0 }).success
    ).toBe(false);

    expect(
      eftGenerateSchema.safeParse({
        bank_account: 'ba-1',
        channel: 'BEFTN',
        file_format: 'BEFTN_CSV',
        payments: ['pay-1'],
      }).success
    ).toBe(true);
    expect(
      eftGenerateSchema.safeParse({
        bank_account: 'ba-1',
        channel: 'BEFTN',
        file_format: 'BEFTN_CSV',
        payments: [],
      }).success
    ).toBe(false);
  });

  it('exports valid React page components for all 5 PR 6A modules', () => {
    expect(typeof PayrollAccountingConfigPage).toBe('function');
    expect(typeof VoucherTypeManagementPage).toBe('function');
    expect(typeof CashManagementPage).toBe('function');
    expect(typeof ElectronicBankingPage).toBe('function');
    expect(typeof ChartOfAccountsPage).toBe('function');
  });
});
