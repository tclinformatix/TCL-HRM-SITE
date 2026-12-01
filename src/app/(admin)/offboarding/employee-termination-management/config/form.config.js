import { z } from 'zod';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

const isMutual = (type) =>
  MUTUAL_TYPES.includes(type) || String(type || '').toLowerCase().includes('mutual');

const preprocessNoticeDays = (val) => {
  if (val === undefined) return undefined;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? NaN : Number(trimmed);
  }
  return NaN;
};

const preprocessOptionalAmount = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? '' : Number(trimmed);
  }
  return NaN;
};

const optionalAmountField = (label) =>
  z.preprocess(
    preprocessOptionalAmount,
    z.union([
      z.literal(''),
      z
        .number({ error: `${label} must be a valid number.` })
        .min(0, `${label} cannot be negative.`),
    ])
  );

const normalizeRequiredId = (val) => {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '';
  }
  if (typeof val === 'string') {
    return val.trim();
  }
  return '';
};

const requiredIdField = (message) =>
  z.preprocess(normalizeRequiredId, z.string().min(1, message));

const normalizeOptionalId = (val) => {
  if (val === undefined || val === null || val === '') return '';
  if (typeof val === 'number') {
    return Number.isFinite(val) ? String(val) : '';
  }
  if (typeof val === 'string') {
    return val.trim();
  }
  return '';
};

const optionalIdField = () => z.preprocess(normalizeOptionalId, z.string().optional());

/**
 * Base schema definition for Termination Request
 */
const baseTerminationFields = {
  termination_type: z.string().min(1, 'Termination type is required.'),
  termination_reason: z.string().min(1, 'Termination reason is required.'),
  reason_details: z.string().optional().or(z.literal('')),
  initiated_by: z.string().min(1, 'Initiated by selection is required.').default('hr_department'),
  notice_period_type: requiredIdField('Notice period policy is required.'),
  actual_notice_period_days: z.preprocess(
    preprocessNoticeDays,
    z
      .number({ error: 'Notice period days must be a number.' })
      .min(0, 'Notice period must be at least 0 days.')
      .max(365, 'Notice period cannot exceed 365 days.')
      .default(30)
  ),
  notice_period_start_date: z.string().min(1, 'Notice start date is required.'),
  last_working_day: z.string().optional().or(z.literal('')),
  payment_in_lieu_amount: optionalAmountField('Payment in lieu amount'),
  settlement_amount: optionalAmountField('Settlement amount'),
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
    company: optionalIdField(),
    employee: requiredIdField('Employee selection is required.'),
    ...baseTerminationFields,
  })
  .superRefine(refineTermination);

/**
 * Zod validation schema for Editing an Existing Termination Request
 * (Employee is fixed/read-only on existing records)
 */
export const editTerminationSchema = z
  .object({
    employee: optionalIdField(),
    ...baseTerminationFields,
  })
  .superRefine(refineTermination);

export default terminationSchema;
