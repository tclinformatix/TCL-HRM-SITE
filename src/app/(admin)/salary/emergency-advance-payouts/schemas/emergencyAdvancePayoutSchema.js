import { z } from 'zod';

/**
 * Schema for updating an unresolved Emergency Advance / Early Payout record.
 */
export const editEmergencyAdvancePayoutSchema = z.object({
  pay_period: z.string().optional().or(z.literal('')),
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a number.' })
    .positive('Amount must be greater than zero.')
    .max(99999999.99, 'Amount cannot exceed 99,999,999.99.'),
  reason: z
    .string({ required_error: 'Reason is required.' })
    .trim()
    .min(1, 'Reason is required.'),
  remarks: z.string().optional().or(z.literal('')),
  acknowledge_over_cap: z.boolean().optional(),
});

export default editEmergencyAdvancePayoutSchema;
