import { z } from 'zod';

/**
 * Validation schema for HR creating an employee encashment request.
 */
export const createHREncashmentSchema = z.object({
  company: z.union([z.string().min(1), z.number().min(1)]).optional(),
  employee: z.string().min(1, 'Employee is required.'),
  number_of_days_requested: z.coerce
    .number()
    .min(1, 'Days requested must be at least 1.'),
  employee_comments: z.string().optional(),
});

/**
 * Validation schema for HR editing an existing encashment request.
 */
export const editHREncashmentSchema = z.object({
  number_of_days_requested: z.coerce
    .number()
    .min(1, 'Days requested must be at least 1.'),
  employee_comments: z.string().optional(),
});

export default createHREncashmentSchema;
