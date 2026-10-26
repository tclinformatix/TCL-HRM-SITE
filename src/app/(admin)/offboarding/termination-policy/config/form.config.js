import { z } from 'zod';

/**
 * Zod validation schema for creating a Termination Policy
 */
export const terminationPolicySchema = z.object({
  company: z.coerce
    .number({ invalid_type_error: 'Company selection is required.' })
    .min(1, 'Company selection is required.'),
  notice_period_name: z
    .string()
    .min(1, 'Notice period name is required.')
    .max(100, 'Notice period name cannot exceed 100 characters.'),
  notice_period_days: z.coerce
    .number({ invalid_type_error: 'Notice period days must be a number.' })
    .min(0, 'Notice period must be at least 0 days.')
    .max(365, 'Notice period cannot exceed 365 days.')
    .default(30),
  description: z.string().optional().or(z.literal('')),
});

/**
 * Zod validation schema for editing a Termination Policy
 */
export const editTerminationPolicySchema = terminationPolicySchema.extend({
  company: z.coerce.number().optional().or(z.literal('')),
});

/**
 * Mode B Lean Form Configuration
 */
export const terminationPolicyFormConfig = {
  schema: terminationPolicySchema,
  editSchema: editTerminationPolicySchema,
};

export default terminationPolicySchema;
