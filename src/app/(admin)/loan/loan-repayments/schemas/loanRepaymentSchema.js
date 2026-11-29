import { z } from 'zod';
import { formatCurrency } from '@/core';

const toRequiredNumber = (val) => (val === '' || val === null || val === undefined ? NaN : Number(val));

const requiredIdField = (message) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, message)
  );

/**
 * Safely parses a positive integer query parameter, falling back when missing or non-numeric.
 */
export function parsePositiveIntParam(raw, fallback = 1) {
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) ? Math.max(1, parsed) : fallback;
}

/**
 * Factory for Loan Repayment validation schema.
 * Enforces full-balance settlement against the selected loan when `loans` are provided.
 */
export function createLoanRepaymentSchema(loans = []) {
  return z
    .object({
      loan: requiredIdField('Loan is required.'),
      pay_period: requiredIdField('Pay period is required.'),
      repayment_date: z.string().min(1, 'Repayment date is required.'),
      amount_paid: z.preprocess(
        toRequiredNumber,
        z
          .number({ invalid_type_error: 'Amount paid must be greater than zero.' })
          .gt(0, 'Amount paid must be greater than zero.')
      ),
      principal_amount: z.preprocess(
        toRequiredNumber,
        z
          .number({ invalid_type_error: 'Principal amount cannot be negative.' })
          .min(0, 'Principal amount cannot be negative.')
      ),
      interest_amount: z.preprocess(
        (val) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
        z.number().min(0).default(0)
      ),
      remarks: z.string().optional().or(z.literal('')),
    })
    .superRefine((data, ctx) => {
      if (!data.loan || !Array.isArray(loans) || loans.length === 0) return;
      const selectedLoan = loans.find((l) => String(l.id) === String(data.loan));
      if (!selectedLoan) return;

      const remaining = Number(selectedLoan.remaining_balance);
      if (!Number.isNaN(remaining) && Math.abs(data.amount_paid - remaining) > 0.01) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['amount_paid'],
          message: `Amount paid must equal the full remaining balance (${formatCurrency(remaining)}).`,
        });
      }
    });
}

export const loanRepaymentSchema = createLoanRepaymentSchema();

/**
 * Shapes validated form values into the exact backend creation payload.
 * Interest is always sent as 0 for full-principal manual settlements.
 */
export function buildLoanRepaymentPayload(values) {
  return {
    loan: values.loan,
    pay_period: values.pay_period,
    repayment_date: values.repayment_date,
    amount_paid: values.amount_paid,
    principal_amount: values.principal_amount,
    interest_amount: 0,
    remarks: values.remarks ? values.remarks.trim() : '',
  };
}

/**
 * Filters raw repayment list client-side by search text, pay period, and date bounds.
 */
export function filterLoanRepayments(
  repayments = [],
  { search = '', payPeriod = '', dateFrom = '', dateTo = '' } = {}
) {
  const needle = search.trim().toLowerCase();

  return (Array.isArray(repayments) ? repayments : []).filter((repayment) => {
    const matchesSearch =
      !needle ||
      String(repayment.employee_id || '').toLowerCase().includes(needle) ||
      String(repayment.loan_type_name || '').toLowerCase().includes(needle) ||
      String(repayment.employee_full_name || '').toLowerCase().includes(needle);

    const matchesPayPeriod =
      !payPeriod ||
      (repayment.pay_period != null && String(repayment.pay_period) === String(payPeriod));

    const matchesDateFrom =
      !dateFrom ||
      (repayment.repayment_date && new Date(repayment.repayment_date) >= new Date(dateFrom));

    const matchesDateTo =
      !dateTo ||
      (repayment.repayment_date && new Date(repayment.repayment_date) <= new Date(dateTo));

    return matchesSearch && matchesPayPeriod && matchesDateFrom && matchesDateTo;
  });
}

/**
 * Aggregates KPI totals across repayments.
 */
export function computeRepaymentStats(repayments = []) {
  const list = Array.isArray(repayments) ? repayments : [];
  let totalAmountPaid = 0;
  let totalPrincipal = 0;

  for (const item of list) {
    const paid = Number(item?.amount_paid);
    const principal = Number(item?.principal_amount);
    if (!Number.isNaN(paid)) totalAmountPaid += paid;
    if (!Number.isNaN(principal)) totalPrincipal += principal;
  }

  return {
    totalCount: list.length,
    totalAmountPaid,
    totalPrincipal,
  };
}

export default loanRepaymentSchema;
