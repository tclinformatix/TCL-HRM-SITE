import { z } from 'zod';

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

const MAX_RESIGNATION_LETTER_BYTES = 10 * 1024 * 1024;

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

const baseResignationFields = {
  resignation_reason: z.string().min(1, 'Resignation reason is required.'),
  reason_details: z.string().optional().or(z.literal('')),
  notice_period_type: requiredIdField('Notice period policy is required.'),
  is_payment_in_lieu: z.boolean().optional().default(false),
  notice_period_days: z.preprocess(
    preprocessNoticeDays,
    z
      .number({ error: 'Notice period days must be a number.' })
      .min(0, 'Notice period must be at least 0 days.')
      .max(365, 'Notice period cannot exceed 365 days.')
      .default(30)
  ),
  notice_period_start_date: z.string().min(1, 'Notice start date is required.'),
  payment_in_lieu_amount: z.preprocess(
    preprocessOptionalAmount,
    z.union([
      z.literal(''),
      z
        .number({ error: 'Payment amount must be a valid number.' })
        .min(0, 'Payment amount cannot be negative.'),
    ])
  ),
  employee_comments: z.string().optional().or(z.literal('')),
  resignation_letter: z.any().optional().nullable(),
};

const refineResignation = (data, ctx) => {
  // 1. Conditional requirement: reason_details when reason is "Other"
  const isOther = String(data.resignation_reason || '').toLowerCase() === 'other';
  if (isOther && (!data.reason_details || !data.reason_details.trim())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['reason_details'],
      message: 'Reason details are required when reason is "Other".',
    });
  }

  // 2. Conditional requirement: payment_in_lieu_amount when selected policy is payment in lieu
  const isPaymentInLieu =
    Boolean(data.is_payment_in_lieu) ||
    String(data.notice_period_type || '').toLowerCase().includes('lieu');
  if (isPaymentInLieu) {
    const amount = Number(data.payment_in_lieu_amount);
    if (!amount || amount <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['payment_in_lieu_amount'],
        message: 'Valid payment amount is required for payment in lieu.',
      });
    }
  }

  // 3. Enforce 10MB file size limit advertised by the upload control
  if (
    typeof File !== 'undefined' &&
    data.resignation_letter instanceof File &&
    data.resignation_letter.size > MAX_RESIGNATION_LETTER_BYTES
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['resignation_letter'],
      message: 'Resignation letter file size must be less than 10MB.',
    });
  }
};

/**
 * Zod validation schema for Employee Resignation Request (Creation)
 */
export const resignationSchema = z
  .object({
    company: optionalIdField(),
    employee: requiredIdField('Employee selection is required.'),
    ...baseResignationFields,
  })
  .superRefine(refineResignation);

/**
 * Zod validation schema for Editing an Existing Resignation Request
 * (Employee is fixed/read-only on existing records)
 */
export const editResignationSchema = z
  .object({
    employee: optionalIdField(),
    ...baseResignationFields,
  })
  .superRefine(refineResignation);

/**
 * Lean Form Configuration for Mode B (Custom Modals)
 */
export const resignationFormConfig = {
  schema: resignationSchema,
  editSchema: editResignationSchema,
};

export default resignationSchema;
