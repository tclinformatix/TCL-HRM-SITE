import { z } from 'zod';

export const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Salary' },
  { value: 'PERFORMANCE', label: 'Performance Based' },
];

export const CALCULATION_TYPE_KEYS = ['FIXED', 'PERCENTAGE', 'PERFORMANCE'];

const toRequiredId = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  return String(val).trim();
};

const toOptionalNumber = (val) => {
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

const optionalDefaultAmountField = z.preprocess(
  toOptionalNumber,
  z
    .number({ error: 'Default amount must be a valid number.' })
    .min(0, 'Default amount cannot be negative.')
    .optional()
);

const optionalPercentageField = z.preprocess(
  toOptionalNumber,
  z
    .number({ error: 'Percentage must be a valid number.' })
    .min(0, 'Percentage cannot be negative.')
    .max(100, 'Percentage cannot exceed 100%.')
    .optional()
);

const bonusTypeRefinement = (data, ctx) => {
  if (data.calculation_type === 'FIXED') {
    if (
      data.default_amount === undefined ||
      data.default_amount === null ||
      Number.isNaN(Number(data.default_amount))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['default_amount'],
        message: 'Default amount is required for fixed bonus.',
      });
    }
  } else if (data.calculation_type === 'PERCENTAGE') {
    if (
      data.percentage === undefined ||
      data.percentage === null ||
      Number.isNaN(Number(data.percentage))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['percentage'],
        message: 'Percentage is required for percentage calculation.',
      });
    }
  }
};

export const bonusTypeSchema = z
  .object({
    company: z.preprocess(toRequiredId, z.string().min(1, 'Company selection is required.')),
    bonus_name: z
      .string()
      .trim()
      .min(1, 'Bonus name is required.')
      .max(100, 'Bonus name cannot exceed 100 characters.'),
    calculation_type: z
      .enum(CALCULATION_TYPE_KEYS, {
        message: 'Please select a valid calculation type.',
      })
      .default('FIXED'),
    default_amount: optionalDefaultAmountField,
    percentage: optionalPercentageField,
    is_taxable: z.boolean().default(true),
    is_recurring: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine(bonusTypeRefinement);

export const editBonusTypeSchema = z
  .object({
    company: z.union([z.number(), z.string()]).optional().or(z.literal('')),
    bonus_name: z
      .string()
      .trim()
      .min(1, 'Bonus name is required.')
      .max(100, 'Bonus name cannot exceed 100 characters.'),
    calculation_type: z
      .enum(CALCULATION_TYPE_KEYS, {
        message: 'Please select a valid calculation type.',
      })
      .default('FIXED'),
    default_amount: optionalDefaultAmountField,
    percentage: optionalPercentageField,
    is_taxable: z.boolean().default(true),
    is_recurring: z.boolean().default(false),
    is_active: z.boolean().default(true),
    description: z.string().optional().or(z.literal('')),
  })
  .superRefine(bonusTypeRefinement);

export default bonusTypeSchema;
