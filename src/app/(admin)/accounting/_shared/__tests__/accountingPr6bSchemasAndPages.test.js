import { describe, it, expect } from 'vitest';
import { bankFormSchema } from '../../bank-management/modals/BankModal';
import { changeStatusSchema } from '../../bank-management/modals/ChangeStatusModal';
import { importStatementSchema } from '../../bank-reconciliation/modals/ImportStatementModal';
import { depositSlipSchema } from '../../cheque-management/modals/DepositSlipModal';
import { flattenAccounts, parsePagination } from '../../cheque-management/utils/helper';
import BankManagementPage from '../../bank-management/page';
import BankReconciliationPage from '../../bank-reconciliation/page';
import ChequeManagementPage from '../../cheque-management/page';
import ChequePreview from '../../cheque-management/components/ChequePreview';

describe('PR 6B Banking, Reconciliation & Cheque Schemas, Helpers & Page Exports', () => {
  it('validates bankFormSchema, changeStatusSchema, importStatementSchema, and depositSlipSchema', () => {
    expect(
      bankFormSchema.safeParse({
        name: 'Standard Chartered',
        short_name: 'SCB',
        swift_code: 'SCBLBDDX',
        status: 'ACTIVE',
      }).success
    ).toBe(true);
    expect(bankFormSchema.safeParse({ name: '', short_name: '' }).success).toBe(false);

    expect(
      changeStatusSchema.safeParse({ status: 'FROZEN', note: 'Audit freeze' }).success
    ).toBe(true);
    expect(changeStatusSchema.safeParse({ status: '' }).success).toBe(false);

    expect(
      importStatementSchema.safeParse({
        bank_account: 'ba-1',
        statement_date: '2026-12-01',
        source_format: 'CSV',
      }).success
    ).toBe(true);
    expect(
      importStatementSchema.safeParse({ bank_account: '', statement_date: '' }).success
    ).toBe(false);

    expect(
      depositSlipSchema.safeParse({
        bank_account: 'ba-1',
        slip_number: 'DS-001',
        deposit_date: '2026-12-07',
      }).success
    ).toBe(true);
    expect(
      depositSlipSchema.safeParse({
        bank_account: 'ba-1',
        slip_number: '   ',
        deposit_date: '2026-12-07',
      }).success
    ).toBe(false);
  });

  it('flattens COA responses and parses pagination cleanly', () => {
    expect(flattenAccounts([{ id: '1' }])).toEqual([{ id: '1' }]);
    expect(flattenAccounts({ results: [{ id: '2' }] })).toEqual([{ id: '2' }]);
    expect(
      flattenAccounts({
        mother_coa: [{ id: 'm1' }],
        entity_coa: { co1: [{ id: 'e1' }], co2: [{ id: 'e2' }] },
      })
    ).toEqual([{ id: 'm1' }, { id: 'e1' }, { id: 'e2' }]);

    expect(
      parsePagination({
        pagination: { current_page: 2, total_pages: 5, total_count: 88 },
      })
    ).toEqual({
      currentPage: 2,
      totalPage: 5,
      totalRecords: 88,
    });
  });

  it('exports valid React components for all PR 6B pages and ChequePreview canvas', () => {
    expect(typeof BankManagementPage).toBe('function');
    expect(typeof BankReconciliationPage).toBe('function');
    expect(typeof ChequeManagementPage).toBe('function');
    expect(typeof ChequePreview).toBe('function');
  });
});
