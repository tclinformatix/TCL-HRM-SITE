import { describe, it, expect } from 'vitest';
import { bankFormSchema } from '../../bank-management/modals/BankModal';
import { bankAccountFormSchema } from '../../bank-management/modals/BankAccountModal';
import { branchFormSchema } from '../../bank-management/modals/BranchesModal';
import { changeStatusSchema } from '../../bank-management/modals/ChangeStatusModal';
import { importStatementSchema } from '../../bank-reconciliation/modals/ImportStatementModal';
import { depositSlipSchema } from '../../cheque-management/modals/DepositSlipModal';
import { chequeBookSchema } from '../../cheque-management/modals/ChequeBookModal';
import {
  chequeFormSchema,
  createChequeFormSchema,
} from '../../cheque-management/modals/ChequeModal';
import { chequeReprintSchema } from '../../cheque-management/modals/ChequeReprintModal';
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

  it('validates Phase 6.1 RHF/Zod schemas for bank accounts, branches, cheque books, cheques, and reprints', () => {
    expect(
      bankAccountFormSchema.safeParse({
        bank: 'b-1',
        branch: '',
        branch_name: 'Gulshan',
        account_number: '0011223344',
        account_type: 'current_account',
        tagged_ledger_account: 'acc-1',
        city: 'Dhaka',
        zip_code: '1212',
        address: 'Road 11, Gulshan',
      }).success
    ).toBe(true);

    // Missing both registered branch and branch_name fails
    expect(
      bankAccountFormSchema.safeParse({
        bank: 'b-1',
        branch: '',
        branch_name: '',
        account_number: '0011223344',
        account_type: 'current_account',
        tagged_ledger_account: 'acc-1',
        city: 'Dhaka',
        zip_code: '1212',
        address: 'Road 11',
      }).success
    ).toBe(false);

    // Registered branch satisfies branch_name requirement
    expect(
      bankAccountFormSchema.safeParse({
        bank: 'b-1',
        branch: 'br-1',
        branch_name: '',
        account_number: '0011223344',
        account_type: 'current_account',
        tagged_ledger_account: 'acc-1',
        city: 'Dhaka',
        zip_code: '1212',
        address: 'Road 11',
      }).success
    ).toBe(true);

    expect(branchFormSchema.safeParse({ branch_name: 'Motijheel' }).success).toBe(true);
    expect(branchFormSchema.safeParse({ branch_name: '  ' }).success).toBe(false);

    expect(
      chequeBookSchema.safeParse({
        bank_account: 'ba-1',
        cheque_book_no: 'CB-100',
        first_page_number: 1,
        last_page_number: 50,
      }).success
    ).toBe(true);
    // last_page_number < first_page_number fails
    expect(
      chequeBookSchema.safeParse({
        bank_account: 'ba-1',
        cheque_book_no: 'CB-100',
        first_page_number: 50,
        last_page_number: 10,
      }).success
    ).toBe(false);

    // Issued cheque requires cheque_book & positive amount
    const baseCheque = {
      bank_account: 'ba-1',
      cheque_book: 'cb-1',
      cheque_number: 'CHQ-001',
      account: 'acc-1',
      journal_type: 'j-1',
      cost_center: 'cc-1',
      project: 'PRJ-1',
      amount: 12500,
      cheque_date: '2026-12-08',
    };
    expect(chequeFormSchema.safeParse(baseCheque).success).toBe(true);
    expect(chequeFormSchema.safeParse({ ...baseCheque, cheque_book: '' }).success).toBe(false);
    expect(chequeFormSchema.safeParse({ ...baseCheque, amount: 0 }).success).toBe(false);

    // Received cheque does NOT require cheque_book
    expect(
      createChequeFormSchema(false).safeParse({ ...baseCheque, cheque_book: '' }).success
    ).toBe(true);

    expect(chequeReprintSchema.safeParse({ reason: 'Printer paper jam' }).success).toBe(true);
    expect(chequeReprintSchema.safeParse({ reason: '   ' }).success).toBe(false);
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
