import { z } from 'zod';

/**
 * Zod validation schema for Employee Resignation Request (Creation)
 */
export const resignationSchema = z
  .object({
    company: z.coerce.string().optional().or(z.literal('')),
    employee: z.coerce.string().min(1, 'Employee selection is required.'),
    resignation_reason: z.string().min(1, 'Resignation reason is required.'),
    reason_details: z.string().optional().or(z.literal('')),
    notice_period_type: z.coerce.string().min(1, 'Notice period policy is required.'),
    notice_period_days: z.coerce
      .number({ invalid_type_error: 'Notice period days must be a number.' })
      .min(0, 'Notice period must be at least 0 days.')
      .max(365, 'Notice period cannot exceed 365 days.')
      .default(30),
    notice_period_start_date: z.string().min(1, 'Notice start date is required.'),
    payment_in_lieu_amount: z.coerce.number().optional().or(z.literal('')),
    employee_comments: z.string().optional().or(z.literal('')),
    resignation_letter: z.any().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    // 1. Conditional requirement: reason_details when reason is "Other"
    const isOther = String(data.resignation_reason || '').toLowerCase() === 'other';
    if (isOther && (!data.reason_details || !data.reason_details.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason_details'],
        message: 'Reason details are required when reason is "Other".',
      });
    }

    // 2. Conditional requirement: payment_in_lieu_amount when notice type is payment in lieu
    const isPaymentInLieu = String(data.notice_period_type || '').toLowerCase().includes('lieu');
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
  });

/**
 * Zod validation schema for Editing an Existing Resignation Request
 * (Employee is fixed/read-only on existing records)
 */
export const editResignationSchema = z
  .object({
    employee: z.coerce.string().optional().or(z.literal('')),
    resignation_reason: z.string().min(1, 'Resignation reason is required.'),
    reason_details: z.string().optional().or(z.literal('')),
    notice_period_type: z.coerce.string().min(1, 'Notice period policy is required.'),
    notice_period_days: z.coerce
      .number({ invalid_type_error: 'Notice period days must be a number.' })
      .min(0, 'Notice period must be at least 0 days.')
      .max(365, 'Notice period cannot exceed 365 days.')
      .default(30),
    notice_period_start_date: z.string().min(1, 'Notice start date is required.'),
    payment_in_lieu_amount: z.coerce.number().optional().or(z.literal('')),
    employee_comments: z.string().optional().or(z.literal('')),
    resignation_letter: z.any().optional().nullable(),
  })
  .superRefine((data, ctx) => {
    // 1. Conditional requirement: reason_details when reason is "Other"
    const isOther = String(data.resignation_reason || '').toLowerCase() === 'other';
    if (isOther && (!data.reason_details || !data.reason_details.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason_details'],
        message: 'Reason details are required when reason is "Other".',
      });
    }

    // 2. Conditional requirement: payment_in_lieu_amount when notice type is payment in lieu
    const isPaymentInLieu = String(data.notice_period_type || '').toLowerCase().includes('lieu');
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
  });

/**
 * Lean Form Configuration for Mode B (Custom Modals)
 */
export const resignationFormConfig = {
  schema: resignationSchema,
  editSchema: editResignationSchema,
};

export default resignationSchema;
