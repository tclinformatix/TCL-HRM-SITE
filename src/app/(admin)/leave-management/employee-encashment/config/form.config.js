import { z } from 'zod';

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
  employee: z.string().min(1, 'Employee is required.'),
  number_of_days_requested: z.coerce
    .number()
    .int('Days requested must be a whole number.')
    .min(1, 'Days requested must be at least 1.'),
  employee_comments: z
    .string()
    .max(500, 'Comments cannot exceed 500 characters.')
    .optional(),
});

/**
 * Validation schema for HR editing an existing encashment request.
 */
export const editHREncashmentSchema = z.object({
  number_of_days_requested: z.coerce
    .number()
    .int('Days requested must be a whole number.')
    .min(1, 'Days requested must be at least 1.'),
  employee_comments: z
    .string()
    .max(500, 'Comments cannot exceed 500 characters.')
    .optional(),
});

export default createHREncashmentSchema;
