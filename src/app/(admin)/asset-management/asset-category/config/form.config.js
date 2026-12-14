import { z } from 'zod';
import { assetCategoryApi } from '../utils/assetCategoryApi';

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
  company: '',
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

const assetCategoryBaseShape = {
  company: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v).trim())),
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
};

const validateDepreciationRate = (data, ctx) => {
  if (RATE_REQUIRED_METHODS.includes(data.default_depreciation_method)) {
    if (data.default_depreciation_rate === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['default_depreciation_rate'],
        message: 'Depreciation rate is required for Reducing Balance or Fixed Percentage methods',
      });
    }
  }
};

export const assetCategorySchema = z.object(assetCategoryBaseShape).superRefine(validateDepreciationRate);

export const assetCategoryCreateSchema = z
  .object(assetCategoryBaseShape)
  .superRefine((data, ctx) => {
    if (!data.company) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['company'],
        message: 'Company is required.',
      });
    }
    validateDepreciationRate(data, ctx);
  });

export const normalizeAssetCategoryPayload = (values, { companyId, isCreate = false } = {}) => {
  const isRateRequired = RATE_REQUIRED_METHODS.includes(values.default_depreciation_method);
  const resolvedCompany = companyId || values.company || '';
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
  if (isCreate && resolvedCompany) {
    payload.company = resolvedCompany;
  }
  return payload;
};

export const ASSET_CATEGORY_FORM_CONFIG = {
  modelName: 'Asset Category',
  size: 'lg',
  fetchDetail: true,
  utilsApi: assetCategoryApi.getUtils,
  schema: assetCategoryCreateSchema,
  editSchema: assetCategorySchema,
  defaultValues: ASSET_CATEGORY_DEFAULTS,
  initialValues: (record) => ({
    company: String(record?.company?.id ?? record?.company_id ?? record?.company ?? ''),
    code_prefix: record?.code_prefix || '',
    name: record?.name || '',
    description: record?.description || '',
    default_is_depreciable: record?.default_is_depreciable ?? true,
    default_depreciation_method: record?.default_depreciation_method || 'STRAIGHT_LINE',
    default_useful_life_months:
      record?.default_useful_life_months !== null &&
      record?.default_useful_life_months !== undefined
        ? String(record.default_useful_life_months)
        : '',
    default_residual_percent:
      record?.default_residual_percent !== null && record?.default_residual_percent !== undefined
        ? String(record.default_residual_percent)
        : '0',
    default_depreciation_rate:
      record?.default_depreciation_rate !== null && record?.default_depreciation_rate !== undefined
        ? String(record.default_depreciation_rate)
        : '',
    default_convention: record?.default_convention || 'FULL_MONTH',
  }),
  transformSubmit: (values, { isEdit, record }) =>
    normalizeAssetCategoryPayload(values, {
      companyId: values.company || record?.company?.id || record?.company_id || record?.company,
      isCreate: !isEdit,
    }),
  fields: [
    {
      name: 'company',
      label: 'Company',
      type: 'company',
      col: 12,
      editDisabled: true,
      required: true,
    },
    {
      name: 'code_prefix',
      label: 'Code Prefix',
      type: 'text',
      col: 12,
      disabled: true,
      helperText: 'Auto-generated, cannot be changed.',
      props: { className: 'font-monospace' },
      when: (_, { isEdit, record }) => isEdit && Boolean(record?.code_prefix),
    },
    {
      name: 'name',
      label: 'Category Name',
      type: 'text',
      col: 12,
      required: true,
      placeholder: 'e.g. Heavy Equipment',
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      col: 12,
      rows: 2,
      placeholder: 'Optional description',
    },
    {
      name: 'default_is_depreciable',
      label: 'Default Is Depreciable',
      type: 'switch',
      col: 12,
    },
    {
      name: 'default_useful_life_months',
      label: 'Default Useful Life (months)',
      type: 'number',
      col: 6,
      min: 1,
      step: 1,
      placeholder: 'e.g. 60',
    },
    {
      name: 'default_residual_percent',
      label: 'Default Residual Percent (%)',
      type: 'number',
      col: 6,
      min: 0,
      max: 100,
      step: '0.01',
      placeholder: 'e.g. 10',
      required: true,
    },
    {
      name: 'default_depreciation_method',
      label: 'Depreciation Method',
      type: 'dropdown',
      registryType: 'erp_asset_depreciation_method',
      utilsApi: assetCategoryApi.getUtils,
      isClearable: false,
      col: 6,
      onChange: (val, form) => {
        if (!RATE_REQUIRED_METHODS.includes(val)) {
          form?.setValue?.('default_depreciation_rate', '');
        }
      },
    },
    {
      name: 'default_depreciation_rate',
      label: 'Depreciation Rate (%)',
      type: 'number',
      col: 6,
      min: 0,
      max: 100,
      step: '0.01',
      placeholder: 'e.g. 10',
      disabled: (values) => !RATE_REQUIRED_METHODS.includes(values?.default_depreciation_method),
      required: (values) => RATE_REQUIRED_METHODS.includes(values?.default_depreciation_method),
      helperText: (values) =>
        RATE_REQUIRED_METHODS.includes(values?.default_depreciation_method)
          ? 'Required for Reducing Balance / Fixed Percentage methods.'
          : 'Not used for selected depreciation method.',
    },
    {
      name: 'default_convention',
      label: 'Default Convention',
      type: 'dropdown',
      registryType: 'erp_asset_depreciation_convention',
      utilsApi: assetCategoryApi.getUtils,
      isClearable: false,
      col: 6,
    },
  ],
};
