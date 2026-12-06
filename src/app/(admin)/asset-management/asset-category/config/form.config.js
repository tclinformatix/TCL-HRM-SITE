import { z } from 'zod';

export const DEPRECIATION_METHOD_LABELS = {
  STRAIGHT_LINE: 'Straight Line',
  REDUCING_BALANCE: 'Reducing Balance',
  FIXED_PERCENTAGE: 'Fixed Percentage on Original Cost',
  UNITS_OF_PRODUCTION: 'Units of Production',
};

export const DEPRECIATION_CONVENTION_LABELS = {
  FULL_MONTH: 'Full Month',
  HALF_MONTH: 'Half Month',
  DAILY_PRORATA: 'Daily Pro-Rata',
};

export const RATE_REQUIRED_METHODS = ['REDUCING_BALANCE', 'FIXED_PERCENTAGE'];

export const ASSET_CATEGORY_DEFAULTS = {
  name: '',
  description: '',
  default_is_depreciable: true,
  default_depreciation_method: 'STRAIGHT_LINE',
  default_useful_life_months: '60',
  default_residual_percent: '10',
  default_depreciation_rate: '',
  default_convention: 'FULL_MONTH',
};

const optionalNumberString = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

export const assetCategorySchema = z
  .object({
    name: z
      .string({ required_error: 'Category name is required' })
      .trim()
      .min(1, 'Category name is required')
      .max(150, 'Category name must be at most 150 characters'),
    description: z
      .string()
      .nullable()
      .optional()
      .transform((v) => (v == null ? '' : v)),
    default_is_depreciable: z.boolean().default(true),
    default_depreciation_method: z.string().min(1, 'Depreciation method is required').default('STRAIGHT_LINE'),
    default_useful_life_months: optionalNumberString().refine(
      (v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 1),
      'Useful life must be at least 1 month'
    ),
    default_residual_percent: optionalNumberString().refine(
      (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100,
      'Residual percent must be between 0 and 100'
    ),
    default_depreciation_rate: optionalNumberString().refine(
      (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 100),
      'Depreciation rate must be between 0 and 100'
    ),
    default_convention: z.string().min(1, 'Depreciation convention is required').default('FULL_MONTH'),
  })
  .superRefine((data, ctx) => {
    if (RATE_REQUIRED_METHODS.includes(data.default_depreciation_method)) {
      if (data.default_depreciation_rate === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['default_depreciation_rate'],
          message: 'Depreciation rate is required for Reducing Balance or Fixed Percentage methods',
        });
      }
    }
  });

export const normalizeAssetCategoryPayload = (values, { companyId, isCreate = false } = {}) => {
  const isRateRequired = RATE_REQUIRED_METHODS.includes(values.default_depreciation_method);
  const payload = {
    name: String(values.name || '').trim(),
    description: String(values.description || '').trim(),
    default_is_depreciable: Boolean(values.default_is_depreciable),
    default_depreciation_method: values.default_depreciation_method || 'STRAIGHT_LINE',
    default_convention: values.default_convention || 'FULL_MONTH',
    default_depreciation_rate:
      isRateRequired && values.default_depreciation_rate !== ''
        ? Number(values.default_depreciation_rate)
        : null,
  };

  if (values.default_useful_life_months !== '') {
    payload.default_useful_life_months = Number(values.default_useful_life_months);
  }
  if (values.default_residual_percent !== '') {
    payload.default_residual_percent = Number(values.default_residual_percent);
  }
  if (isCreate && companyId) {
    payload.company = companyId;
  }
  return payload;
};
