import { z } from 'zod';

export const salaryAllowanceSchema = z
  .object({
    company: z
      .union([z.number(), z.string()])
      .refine((val) => val !== '' && val !== null && val !== undefined, {
        message: 'Company selection is required.',
      }),
    allowance_name: z
      .string()
      .trim()
      .min(1, 'Allowance name is required.')
      .max(100, 'Allowance name cannot exceed 100 characters.'),
    calculation_type: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
    default_amount: z.coerce
      .number({ invalid_type_error: 'Default amount must be a valid number.' })
      .min(0, 'Default amount cannot be negative.'),
    is_taxable: z.boolean().default(true),
    is_mandatory: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.calculation_type === 'PERCENTAGE' && Number(data.default_amount) > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['default_amount'],
        message: 'Percentage cannot exceed 100%.',
      });
    }
  });

export const editSalaryAllowanceSchema = z
  .object({
    company: z.union([z.number(), z.string()]).optional().or(z.literal('')),
    allowance_name: z
      .string()
      .trim()
      .min(1, 'Allowance name is required.')
      .max(100, 'Allowance name cannot exceed 100 characters.'),
    calculation_type: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
    default_amount: z.coerce
      .number({ invalid_type_error: 'Default amount must be a valid number.' })
      .min(0, 'Default amount cannot be negative.'),
    is_taxable: z.boolean().default(true),
    is_mandatory: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.calculation_type === 'PERCENTAGE' && Number(data.default_amount) > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['default_amount'],
        message: 'Percentage cannot exceed 100%.',
      });
    }
  });

export default salaryAllowanceSchema;
