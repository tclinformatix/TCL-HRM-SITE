import { z } from 'zod';

/**
 * Zod validation schema for creating a Company Salary Appraisal Setting
 */
export const salaryAppraisalSettingsSchema = z.object({
  company: z
    .union([z.string(), z.number()])
    .refine(
      (val) => val !== '' && val !== null && val !== undefined,
      'Company is required.'
    ),
  policy: z
    .union([
      z.string().min(1, 'Appraisal policy percentage is required.'),
      z.number(),
    ])
    .pipe(
      z.coerce
        .number({ invalid_type_error: 'Appraisal policy percentage is required.' })
        .min(0, 'Policy percentage must be at least 0%.')
        .max(100, 'Policy percentage cannot exceed 100%.')
    ),
  month: z.coerce
    .number({ invalid_type_error: 'Execution month is required.' })
    .int()
    .min(1, 'Month must be between 1 and 12.')
    .max(12, 'Month must be between 1 and 12.'),
  date: z.coerce
    .number({ invalid_type_error: 'Execution day is required.' })
    .int()
    .min(1, 'Day of month must be between 1 and 31.')
    .max(31, 'Day of month must be between 1 and 31.'),
  skip_employees: z.array(z.string()).optional().default([]),
});

/**
 * Zod validation schema for editing a Company Salary Appraisal Setting
 * (Company is immutable on edit)
 */
export const editSalaryAppraisalSettingsSchema = salaryAppraisalSettingsSchema.extend({
  company: z.union([z.string(), z.number()]).optional().or(z.literal('')),
});

export default salaryAppraisalSettingsSchema;
