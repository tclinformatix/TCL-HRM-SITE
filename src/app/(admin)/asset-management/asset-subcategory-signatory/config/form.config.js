import { z } from 'zod';

export const ASSET_SIGNATORY_DEFAULTS = {
  level_number: '',
  name: '',
  signatory_employee_ids: [],
};

export const assetSignatorySchema = z.object({
  level_number: z.coerce
    .number({ invalid_type_error: 'Level number is required' })
    .int('Level number must be a whole number')
    .min(1, 'Level number must be at least 1'),
  name: z
    .string({ required_error: 'Layer name is required' })
    .trim()
    .min(1, 'Layer name is required')
    .max(150, 'Layer name must be at most 150 characters'),
  signatory_employee_ids: z
    .array(z.string().min(1))
    .min(1, 'Select at least one signatory employee'),
});

export const normalizeAssetSignatoryPayload = (values, { subCategoryId } = {}) => ({
  ...(subCategoryId ? { sub_category: Number(subCategoryId) } : {}),
  level_number: Number(values.level_number),
  name: String(values.name || '').trim(),
  signatory_employee_ids: Array.isArray(values.signatory_employee_ids)
    ? values.signatory_employee_ids.map(String)
    : [],
});
