import { z } from 'zod';
import { formatCurrency } from '@/core';

const toRequiredNumber = (val) =>
  val === '' || val === null || val === undefined ? NaN : Number(val);

const positiveAmountField = (label = 'Amount') =>
  z.preprocess(
    toRequiredNumber,
    z
      .number({ invalid_type_error: `${label} must be greater than 0.` })
      .gt(0, `${label} must be greater than 0.`)
  );

const nonNegativeRateField = (label = 'Interest rate') =>
  z.preprocess(
    toRequiredNumber,
    z
      .number({ invalid_type_error: `${label} must be 0 or more.` })
      .min(0, `${label} must be 0 or more.`)
      .max(100, `${label} cannot exceed 100%.`)
  );

const installmentsField = z.preprocess(
  toRequiredNumber,
  z
    .number({ invalid_type_error: 'Enter at least 1 installment.' })
    .int('Installments must be a whole number.')
    .min(1, 'Enter at least 1 installment.')
    .max(600, 'Installments cannot exceed 600.')
);

const calculationMethodField = z.enum(['simple', 'compound']).default('simple');

/**
 * Tab 1: Installment Calculator Schema
 */
export const installmentSchema = z.object({
  loan_amount: positiveAmountField('Loan amount'),
  interest_rate: nonNegativeRateField('Interest rate'),
  total_installments: installmentsField,
  calculation_method: calculationMethodField,
});

/**
 * Tab 2: Amortization Schedule Schema
 */
export const scheduleSchema = installmentSchema.extend({
  start_date: z.string().min(1, 'Pick a start date.'),
});

const requiredIdField = (message) =>
  z.preprocess(
    (val) => (val === null || val === undefined ? '' : String(val).trim()),
    z.string().min(1, message)
  );

/**
 * Tab 3: Eligibility Check Schema (with optional selected loan type ceilings)
 */
export function createEligibilitySchema(selectedLoanType = null) {
  return z
    .object({
      employee_id: requiredIdField('Select an employee.'),
      loan_type_id: requiredIdField('Select a loan type.'),
      requested_amount: positiveAmountField('Requested amount'),
      total_installments: installmentsField,
    })
    .superRefine((data, ctx) => {
      if (!selectedLoanType) return;

      // PERCENTAGE loan types depend on employee salary, which the backend evaluates.
      if (
        selectedLoanType.max_loan_calculation_type !== 'PERCENTAGE' &&
        selectedLoanType.max_loan_amount != null
      ) {
        const maxAmount = Number(selectedLoanType.max_loan_amount);
        if (!Number.isNaN(maxAmount) && data.requested_amount > maxAmount) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['requested_amount'],
            message: `This loan type allows at most ${formatCurrency(maxAmount)}.`,
          });
        }
      }

      if (selectedLoanType.max_repayment_period_months != null) {
        const maxInstallments = parseInt(selectedLoanType.max_repayment_period_months, 10);
        if (!Number.isNaN(maxInstallments) && data.total_installments > maxInstallments) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['total_installments'],
            message: `This loan type allows at most ${maxInstallments} installments.`,
          });
        }
      }
    });
}

export const eligibilitySchema = createEligibilitySchema();

/**
 * Tab 4: Early Settlement Schema
 */
export const settlementSchema = z.object({
  loan_id: requiredIdField('Select a loan.'),
  settlement_date: z.string().min(1, 'Pick a settlement date.'),
  penalty_rate: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? 0 : Number(val)),
    z
      .number({ invalid_type_error: 'Penalty rate must be between 0 and 100.' })
      .min(0, 'Penalty rate cannot be negative.')
      .max(100, 'Penalty rate cannot exceed 100%.')
      .default(0)
  ),
});

export default {
  installmentSchema,
  scheduleSchema,
  eligibilitySchema,
  createEligibilitySchema,
  settlementSchema,
};
