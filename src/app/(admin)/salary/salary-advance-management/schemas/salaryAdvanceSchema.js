import { z } from 'zod';
import { todayDhaka } from '@/core';

const validateAdvanceDate = (data, ctx) => {
  if (data.advance_date) {
    const today = todayDhaka();
    if (data.advance_date > today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['advance_date'],
        message: 'Advance date cannot be in the future.',
      });
    }
  }
};

/**
 * Zod validation schema for Creating a Salary Advance Request.
 */
export const salaryAdvanceSchema = z
  .object({
    employee: z.coerce.string().min(1, 'Employee is required.'),
    advance_amount: z.coerce
      .number({ invalid_type_error: 'Advance amount must be a number.' })
      .positive('Advance amount must be greater than zero.')
      .max(99999999.99, 'Advance amount cannot exceed 99,999,999.99.'),
    advance_date: z.string().min(1, 'Advance date is required.'),
    recovery_start_period: z.coerce.string().min(1, 'Recovery start period is required.'),
    recovery_installments: z.coerce
      .number({ invalid_type_error: 'Recovery installments must be a number.' })
      .int('Recovery installments must be a whole number.')
      .positive('Recovery installments must be greater than zero.')
      .max(120, 'Recovery installments cannot exceed 120.'),
    reason: z.string().trim().min(1, 'Reason is required.'),
    remarks: z.string().optional().or(z.literal('')),
    source_emergency_record: z.coerce.string().optional().or(z.literal('')),
  })
  .superRefine(validateAdvanceDate);

/**
 * Zod validation schema for Editing a Salary Advance Request (employee is fixed).
 */
export const editSalaryAdvanceSchema = z
  .object({
    employee: z.coerce.string().optional().or(z.literal('')),
    advance_amount: z.coerce
      .number({ invalid_type_error: 'Advance amount must be a number.' })
      .positive('Advance amount must be greater than zero.')
      .max(99999999.99, 'Advance amount cannot exceed 99,999,999.99.'),
    advance_date: z.string().min(1, 'Advance date is required.'),
    recovery_start_period: z.coerce.string().min(1, 'Recovery start period is required.'),
    recovery_installments: z.coerce
      .number({ invalid_type_error: 'Recovery installments must be a number.' })
      .int('Recovery installments must be a whole number.')
      .positive('Recovery installments must be greater than zero.')
      .max(120, 'Recovery installments cannot exceed 120.'),
    reason: z.string().trim().min(1, 'Reason is required.'),
    remarks: z.string().optional().or(z.literal('')),
  })
  .superRefine(validateAdvanceDate);
