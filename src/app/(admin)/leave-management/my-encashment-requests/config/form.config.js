import { z } from 'zod';
import { toRequiredNumber } from '@/core';

/**
 * Validation schema for requesting leave encashment.
 */
export const encashmentRequestSchema = z.object({
  number_of_days_requested: z.preprocess(
    toRequiredNumber,
    z
      .number({ error: 'Days must be a valid number.' })
      .int('Requested days must be a whole number.')
      .min(1, 'Requested days must be at least 1.')
  ),
  employee_comments: z
    .string()
    .max(500, 'Comments cannot exceed 500 characters.')
    .optional()
    .or(z.literal('')),
});

export const editEncashmentRequestSchema = encashmentRequestSchema;
export const myEncashmentRequestSchema = encashmentRequestSchema;

export default encashmentRequestSchema;
