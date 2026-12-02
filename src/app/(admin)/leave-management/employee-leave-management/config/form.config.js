import { z } from 'zod';
import { zOptionalId, zRequiredId } from '@/core';

const endAfterStartRefine = [
  (data) => {
    if (!data.leave_start_date || !data.leave_end_date) return true;
    return data.leave_end_date >= data.leave_start_date;
  },
  {
    message: 'End date cannot be earlier than start date.',
    path: ['leave_end_date'],
  },
];

const sharedLeaveFields = {
  leave_start_date: z.string().min(1, 'Start date is required.'),
  leave_end_date: z.string().min(1, 'End date is required.'),
  leave_reason: z.string().trim().min(1, 'Reason for leave is required.'),
};

export const leaveRequestSchema = z
  .object({
    company: zOptionalId(),
    employee: zRequiredId('Employee is required.'),
    leave_policy: zRequiredId('Leave policy is required.'),
    ...sharedLeaveFields,
  })
  .refine(...endAfterStartRefine);

export const editLeaveRequestSchema = z
  .object(sharedLeaveFields)
  .refine(...endAfterStartRefine);

export default leaveRequestSchema;
