import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { http } from '@/utils/httpClient';

import {
  LOAN_REPAYMENTS_CONFIG,
  LOAN_SETTLEMENT_CONFIG,
  MY_LOAN_SETTLEMENT_CONFIG,
} from '../config/module.config';
import {
  buildOpenLoanColumns,
  buildRepaymentColumns,
  buildSettlementColumns,
} from '../config/table.config';
import { quoteBlocker } from '../components/SettlementQuote';
import {
  receiptDefaults,
  receiptPayload,
  receiptSchema,
  settlementDefaults,
  settlementPayload,
  settlementSchema,
} from '../schemas/settlementSchema';
import { loanRepaymentApi, loanSettlementApi, myLoanSettlementApi } from '../utils/loanRepaymentApi';
import { canSettleLoan, mySettlementHref, settlementHref } from '../utils/settlementFormat';

const keys = (columns) => columns.map((column) => column.key);
const issuePaths = (result) => result.error.issues.map((issue) => issue.path[0]);

const FULL = {
  ...settlementDefaults({ loanId: 12 }),
  settlement_date: '2026-12-20',
};
const PART = { ...FULL, settlement_type: 'PARTIAL', amount: 20000 };
const RECEIPT = {
  ...receiptDefaults({ quote: { receivable: '20000.00' } }),
  receipt_date: '2026-01-05',
  payment_method: 'BANK',
  erp_bank_account_id: '3',
};

