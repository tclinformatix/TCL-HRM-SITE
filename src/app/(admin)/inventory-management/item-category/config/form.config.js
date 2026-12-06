import { z } from 'zod';

const requiredCompany = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Company is required.' });

const optionalId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
  .optional();

const toNullableId = (val) => {
  const s = String(val ?? '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : s;
};

const baseFields = {
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required.')
    .max(150, 'Category name must be 150 characters or fewer.'),
  parent: optionalId,
  valuation_method: z
    .string()
    .trim()
    .min(1, 'Valuation method is required.'),
  inventory_account: optionalId,
  cogs_account: optionalId,
  adjustment_account: optionalId,
  wip_account: optionalId,
  direct_cost_account: optionalId,
  category_priority: z
    .union([z.string(), z.number()])
    .transform((v) => (v === '' || v === null || v === undefined ? 0 : Number(v)))
    .refine((v) => Number.isFinite(v) && v >= 0, {
      message: 'Category priority must be 0 or greater.',
    })
    .default(10),
  is_active: z.boolean().default(true),
};

export const itemCategoryCreateSchema = z.object({
  company: requiredCompany,
  ...baseFields,
});

export const itemCategoryEditSchema = z.object({
  company: optionalId,
  ...baseFields,
});

export function getDefaultItemCategoryValues(record = null, companyId = '', initialFilters = {}) {
  const resolvedCompany =
    record?.company?.id ?? record?.company_id ?? record?.company ?? companyId ?? '';
  const extractId = (val) => {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'object') return val.id !== undefined ? String(val.id) : '';
    return String(val);
  };

  return {
    company: resolvedCompany ? String(resolvedCompany) : '',
    name: record?.name || '',
    parent: extractId(record?.parent ?? initialFilters?.parent_id),
    valuation_method: record?.valuation_method || initialFilters?.valuation_method || 'WEIGHTED_AVG',
    inventory_account: extractId(record?.inventory_account),
    cogs_account: extractId(record?.cogs_account),
    adjustment_account: extractId(record?.adjustment_account),
    wip_account: extractId(record?.wip_account),
    direct_cost_account: extractId(record?.direct_cost_account),
    category_priority: record?.category_priority ?? 10,
    is_active:
      record?.is_active !== undefined
        ? Boolean(record.is_active)
        : initialFilters?.is_active === 'false'
          ? false
          : true,
  };
}

export function normalizeItemCategoryPayload(values, { isEdit = false } = {}) {
  const base = {
    name: String(values?.name || '').trim(),
    parent: toNullableId(values?.parent),
    valuation_method: String(values?.valuation_method || '').trim(),
    inventory_account: toNullableId(values?.inventory_account),
    cogs_account: toNullableId(values?.cogs_account),
    adjustment_account: toNullableId(values?.adjustment_account),
    wip_account: toNullableId(values?.wip_account),
    direct_cost_account: toNullableId(values?.direct_cost_account),
    category_priority: Number(values?.category_priority) || 0,
    is_active: Boolean(values?.is_active ?? true),
  };

  if (isEdit) {
    return base;
  }

  return {
    company: toNullableId(values?.company),
    ...base,
  };
}
