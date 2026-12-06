import { z } from 'zod';

export const ASSET_SUB_CATEGORY_DEFAULTS = {
  category: '',
  name: '',
  description: '',
};

export const assetSubCategorySchema = z.object({
  category: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Asset category is required'),
  name: z
    .string({ required_error: 'Sub-category name is required' })
    .trim()
    .min(1, 'Sub-category name is required')
    .max(150, 'Sub-category name must be at most 150 characters'),
  description: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v == null ? '' : v)),
});

export const normalizeAssetSubCategoryPayload = (values, { companyId, isCreate = false } = {}) => {
  if (isCreate) {
    return {
      category: Number(values.category),
      name: String(values.name || '').trim(),
      description: String(values.description || '').trim(),
      ...(companyId ? { company_id: companyId } : {}),
    };
  }
  return {
    name: String(values.name || '').trim(),
    description: String(values.description || '').trim(),
  };
};
