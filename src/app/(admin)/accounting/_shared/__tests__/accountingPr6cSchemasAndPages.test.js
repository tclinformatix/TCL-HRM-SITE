import { describe, it, expect } from 'vitest';
import {
  doubleEntryLinesSchema,
  flattenPeriods,
  parseCOAConfig,
  reviseVoucherSchema,
  voucherLineItemSchema,
} from '../../voucher-management/utils/helper';
import { journalEntryHeaderSchema } from '../../voucher-management/modals/JournalEntryModal';
import JournalEntryModal from '../../voucher-management/modals/JournalEntryModal';
import { paymentFormSchema } from '../../payment-management/utils/helper';
import PaymentModal from '../../payment-management/modals/PaymentModal';
import { receiptFormSchema } from '../../receipt-management/utils/helper';
import ReceiptModal from '../../receipt-management/modals/ReceiptModal';
import JournalManagementPage from '../../voucher-management/page';
import JournalDetailsPage from '../../voucher-details/[entryId]/page';
import PaymentManagementPage from '../../payment-management/page';
import PaymentDetailPage from '../../payment-management/[paymentId]/page';
import ReceiptManagementPage from '../../receipt-management/page';
import ReceiptDetailPage from '../../receipt-management/[receiptId]/page';

describe('PR 6C Financial Transactions — Double-Entry Zod Schemas, Helpers & Page Exports', () => {
  it('enforces double-entry debit === credit and positive non-zero lines on voucher schemas', () => {
    const validBalanced = [
      { account: 'a-1', cost_center: 'cc-1', debit: '1500.50', credit: '0' },
      { account: 'a-2', cost_center: 'cc-1', debit: '0', credit: '1500.50' },
    ];
    expect(doubleEntryLinesSchema.safeParse(validBalanced).success).toBe(true);

    // Unbalanced
    expect(
      doubleEntryLinesSchema.safeParse([
        { account: 'a-1', cost_center: 'cc-1', debit: '1500', credit: '0' },
        { account: 'a-2', cost_center: 'cc-1', debit: '0', credit: '1000' },
      ]).success
    ).toBe(false);

    // Line with both debit and credit positive
    expect(
      voucherLineItemSchema.safeParse({
        account: 'a-1',
        cost_center: 'cc-1',
        debit: '100',
        credit: '100',
      }).success
    ).toBe(false);

    // Revise schema requires reason + balanced lines
    expect(
      reviseVoucherSchema.safeParse({ reason: 'Updated account code', lines: validBalanced }).success
    ).toBe(true);
    expect(reviseVoucherSchema.safeParse({ reason: '   ', lines: validBalanced }).success).toBe(
      false
    );

    expect(
      journalEntryHeaderSchema.safeParse({
        company: 'co-1',
        journal: 'j-1',
        date: '2026-12-07',
        period: 'p-1',
        currency: 'c-1',
      }).success
    ).toBe(true);
  });

  it('validates paymentFormSchema conditional VENDOR, EMPLOYEE, AIT, and CHEQUE rules', () => {
    expect(
      paymentFormSchema.safeParse({
        payment_type: 'VENDOR',
        payment_method: 'EFT',
        bank_account: 'ba-1',
        payment_date: '2026-12-07',
        supplier: 'sup-1',
        amount: 2500,
        withheld_ait: 250,
      }).success
    ).toBe(true);

    // VENDOR without supplier fails
    expect(
      paymentFormSchema.safeParse({
        payment_type: 'VENDOR',
        payment_method: 'EFT',
        bank_account: 'ba-1',
        payment_date: '2026-12-07',
        supplier: '',
        amount: 2500,
      }).success
    ).toBe(false);

    // CHEQUE without cheque_book / cheque_project fails
    expect(
      paymentFormSchema.safeParse({
        payment_type: 'MISC',
        payment_method: 'CHEQUE',
        bank_account: 'ba-1',
        payment_date: '2026-12-07',
        amount: 1000,
      }).success
    ).toBe(false);

    // AIT >= amount fails
    expect(
      paymentFormSchema.safeParse({
        payment_type: 'MISC',
        payment_method: 'EFT',
        bank_account: 'ba-1',
        payment_date: '2026-12-07',
        amount: 1000,
        withheld_ait: 1000,
      }).success
    ).toBe(false);
  });

  it('validates receiptFormSchema cheque selection and allocation ceiling rules', () => {
    expect(
      receiptFormSchema.safeParse({
        receipt_type: 'CUSTOMER',
        receipt_method: 'EFT',
        bank_account: 'ba-1',
        receipt_date: '2026-12-07',
        amount: 5000,
        allocations: [{ reference: 'IPC-1', allocated_amount: 3000 }],
      }).success
    ).toBe(true);

    // Allocations > amount fails
    expect(
      receiptFormSchema.safeParse({
        receipt_type: 'CUSTOMER',
        receipt_method: 'EFT',
        bank_account: 'ba-1',
        receipt_date: '2026-12-07',
        amount: 5000,
        allocations: [{ reference: 'IPC-1', allocated_amount: 5500 }],
      }).success
    ).toBe(false);

    // Cheque receipt requires incoming_cheque
    expect(
      receiptFormSchema.safeParse({
        receipt_type: 'CUSTOMER',
        receipt_method: 'CHEQUE',
        bank_account: 'ba-1',
        receipt_date: '2026-12-07',
        amount: 5000,
      }).success
    ).toBe(false);
  });

  it('flattens nested fiscal period MetadataBuilder groups and parses Multi-COA configs', () => {
    expect(
      flattenPeriods({
        results: [{ 'FY 2026': [{ id: 'p1', name: 'Dec' }] }],
      })
    ).toEqual([{ id: 'p1', name: 'Dec' }]);

    expect(parseCOAConfig({ coa_type: 'Single COA', entity_types: ['Project'] })).toBeNull();
    expect(
      parseCOAConfig({ coa_type: 'Multi COA', entity_types: ['Project', 'Cost Center'] })
    ).toEqual([
      { value: 'Project', label: 'Project' },
      { value: 'Cost Center', label: 'Cost Center' },
    ]);
  });

  it('exports valid React components for all PR 6C list, detail, and modal views', () => {
    expect(typeof JournalManagementPage).toBe('function');
    expect(typeof JournalDetailsPage).toBe('function');
    expect(typeof JournalEntryModal).toBe('function');
    expect(typeof PaymentManagementPage).toBe('function');
    expect(typeof PaymentDetailPage).toBe('function');
    expect(typeof PaymentModal).toBe('function');
    expect(typeof ReceiptManagementPage).toBe('function');
    expect(typeof ReceiptDetailPage).toBe('function');
    expect(typeof ReceiptModal).toBe('function');
  });
});
