import { z } from 'zod';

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

/**
 * Zod validation schema for Creating a Loan Request
 */
export const loanSchema = z
  .object({
    company: z.coerce.number().optional(),
    employee: z.coerce.string().min(1, 'Employee selection is required.'),
    loan_type: z.coerce.string().min(1, 'Loan type selection is required.'),
    loan_amount: z.coerce
      .number({ invalid_type_error: 'Loan amount must be a number.' })
      .positive('Loan amount must be greater than 0.')
      .max(99999999.99, 'Loan amount cannot exceed 99,999,999.99.'),
    loan_date: z.string().min(1, 'Loan date is required.'),
    total_installments: z.coerce
      .number({ invalid_type_error: 'Total installments must be a number.' })
      .int('Total installments must be a whole number.')
      .positive('Total installments must be greater than 0.')
      .max(360, 'Total installments cannot exceed 360.'),
    interest_rate: z.coerce
      .number({ invalid_type_error: 'Interest rate must be a number.' })
      .min(0, 'Interest rate cannot be negative.')
      .max(100, 'Interest rate cannot exceed 100%.')
      .default(0),
    repayment_start_date: z.string().min(1, 'Repayment start date is required.'),
    remarks: z.string().optional().or(z.literal('')),
  })
  .superRefine(validateLoanDates);

/**
 * Zod validation schema for Editing a Loan Request
 */
export const editLoanSchema = z
  .object({
    company: z.coerce.number().optional(),
    employee: z.coerce.string().optional().or(z.literal('')),
    loan_type: z.coerce.string().min(1, 'Loan type selection is required.'),
    loan_amount: z.coerce
      .number({ invalid_type_error: 'Loan amount must be a number.' })
      .positive('Loan amount must be greater than 0.')
      .max(99999999.99, 'Loan amount cannot exceed 99,999,999.99.'),
    loan_date: z.string().min(1, 'Loan date is required.'),
    total_installments: z.coerce
      .number({ invalid_type_error: 'Total installments must be a number.' })
      .int('Total installments must be a whole number.')
      .positive('Total installments must be greater than 0.')
      .max(360, 'Total installments cannot exceed 360.'),
    interest_rate: z.coerce
      .number({ invalid_type_error: 'Interest rate must be a number.' })
      .min(0, 'Interest rate cannot be negative.')
      .max(100, 'Interest rate cannot exceed 100%.')
      .default(0),
    repayment_start_date: z.string().min(1, 'Repayment start date is required.'),
    remarks: z.string().optional().or(z.literal('')),
  })
  .superRefine(validateLoanDates);

export default loanSchema;
