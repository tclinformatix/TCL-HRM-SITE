import { z } from 'zod';
import { todayDhaka } from '@/core';

/**
 * Schema for Employee Self-Service Salary Advance Application.
 */
export const myAdvanceSchema = z.object({
  advance_amount: z.coerce
    .number({ invalid_type_error: 'Advance amount is required' })
    .positive('Advance amount must be greater than zero')
    .max(99999999.99, 'Advance amount cannot exceed 99,999,999.99'),

  advance_date: z
    .string()
    .min(1, 'Advance date is required')
    .refine((date) => !date || date <= todayDhaka(), {
      message: 'Advance date cannot be in the future',
    }),

  recovery_start_period: z.coerce
    .string()
    .min(1, 'Recovery start period is required'),

  recovery_installments: z.coerce
    .number({ invalid_type_error: 'Recovery installments is required' })
    .int('Installments must be an integer')
    .min(1, 'Recovery installments must be at least 1')
    .default(1),

  reason: z
    .string({ required_error: 'Reason is required' })
    .trim()
    .min(1, 'Reason is required'),

  remarks: z.string().optional().nullable(),
});

export const editMyAdvanceSchema = myAdvanceSchema;

export default myAdvanceSchema;
