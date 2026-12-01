import { z } from 'zod';

export const DEDUCTION_CATEGORIES = [
  'STATUTORY',
  'TAX',
  'INSURANCE',
  'LOAN',
  'ADVANCE',
  'VOLUNTARY',
  'OTHER',
];

export const CATEGORY_OPTIONS = [
  { value: 'STATUTORY', label: 'Statutory Deduction' },
  { value: 'TAX', label: 'Tax' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'LOAN', label: 'Loan Repayment' },
  { value: 'ADVANCE', label: 'Salary Advance' },
  { value: 'VOLUNTARY', label: 'Voluntary Deduction' },
  { value: 'OTHER', label: 'Other' },
];

export const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Gross Salary' },
];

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

const toOptionalNullableNumber = (val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return null;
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

const optionalMaxDeductionAmount = z.preprocess(
  toOptionalNullableNumber,
  z
    .number({ error: 'Maximum deduction amount must be a valid number.' })
    .min(0, 'Maximum deduction amount cannot be negative.')
    .nullable()
    .optional()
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

export const salaryDeductionSchema = z
  .object({
    company: z.preprocess(toRequiredId, z.string().min(1, 'Company selection is required.')),
    deduction_name: z
      .string()
      .trim()
      .min(1, 'Deduction name is required.')
      .max(100, 'Deduction name cannot exceed 100 characters.'),
    category: z.enum(DEDUCTION_CATEGORIES, {
      message: 'Please select a valid deduction category.',
    }),
    calculation_type: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
    default_amount: defaultAmountField,
    max_deduction_amount: optionalMaxDeductionAmount,
    is_mandatory: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine(percentageRefinement);

export const editSalaryDeductionSchema = z
  .object({
    company: z.union([z.number(), z.string()]).optional().or(z.literal('')),
    deduction_name: z
      .string()
      .trim()
      .min(1, 'Deduction name is required.')
      .max(100, 'Deduction name cannot exceed 100 characters.'),
    category: z.enum(DEDUCTION_CATEGORIES, {
      message: 'Please select a valid deduction category.',
    }),
    calculation_type: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
    default_amount: defaultAmountField,
    max_deduction_amount: optionalMaxDeductionAmount,
    is_mandatory: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine(percentageRefinement);

export default salaryDeductionSchema;
