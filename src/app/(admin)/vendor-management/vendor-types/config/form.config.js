import { z } from 'zod';

export const ATTRIBUTE_DATA_TYPE_VALUES = [
  'TEXT',
  'NUMBER',
  'DATE',
  'BOOLEAN',
  'SELECT',
  'MULTISELECT',
];

export const VENDOR_TYPE_DEFAULTS = {
  name: '',
  description: '',
  is_active: true,
};

export const VENDOR_TYPE_ATTRIBUTE_DEFAULTS = {
  key: '',
  label: '',
  data_type: 'TEXT',
  is_required: false,
  options: '',
  order: 0,
};

export const vendorTypeSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(120, 'Name must be at most 120 characters'),
  description: z.string().optional().default(''),
  is_active: z.boolean().default(true),
});

export const vendorTypeAttributeSchema = z
  .object({
    key: z
      .string({ required_error: 'Attribute key is required' })
      .trim()
      .min(1, 'Attribute key is required')
      .max(64, 'Attribute key must be at most 64 characters')
      .regex(
        /^[a-zA-Z][a-zA-Z0-9_]*$/,
        'Key must start with a letter and contain only letters, digits, or underscores'
      ),
    label: z
      .string({ required_error: 'Attribute label is required' })
      .trim()
      .min(1, 'Attribute label is required')
      .max(120, 'Attribute label must be at most 120 characters'),
    data_type: z.enum(ATTRIBUTE_DATA_TYPE_VALUES).default('TEXT'),
    is_required: z.boolean().default(false),
    options: z.string().optional().default(''),
    order: z.coerce.number().int().min(0, 'Order must be 0 or greater').default(0),
  })
  .superRefine((data, ctx) => {
    if (['SELECT', 'MULTISELECT'].includes(data.data_type)) {
      const parsed = String(data.options || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (parsed.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options'],
          message: 'Provide at least one comma-separated option for Select / Multi-select fields',
        });
      }
    }
  });

export const normalizeVendorTypePayload = (values) => ({
  name: String(values.name || '').trim(),
  description: String(values.description || '').trim(),
  is_active: Boolean(values.is_active),
});

export const normalizeVendorTypeAttributePayload = (values) => {
  const isSelectLike = ['SELECT', 'MULTISELECT'].includes(values.data_type);
  const parsedOptions = isSelectLike
    ? String(values.options || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    key: String(values.key || '').trim(),
    label: String(values.label || '').trim(),
    data_type: values.data_type || 'TEXT',
    is_required: Boolean(values.is_required),
    options: parsedOptions,
    order: Number.isFinite(Number(values.order)) ? Number(values.order) : 0,
  };
};

export const VENDOR_TYPE_FORM_CONFIG = {
  modelName: 'Vendor Type',
  size: 'md',
  schema: vendorTypeSchema,
  defaultValues: VENDOR_TYPE_DEFAULTS,
  initialValues: (record) => ({
    name: record?.name || '',
    description: record?.description || '',
    is_active: record?.is_active !== false,
  }),
  transformSubmit: (values) => normalizeVendorTypePayload(values),
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Name',
      placeholder: 'e.g. Raw Material Supplier',
      required: true,
      col: 12,
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Description',
      rows: 2,
      placeholder: 'e.g. Supplies raw materials',
      col: 12,
    },
    {
      name: 'is_active',
      type: 'switch',
      label: 'Active',
      col: 12,
    },
  ],
};
