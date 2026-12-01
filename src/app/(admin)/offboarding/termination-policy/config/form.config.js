import { z } from 'zod';

const preprocessNoticeDays = (val) => {
  if (val === undefined) return undefined;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? NaN : Number(trimmed);
  }
  return NaN;
};

/**
 * Zod validation schema for creating a Termination Policy
 */
export const terminationPolicySchema = z.object({
  company: z.coerce
    .number({ error: 'Company selection is required.' })
    .min(1, 'Company selection is required.'),
  notice_period_name: z
    .string()
    .trim()
    .min(1, 'Notice period name is required.')
    .max(30, 'Notice period name cannot exceed 30 characters.'),
  notice_period_days: z.preprocess(
    preprocessNoticeDays,
    z
      .number({ error: 'Notice period days must be a number.' })
      .min(0, 'Notice period must be at least 0 days.')
      .max(365, 'Notice period cannot exceed 365 days.')
      .default(30)
  ),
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
