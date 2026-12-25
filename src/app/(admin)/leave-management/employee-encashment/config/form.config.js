import { z } from 'zod';
import { toRequiredNumber, zRequiredId } from '@/core';

const requestedDaysField = z.preprocess(
  toRequiredNumber,
  z
    .number({ error: 'Days requested must be a valid number.' })
    .int('Days requested must be a whole number.')
    .min(1, 'Days requested must be at least 1.')
);

const commentsField = z
  .string()
  .max(500, 'Comments cannot exceed 500 characters.')
  .optional();

/**
 * Validation schema for HR creating an employee encashment request.
 */
export const createHREncashmentSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .refine((val) => String(val).trim().length > 0 && Number(val) !== 0, {
      message: 'Company is required.',
    })
    .optional(),
  employee: zRequiredId('Employee is required.'),
  number_of_days_requested: requestedDaysField,
  employee_comments: commentsField,
});

/**
 * Validation schema for HR editing an existing encashment request.
 */
export const editHREncashmentSchema = z.object({
  number_of_days_requested: requestedDaysField,
  employee_comments: commentsField,
});

export default createHREncashmentSchema;
