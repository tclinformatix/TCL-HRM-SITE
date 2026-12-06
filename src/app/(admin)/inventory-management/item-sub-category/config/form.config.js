import { z } from 'zod';

const requiredCategory = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Category is required.' });

export const itemSubcategoryCreateSchema = z.object({
  category: requiredCategory,
  name: z
    .string()
    .trim()
    .min(1, 'Subcategory name is required.')
    .max(150, 'Subcategory name must be 150 characters or fewer.'),
});

export const itemSubcategoryEditSchema = z.object({
  category: z.union([z.string(), z.number()]).optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Subcategory name is required.')
    .max(150, 'Subcategory name must be 150 characters or fewer.'),
});

export function getDefaultItemSubcategoryValues(record = null, initialFilters = {}) {
  const resolvedCategory =
    record?.category?.id ?? record?.category ?? initialFilters?.category_id ?? '';
  return {
    category: resolvedCategory ? String(resolvedCategory) : '',
    name: record?.name || '',
  };
}

export function normalizeItemSubcategoryPayload(values, { isEdit = false } = {}) {
  const name = String(values?.name || '').trim();
  if (isEdit) {
    return { name };
  }
  const catNum = Number(values?.category);
  return {
    category:
      Number.isFinite(catNum) && String(values?.category).trim() !== '' ? catNum : values?.category,
    name,
  };
}
