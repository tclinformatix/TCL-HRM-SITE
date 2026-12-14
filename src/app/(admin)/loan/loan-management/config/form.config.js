import { z } from 'zod';

const toTrimmedString = (val) =>
  val === null || val === undefined ? '' : String(val).trim();

const toOptionalPositiveInt = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  return Number(val);
};

const toRequiredNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

const toDefaultZeroNumber = (val) => {
  if (val === '' || val === null || val === undefined) return 0;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

const validateLoanDates = (data, ctx) => {
  if (data.repayment_start_date && data.loan_date) {
    if (new Date(data.repayment_start_date) < new Date(data.loan_date)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['repayment_start_date'],
        message: 'Repayment start date cannot be before loan date.',
      });
    }
  }
};

const sharedLoanFields = {
  company: z.preprocess(
    toOptionalPositiveInt,
    z.number({ error: 'Company must be a valid ID.' }).optional()
  ),
  loan_type: z.preprocess(
    toTrimmedString,
    z.string().min(1, 'Loan type selection is required.')
  ),
  loan_amount: z.preprocess(
    toRequiredNumber,
    z
      .number({ error: 'Loan amount must be a number.' })
      .positive('Loan amount must be greater than 0.')
      .max(99999999.99, 'Loan amount cannot exceed 99,999,999.99.')
  ),
  loan_date: z.preprocess(
    toTrimmedString,
    z.string().min(1, 'Loan date is required.')
  ),
  total_installments: z.preprocess(
    toRequiredNumber,
    z
      .number({ error: 'Total installments must be a number.' })
      .int('Total installments must be a whole number.')
      .positive('Total installments must be greater than 0.')
      .max(360, 'Total installments cannot exceed 360.')
  ),
  interest_rate: z.preprocess(
    toDefaultZeroNumber,
    z
      .number({ error: 'Interest rate must be a number.' })
      .min(0, 'Interest rate cannot be negative.')
      .max(100, 'Interest rate cannot exceed 100%.')
  ),
  repayment_start_date: z.preprocess(
    toTrimmedString,
    z.string().min(1, 'Repayment start date is required.')
  ),
  reason: z.preprocess(
    toTrimmedString,
    z.string().min(1, 'Reason is required.')
  ),
  remarks: z.string().optional().or(z.literal('')),
};

/**
 * Zod validation schema for Creating a Loan Request
 */
export const loanSchema = z
  .object({
    ...sharedLoanFields,
    employee: z.preprocess(
      toTrimmedString,
      z.string().min(1, 'Employee selection is required.')
    ),
  })
  .superRefine(validateLoanDates);

/**
 * Zod validation schema for Editing a Loan Request
 */
export const editLoanSchema = z
  .object({
    ...sharedLoanFields,
    employee: z.preprocess(toTrimmedString, z.string().optional().or(z.literal(''))),
  })
  .superRefine(validateLoanDates);

export default loanSchema;
