import { z } from 'zod';
import { zRequiredNumber } from '@/core';

const endAfterStartRefine = [
  (data) => {
    if (!data.leave_start_date || !data.leave_end_date) return true;
    return new Date(data.leave_start_date) <= new Date(data.leave_end_date);
  },
  {
    message: 'End date cannot be earlier than start date.',
    path: ['leave_end_date'],
  },
];

const sharedRequestFields = {
  leave_policy: zRequiredNumber({
    invalidMessage: 'Leave policy is required.',
    min: 1,
    minMessage: 'Leave policy is required.',
  }),
  leave_start_date: z.string().min(1, 'Start date is required.'),
  leave_end_date: z.string().min(1, 'End date is required.'),
  leave_reason: z
    .string()
    .trim()
    .min(5, 'Please provide a reason (minimum 5 characters).')
    .max(500, 'Reason cannot exceed 500 characters.'),
};

/**
 * Validation schema for creating a personal leave request.
 */
export const myLeaveRequestSchema = z
  .object({
    company: zRequiredNumber({
      invalidMessage: 'Company is required.',
      min: 1,
      minMessage: 'Company is required.',
    }),
    ...sharedRequestFields,
  })
  .refine(...endAfterStartRefine);

/**
 * Validation schema for editing an existing leave request.
 */
export const editLeaveRequestSchema = z
  .object(sharedRequestFields)
  .refine(...endAfterStartRefine);

export default myLeaveRequestSchema;
