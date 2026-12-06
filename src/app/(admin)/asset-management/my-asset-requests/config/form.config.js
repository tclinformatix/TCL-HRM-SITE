import { z } from 'zod';

export const getTodayDhaka = () => {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

const addConditionalRequestIssues = (val, ctx) => {
  if (val.request_type === 'PROJECT' && !String(val.project ?? '').trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['project'],
      message: 'Project is required when Request Type is Project.',
    });
  }

  if (val.duration_type === 'TEMPORARY') {
    const months = Number(val.duration_months);
    if (
      String(val.duration_months ?? '').trim() === '' ||
      Number.isNaN(months) ||
      !Number.isInteger(months) ||
      months < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['duration_months'],
        message: 'Duration (Months) must be at least 1 for Temporary requests.',
      });
    }
  }
};

const quantitySchema = z
  .union([z.string(), z.number()])
  .refine((v) => String(v ?? '').trim() !== '', { message: 'Quantity is required.' })
  .transform((v) => Number(v))
  .refine((n) => Number.isInteger(n) && n >= 1, {
    message: 'Quantity must be a whole number of at least 1.',
  });

const sharedRequestFields = {
  request_type: z.enum(['PERSONAL', 'PROJECT'], {
    required_error: 'Request Type is required.',
  }),
  project: z.string().optional().default(''),
  quantity: quantitySchema,
  duration_type: z.enum(['PERMANENT', 'TEMPORARY'], {
    required_error: 'Duration Type is required.',
  }),
  duration_months: z.union([z.string(), z.number()]).optional().default(''),
  description: z.string().trim().min(1, 'Description is required.'),
  justification: z.string().trim().optional().default(''),
};

export const assetRequestCreateSchema = z
  .object({
    company: z.string().trim().min(1, 'Company is required.'),
    category: z
      .union([z.string(), z.number()])
      .refine((v) => String(v ?? '').trim().length > 0, {
        message: 'Category is required.',
      }),
    sub_category: z
      .union([z.string(), z.number()])
      .refine((v) => String(v ?? '').trim().length > 0 && Number(v) > 0, {
        message: 'Sub Category is required.',
      }),
    required_date: z
      .string()
      .trim()
      .min(1, 'Required Date is required.')
      .refine((d) => d >= getTodayDhaka(), {
        message: 'Required Date cannot be in the past.',
      }),
    ...sharedRequestFields,
  })
  .superRefine(addConditionalRequestIssues);

export const assetRequestUpdateSchema = z
  .object({
    company: z.string().optional().default(''),
    category: z.union([z.string(), z.number()]).optional().default(''),
    sub_category: z.union([z.string(), z.number()]).optional().default(''),
    required_date: z.string().trim().min(1, 'Required Date is required.'),
    ...sharedRequestFields,
  })
  .superRefine(addConditionalRequestIssues);

export const assetRequestSchema = assetRequestCreateSchema;

export const getDefaultAssetRequestValues = (record = null, fallbackCompanyId = '') => {
  if (!record) {
    return {
      company: String(fallbackCompanyId || ''),
      request_type: 'PERSONAL',
      project: '',
      category: '',
      sub_category: '',
      quantity: '1',
      required_date: '',
      duration_type: 'PERMANENT',
      duration_months: '',
      description: '',
      justification: '',
    };
  }

  return {
    company: String(record?.company_information?.company_pk || record?.company || fallbackCompanyId || ''),
    request_type: record?.request_type || 'PERSONAL',
    project: String(record?.project?.project_code || record?.project?.code || record?.project || ''),
    category: String(record?.sub_category?.category?.id || record?.category?.id || ''),
    sub_category: String(record?.sub_category?.id || record?.sub_category || ''),
    quantity: record?.quantity !== undefined && record?.quantity !== null ? String(record.quantity) : '1',
    required_date: record?.required_date ? String(record.required_date).slice(0, 10) : '',
    duration_type: record?.duration_type || 'PERMANENT',
    duration_months:
      record?.duration_months !== undefined && record?.duration_months !== null
        ? String(record.duration_months)
        : '',
    description: record?.description ?? '',
    justification: record?.justification ?? '',
  };
};

export const normalizeAssetRequestPayload = (values, { isEdit = false } = {}) => {
  const isProject = values.request_type === 'PROJECT';
  const isTemporary = values.duration_type === 'TEMPORARY';

  const payload = {
    request_type: values.request_type,
    project: isProject ? String(values.project).trim() : null,
    quantity: Number(values.quantity),
    required_date: String(values.required_date).trim(),
    duration_type: values.duration_type,
    duration_months: isTemporary ? Number(values.duration_months) : null,
    description: String(values.description ?? '').trim(),
    justification: String(values.justification ?? '').trim(),
  };

  // AssetRequestUpdateSerializer rejects modifying sub_category or company
  if (!isEdit) {
    payload.company = String(values.company).trim();
    payload.sub_category = Number(values.sub_category);
  }

  return payload;
};
