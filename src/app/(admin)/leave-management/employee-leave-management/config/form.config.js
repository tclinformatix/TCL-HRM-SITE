import { z } from 'zod';

export const leaveRequestSchema = z.object({
  company: z.union([z.string(), z.number()]).optional(),
  employee: z
    .union([z.string(), z.number()], { required_error: 'Employee is required.' })
    .refine((val) => Boolean(val && String(val).trim().length > 0), 'Employee is required.'),
  leave_policy: z
    .union([z.string(), z.number()], { required_error: 'Leave policy is required.' })
    .refine((val) => Boolean(val && String(val).trim().length > 0), 'Leave policy is required.'),
  leave_start_date: z.string().min(1, 'Start date is required.'),
  leave_end_date: z.string().min(1, 'End date is required.'),
  leave_reason: z.string().min(1, 'Reason for leave is required.'),
});

export const editLeaveRequestSchema = z.object({
  leave_start_date: z.string().min(1, 'Start date is required.'),
  leave_end_date: z.string().min(1, 'End date is required.'),
  leave_reason: z.string().min(1, 'Reason for leave is required.'),
});

export default leaveRequestSchema;
