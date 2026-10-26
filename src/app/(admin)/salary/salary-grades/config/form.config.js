import { z } from 'zod';

export const salaryGradeSchema = z
  .object({
    company: z
      .union([z.number(), z.string()])
      .refine((val) => val !== '' && val !== null && val !== undefined, {
        message: 'Company selection is required.',
      }),
    grade_name: z
      .string()
      .trim()
      .min(1, 'Grade name is required.')
      .max(100, 'Grade name cannot exceed 100 characters.'),
    min_salary: z.coerce
      .number({ invalid_type_error: 'Minimum salary must be a valid number.' })
      .min(0, 'Minimum salary cannot be negative.'),
    max_salary: z.coerce
      .number({ invalid_type_error: 'Maximum salary must be a valid number.' })
      .min(0, 'Maximum salary cannot be negative.'),
    description: z.string().optional().or(z.literal('')),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.min_salary !== undefined && data.max_salary !== undefined) {
      if (Number(data.max_salary) < Number(data.min_salary)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['max_salary'],
          message: 'Maximum salary cannot be less than minimum salary.',
        });
      }
    }
  });

export const editSalaryGradeSchema = z
  .object({
    company: z.union([z.number(), z.string()]).optional().or(z.literal('')),
    grade_name: z
      .string()
      .trim()
      .min(1, 'Grade name is required.')
      .max(100, 'Grade name cannot exceed 100 characters.'),
    min_salary: z.coerce
      .number({ invalid_type_error: 'Minimum salary must be a valid number.' })
      .min(0, 'Minimum salary cannot be negative.'),
    max_salary: z.coerce
      .number({ invalid_type_error: 'Maximum salary must be a valid number.' })
      .min(0, 'Maximum salary cannot be negative.'),
    description: z.string().optional().or(z.literal('')),
    is_active: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.min_salary !== undefined && data.max_salary !== undefined) {
      if (Number(data.max_salary) < Number(data.min_salary)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['max_salary'],
          message: 'Maximum salary cannot be less than minimum salary.',
        });
      }
    }
  });

export default salaryGradeSchema;
