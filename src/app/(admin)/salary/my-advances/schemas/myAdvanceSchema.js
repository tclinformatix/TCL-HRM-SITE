import { z } from 'zod';

const today = () => new Date().toISOString().split('T')[0];

/**
 * Schema for Employee Self-Service Salary Advance Application
 */
export const myAdvanceSchema = z.object({
  advance_amount: z.coerce
    .number({ invalid_type_error: 'Advance amount is required' })
    .positive('Advance amount must be greater than zero'),

  advance_date: z
    .string()
    .min(1, 'Advance date is required')
    .refine((date) => !date || date <= today(), {
      message: 'Advance date cannot be in the future',
    }),

  recovery_start_period: z.coerce
    .string()
    .min(1, 'Recovery start period is required'),

  recovery_installments: z.coerce
    .number({ invalid_type_error: 'Recovery installments is required' })
    .int('Installments must be an integer')
    .min(1, 'Recovery installments must be at least 1'),

  reason: z
    .string({ required_error: 'Reason is required' })
    .min(1, 'Reason is required'),

  remarks: z.string().optional().nullable(),
});

export const editMyAdvanceSchema = myAdvanceSchema;

export default myAdvanceSchema;
