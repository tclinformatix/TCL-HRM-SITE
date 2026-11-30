import { z } from 'zod';

/**
 * Validation schema for creating a personal leave request.
 */
export const myLeaveRequestSchema = z
  .object({
    company: z.coerce.number().min(1, 'Company is required.'),
    leave_policy: z.coerce.number().min(1, 'Leave policy is required.'),
    leave_start_date: z.string().min(1, 'Start date is required.'),
    leave_end_date: z.string().min(1, 'End date is required.'),
    leave_reason: z
      .string()
      .trim()
      .min(5, 'Please provide a reason (minimum 5 characters).')
      .max(500, 'Reason cannot exceed 500 characters.'),
  })
  .refine(
    (data) => {
      if (!data.leave_start_date || !data.leave_end_date) return true;
      return new Date(data.leave_start_date) <= new Date(data.leave_end_date);
    },
    {
      message: 'End date cannot be earlier than start date.',
      path: ['leave_end_date'],
    }
  );

/**
 * Validation schema for editing an existing leave request.
 */
export const editLeaveRequestSchema = z
  .object({
    leave_policy: z.coerce.number().min(1, 'Leave policy is required.'),
    leave_start_date: z.string().min(1, 'Start date is required.'),
    leave_end_date: z.string().min(1, 'End date is required.'),
    leave_reason: z
      .string()
      .trim()
      .min(5, 'Please provide a reason (minimum 5 characters).')
      .max(500, 'Reason cannot exceed 500 characters.'),
  })
  .refine(
    (data) => {
      if (!data.leave_start_date || !data.leave_end_date) return true;
      return new Date(data.leave_start_date) <= new Date(data.leave_end_date);
    },
    {
      message: 'End date cannot be earlier than start date.',
      path: ['leave_end_date'],
    }
  );

export default myLeaveRequestSchema;
