import { z } from 'zod';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

const isMutual = (type) =>
  MUTUAL_TYPES.includes(type) || String(type || '').toLowerCase().includes('mutual');

/**
 * Base schema definition for Termination Request
 */
const baseTerminationFields = {
  termination_type: z.string().min(1, 'Termination type is required.'),
  termination_reason: z.string().min(1, 'Termination reason is required.'),
  reason_details: z.string().optional().or(z.literal('')),
  initiated_by: z.string().min(1, 'Initiated by selection is required.').default('hr_department'),
  notice_period_type: z.coerce.string().min(1, 'Notice period policy is required.'),
  actual_notice_period_days: z.coerce
    .number({ invalid_type_error: 'Notice period days must be a number.' })
    .min(0, 'Notice period must be at least 0 days.')
    .max(365, 'Notice period cannot exceed 365 days.')
    .default(30),
  notice_period_start_date: z.string().min(1, 'Notice start date is required.'),
  last_working_day: z.string().optional().or(z.literal('')),
  payment_in_lieu_amount: z.coerce.number().optional().or(z.literal('')),
  settlement_amount: z.coerce.number().optional().or(z.literal('')),
  employee_agreement: z.boolean().optional().default(false),
  employee_comments: z.string().optional().or(z.literal('')),
  termination_letter: z.any().optional().nullable(),
  supporting_documents: z.any().optional().nullable(),
};

const refineTermination = (data, ctx) => {
  // 1. Conditional requirement: reason_details when reason is "Other"
  const isOther = String(data.termination_reason || '').toLowerCase() === 'other';
  if (isOther && (!data.reason_details || !data.reason_details.trim())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['reason_details'],
      message: 'Reason details are required when termination reason is Other.',
    });
  }

  // 2. Conditional requirements for mutual termination types
  if (isMutual(data.termination_type)) {
    const settlement = Number(data.settlement_amount);
    if (!settlement || settlement <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['settlement_amount'],
        message: 'Settlement amount is required for mutual agreement types.',
      });
    }
    if (!data.employee_agreement) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employee_agreement'],
        message: 'Employee agreement is required for mutual agreement types.',
      });
    }
  }
};

/**
 * Zod validation schema for Creating an Employee Termination Request
 */
export const terminationSchema = z
  .object({
    company: z.coerce.string().optional().or(z.literal('')),
    employee: z.coerce.string().min(1, 'Employee selection is required.'),
    ...baseTerminationFields,
  })
  .superRefine(refineTermination);

/**
 * Zod validation schema for Editing an Existing Termination Request
 * (Employee is fixed/read-only on existing records)
 */
export const editTerminationSchema = z
  .object({
    employee: z.coerce.string().optional().or(z.literal('')),
    ...baseTerminationFields,
  })
  .superRefine(refineTermination);

export default terminationSchema;
