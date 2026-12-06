import { z } from 'zod';

export const assetReturnRequestCreateSchema = z.object({
  company: z.string().optional().default(''),
  category_id: z.union([z.string(), z.number()]).optional().default(''),
  sub_category_id: z.union([z.string(), z.number()]).optional().default(''),
  assignment: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0 && Number(v) > 0, {
      message: 'Please select an asset assignment to return.',
    }),
  condition: z.string().trim().min(1, 'Condition at Return is required.'),
  reason: z.string().trim().min(1, 'Reason for Return is required.'),
});

export const assetReturnRequestEditSchema = z.object({
  company: z.string().optional().default(''),
  category_id: z.union([z.string(), z.number()]).optional().default(''),
  sub_category_id: z.union([z.string(), z.number()]).optional().default(''),
  assignment: z.union([z.string(), z.number()]).optional().default(''),
  condition: z.string().trim().min(1, 'Condition at Return is required.'),
  reason: z.string().trim().min(1, 'Reason for Return is required.'),
});

export const assetReturnRequestSchema = assetReturnRequestCreateSchema;

export const getDefaultAssetReturnRequestValues = (
  record = null,
  initialData = null,
  fallbackCompanyId = ''
) => {
  if (record) {
    return {
      company: String(fallbackCompanyId || ''),
      category_id: '',
      sub_category_id: '',
      assignment: String(record?.assignment?.pk ?? record?.assignment ?? ''),
      condition: record?.condition ?? '',
      reason: record?.reason ?? '',
    };
  }

  return {
    company: String(initialData?.company || fallbackCompanyId || ''),
    category_id: String(initialData?.category_id || ''),
    sub_category_id: String(initialData?.sub_category_id || ''),
    assignment: String(initialData?.assignment || ''),
    condition: '',
    reason: '',
  };
};

export const normalizeAssetReturnRequestPayload = (values, { isEdit = false } = {}) => {
  const payload = {
    condition: String(values.condition ?? '').trim(),
    reason: String(values.reason ?? '').trim(),
  };

  if (!isEdit) {
    payload.assignment = Number(values.assignment);
  }

  return payload;
};
