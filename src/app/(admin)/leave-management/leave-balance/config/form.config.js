import { z } from 'zod';

/**
 * Validation schema for Creating a Leave Balance
 */
export const leaveBalanceSchema = z.object({
  company: z.coerce.number().min(1, 'Company is required.'),
  employee: z.union([z.string().min(1, 'Employee is required.'), z.number().min(1, 'Employee is required.')]),
  leave_policy: z.coerce.number().min(1, 'Leave policy is required.'),
  year: z.coerce.number().int('Year must be a whole number.').min(1900, 'Valid year is required.'),
  total_used_days: z.coerce.number().min(0, 'Total used days must be 0 or more.').default(0),
  carry_forward_balance: z.coerce.number().min(0, 'Carry forward balance must be 0 or more.').default(0),
});

/**
 * Validation schema for Editing an existing Leave Balance
 */
export const editLeaveBalanceSchema = z.object({
  total_used_days: z.coerce.number().min(0, 'Total used days must be 0 or more.').default(0),
  carry_forward_balance: z.coerce.number().min(0, 'Carry forward balance must be 0 or more.').default(0),
});

/**
 * Validation schema for Bulk Carry Forward of Leave Balances
 */
export const bulkCarryForwardSchema = z.object({
  company_id: z.coerce.number().min(1, 'Company is required.'),
  year: z.coerce.number().int('Year must be a whole number.').min(1900, 'Valid year is required.'),
});

export default leaveBalanceSchema;
