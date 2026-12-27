import { z } from 'zod';
import { todayDhaka } from '@/core';
import { SETTLEMENT_TYPE, amountOf, defaultReceiptMethod } from '../utils/settlementFormat';

const money = z.union([z.number(), z.string()]).optional().nullable();
const text = z.string().optional().nullable();

export const settlementSchema = z
  .object({
    loan: z.union([z.string(), z.number()]).refine((value) => Boolean(value), 'Choose a loan.'),
    settlement_type: z.enum([SETTLEMENT_TYPE.FULL, SETTLEMENT_TYPE.PARTIAL]),
    amount: money,
    settlement_date: z.string().min(1, 'Choose the payment date.'),
    reschedule_option: z.enum(['FINISH_SOONER', 'PAY_LESS']),
    preferred_payment_method: text,
    reason: text,
    remarks: text,
    waive_interest: z.boolean().optional(),
    waiver_reason: text,
  })
  .superRefine((values, ctx) => {
    if (values.settlement_type === SETTLEMENT_TYPE.PARTIAL && amountOf(values.amount) <= 0) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Enter an amount above zero.' });
    }
    if (
      values.settlement_type === SETTLEMENT_TYPE.FULL &&
      values.waive_interest &&
      !values.waiver_reason?.trim()
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['waiver_reason'],
        message: 'Give a reason for waiving the interest.',
      });
    }
  });

export const settlementDefaults = ({ settlement = null, loanId = '' } = {}) => ({
  loan: settlement?.loan ?? loanId ?? '',
  settlement_type: settlement?.settlement_type || SETTLEMENT_TYPE.FULL,
  amount:
    settlement?.settlement_type === SETTLEMENT_TYPE.PARTIAL ? amountOf(settlement.amount) : '',
  settlement_date: settlement?.settlement_date || todayDhaka(),
  reschedule_option: settlement?.reschedule_option || 'FINISH_SOONER',
  preferred_payment_method: settlement?.preferred_payment_method || '',
  reason: settlement?.reason || '',
  remarks: settlement?.remarks || '',
  waive_interest: Boolean(settlement?.waive_interest),
  waiver_reason: settlement?.waiver_reason || '',
});

/** Only what applies to the choice made. HR's own fields are never sent by an employee. */
export const settlementPayload = (values, { own = false, isEdit = false } = {}) => {
  const full = values.settlement_type === SETTLEMENT_TYPE.FULL;
  const waive = full && Boolean(values.waive_interest);
  return {
    ...(isEdit ? {} : { loan: values.loan }),
    settlement_type: values.settlement_type,
    settlement_date: values.settlement_date,
    preferred_payment_method: values.preferred_payment_method || '',
    reason: values.reason?.trim() || '',
    // The server prices a full settlement itself.
    ...(full
      ? {}
      : { amount: String(values.amount), reschedule_option: values.reschedule_option }),
    ...(own
      ? {}
      : {
          remarks: values.remarks?.trim() || '',
          waive_interest: waive,
          waiver_reason: waive ? values.waiver_reason.trim() : '',
        }),
  };
};

const RECEIPT_METHODS = ['BANK', 'CASH', 'CHEQUE'];

export const receiptSchema = z
  .object({
    receipt_date: z.string().min(1, 'Choose the date the money arrived.'),
    amount: money,
    payment_method: z.enum(RECEIPT_METHODS),
    erp_bank_account_id: text,
    erp_cash_account_id: text,
    erp_cost_center_id: text,
    cheque_number: text,
    reference_no: text,
    remarks: text,
  })
  .superRefine((values, ctx) => {
    const issue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (amountOf(values.amount) <= 0) issue('amount', 'Enter an amount above zero.');
    if (values.receipt_date > todayDhaka()) {
      issue('receipt_date', 'The payment date cannot be in the future.');
    }
    if (values.payment_method === 'CASH') {
      if (!values.erp_cash_account_id) {
        issue('erp_cash_account_id', 'Choose the cash account the money went into.');
      }
      return;
    }
    if (!values.erp_bank_account_id) {
      issue('erp_bank_account_id', 'Choose the bank account the money went into.');
    }
    if (values.payment_method === 'CHEQUE' && !values.cheque_number?.trim()) {
      issue('cheque_number', 'Enter the cheque number.');
    }
  });

export const receiptDefaults = (settlement) => ({
  receipt_date: todayDhaka(),
  amount: amountOf(settlement?.quote?.receivable) || '',
  payment_method: defaultReceiptMethod(settlement),
  erp_bank_account_id: '',
  erp_cash_account_id: '',
  erp_cost_center_id: '',
  cheque_number: '',
  reference_no: '',
  remarks: '',
});

/** `expected_received` lets the server refuse a payment two people are recording at once. */
export const receiptPayload = (values, settlement) => {
  const cash = values.payment_method === 'CASH';
  return {
    receipt_date: values.receipt_date,
    amount: String(values.amount),
    payment_method: values.payment_method,
    ...(cash
      ? { erp_cash_account_id: values.erp_cash_account_id }
      : { erp_bank_account_id: values.erp_bank_account_id }),
    erp_cost_center_id: values.erp_cost_center_id || '',
    cheque_number: values.payment_method === 'CHEQUE' ? values.cheque_number.trim() : '',
    reference_no: values.reference_no?.trim() || '',
    remarks: values.remarks?.trim() || '',
    expected_received: String(settlement.amount_received),
  };
};