describe('Loan Repayments', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(LOAN_REPAYMENTS_CONFIG);
  testModuleConfig(LOAN_SETTLEMENT_CONFIG);
  testModuleConfig(MY_LOAN_SETTLEMENT_CONFIG);

  describe('permissions', () => {
    it('asks for the money grants on the page that uses them', () => {
      expect(LOAN_SETTLEMENT_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'update', 'delete', 'submit', 'receive', 'void'])
      );
    });

    it('never offers an employee a money action', () => {
      expect(MY_LOAN_SETTLEMENT_CONFIG.detailsPermissions).not.toContain('receive');
      expect(MY_LOAN_SETTLEMENT_CONFIG.detailsPermissions).not.toContain('void');
      ['receive', 'voidReceipt', 'closeShort'].forEach((method) => {
        expect(loanSettlementApi[method]).toBeTypeOf('function');
        expect(myLoanSettlementApi[method]).toBeUndefined();
      });
    });
  });

  describe('API', () => {
    it('leaves paging and filtering to the server', async () => {
      const get = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      const params = { company_id: 5, source: 'PAYROLL', page: 2 };
      await loanRepaymentApi.browse(params);
      await loanRepaymentApi.summary(params);
      await loanRepaymentApi.openLoans(params);
      const base = '/api/service_payroll/loan-repayments';
      expect(get).toHaveBeenNthCalledWith(1, `${base}/browse/`, { params });
      expect(get).toHaveBeenNthCalledWith(2, `${base}/summary/`, { params });
      expect(get).toHaveBeenNthCalledWith(3, `${base}/open-loans/`, { params });
    });

    it.each([
      ['HR', loanSettlementApi, '/api/service_payroll/loan-settlements'],
      ['employee', myLoanSettlementApi, '/api/service_payroll/loan/employee/settlements'],
    ])('sends %s requests to their own endpoints', async (_who, api, base) => {
      const get = vi.spyOn(http, 'get').mockResolvedValue({});
      const post = vi.spyOn(http, 'post').mockResolvedValue({});
      await api.quote({ loan_id: 12 });
      await api.submit(7);
      await api.cancel(7, { reason: 'Paid by payroll' });
      expect(get).toHaveBeenCalledWith(`${base}/quote/`, { params: { loan_id: 12 } });
      expect(post).toHaveBeenNthCalledWith(1, `${base}/7/submit/`);
      expect(post).toHaveBeenNthCalledWith(2, `${base}/7/cancel/`, { reason: 'Paid by payroll' });
    });

    it('voids one receipt of a settlement, with the reason', async () => {
      const post = vi.spyOn(http, 'post').mockResolvedValue({});
      await loanSettlementApi.voidReceipt(7, 9, 'Cheque bounced');
      expect(post).toHaveBeenCalledWith(
        '/api/service_payroll/loan-settlements/7/receipts/9/void/',
        { reason: 'Cheque bounced' }
      );
    });
  });

  describe('settlement form', () => {
    it('accepts a full settlement with no amount, and a part payment with one', () => {
      expect(settlementSchema.safeParse(FULL).success).toBe(true);
      expect(settlementSchema.safeParse(PART).success).toBe(true);
    });

    it('refuses a part payment of nothing, a missing loan, and a waiver with no reason', () => {
      expect(issuePaths(settlementSchema.safeParse({ ...PART, amount: 0 }))).toEqual(['amount']);
      expect(issuePaths(settlementSchema.safeParse({ ...FULL, loan: '' }))).toEqual(['loan']);
      expect(issuePaths(settlementSchema.safeParse({ ...FULL, waive_interest: true }))).toEqual([
        'waiver_reason',
      ]);
    });

    it('lets the server price a full settlement', () => {
      const payload = settlementPayload({ ...FULL, amount: 1 });
      expect(payload).not.toHaveProperty('amount');
      expect(payload).not.toHaveProperty('reschedule_option');
    });

    it("never sends HR's fields for an employee", () => {
      const payload = settlementPayload(
        { ...FULL, waive_interest: true, waiver_reason: 'x', remarks: 'y' },
        { own: true }
      );
      ['waive_interest', 'waiver_reason', 'remarks'].forEach((field) =>
        expect(payload).not.toHaveProperty(field)
      );
    });

    it('drops a waiver left ticked when the choice changes to a part payment', () => {
      const payload = settlementPayload({ ...PART, waive_interest: true, waiver_reason: 'x' });
      expect(payload).toMatchObject({ amount: '20000', waive_interest: false, waiver_reason: '' });
    });

    it('does not move a draft to another loan on edit', () => {
      expect(settlementPayload(FULL, { isEdit: true })).not.toHaveProperty('loan');
    });
  });

  describe('quote', () => {
    const quote = { can_settle: true, undisbursed: '0.00' };

    it('blocks a loan with another open settlement, but not the one being edited', () => {
      const busy = { ...quote, open_settlement_id: 4 };
      expect(quoteBlocker(busy, { settlementType: 'FULL' })).toMatch(/#4/);
      expect(quoteBlocker(busy, { settlementType: 'FULL', settlementId: 4 })).toBeNull();
    });

    it('allows only a part payment while some of the loan is unpaid', () => {
      const partly = { ...quote, undisbursed: '5000.00' };
      expect(quoteBlocker(partly, { settlementType: 'FULL' })).toMatch(/not been paid out/);
      expect(quoteBlocker(partly, { settlementType: 'PARTIAL' })).toBeNull();
    });
  });

  describe('recording a payment', () => {
    it('opens on what is owed today, in cash unless they asked otherwise', () => {
      const opened = receiptDefaults({ quote: { receivable: '20000.00' } });
      expect(opened).toMatchObject({ amount: 20000, payment_method: 'CASH' });
      expect(receiptSchema.safeParse(RECEIPT).success).toBe(true);
      expect(receiptDefaults({ preferred_payment_method: 'BANK' }).payment_method).toBe('BANK');
    });

    it('needs the account the money went into, and a cheque number for a cheque', () => {
      const missing = (values) => issuePaths(receiptSchema.safeParse({ ...RECEIPT, ...values }));
      expect(missing({ erp_bank_account_id: '' })).toEqual(['erp_bank_account_id']);
      expect(missing({ payment_method: 'CASH' })).toEqual(['erp_cash_account_id']);
      expect(missing({ payment_method: 'CHEQUE' })).toEqual(['cheque_number']);
      expect(missing({ receipt_date: '2999-01-01' })).toEqual(['receipt_date']);
    });

    it('sends only the chosen account, and what had been received when the form opened', () => {
      const payload = receiptPayload(
        { ...RECEIPT, payment_method: 'CASH', erp_cash_account_id: '8' },
        { amount_received: '5000.00' }
      );
      expect(payload).toMatchObject({ erp_cash_account_id: '8', expected_received: '5000.00' });
      expect(payload).not.toHaveProperty('erp_bank_account_id');
    });
  });

  describe('tables and links', () => {
    it('shows principal and interest only where interest is charged', () => {
      expect(keys(buildRepaymentColumns())).not.toContain('interest_amount');
      expect(keys(buildRepaymentColumns({ showInterest: true }))).toContain('interest_amount');
      expect(keys(buildOpenLoanColumns())).toContain('arrears');
    });

    it('leaves the employee column out of their own list', () => {
      expect(keys(buildSettlementColumns())).toContain('employee_full_name');
      expect(keys(buildSettlementColumns({ own: true }))).not.toContain('employee_full_name');
    });

    it('links to the page the viewer may open', () => {
      expect(settlementHref(7, 5)).toBe('/loan/loan-repayments/settlements/7?company=5');
      expect(mySettlementHref(7)).toBe('/loan/my-loans/settlements/7');
    });

    it('offers settling only on a loan that is paid out and still owed', () => {
      expect(canSettleLoan({ status: 'ACTIVE', remaining_balance: '10.00' })).toBe(true);
      expect(canSettleLoan({ status: 'ACTIVE', remaining_balance: '0.00' })).toBe(false);
      expect(canSettleLoan({ status: 'APPROVED', remaining_balance: '10.00' })).toBe(false);
      expect(canSettleLoan(null)).toBe(false);
    });
  });
});
