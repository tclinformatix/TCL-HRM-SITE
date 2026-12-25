import { z } from 'zod';

const toRequiredId = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  return String(val).trim();
};

const toRequiredNumber = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : trimmed;
  }
  return val;
};

const defaultAmountField = z.preprocess(
  toRequiredNumber,
  z
    .number({ error: 'Default amount must be a valid number.' })
    .min(0, 'Default amount cannot be negative.')
);

const percentageRefinement = (data, ctx) => {
  if (data.calculation_type === 'PERCENTAGE' && Number(data.default_amount) > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['default_amount'],
      message: 'Percentage cannot exceed 100%.',
    });
  }
};

export const salaryAllowanceSchema = z
  .object({
    company: z.preprocess(toRequiredId, z.string().min(1, 'Company selection is required.')),
    allowance_name: z
      .string()
      .trim()
      .min(1, 'Allowance name is required.')
      .max(100, 'Allowance name cannot exceed 100 characters.'),
    calculation_type: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
    default_amount: defaultAmountField,
    is_taxable: z.boolean().default(true),
    is_mandatory: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine(percentageRefinement);

export const editSalaryAllowanceSchema = z
  .object({
    company: z.union([z.number(), z.string()]).optional().or(z.literal('')),
    allowance_name: z
      .string()
      .trim()
      .min(1, 'Allowance name is required.')
      .max(100, 'Allowance name cannot exceed 100 characters.'),
    calculation_type: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
    default_amount: defaultAmountField,
    is_taxable: z.boolean().default(true),
    is_mandatory: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine(percentageRefinement);

export default salaryAllowanceSchema;
