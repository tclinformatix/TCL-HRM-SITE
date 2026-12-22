import { z } from 'zod';
import { itemCategoryApi } from '../utils/itemCategoryApi';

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

export const itemCategoryEditSchema = z
  .object({
    _selfId: optionalId,
    company: optionalId,
    ...baseFields,
  })
  .superRefine((data, ctx) => {
    if (data._selfId && data.parent && String(data.parent) === String(data._selfId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['parent'],
        message: 'A category cannot be its own parent.',
      });
    }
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
    _selfId: record?.id ? String(record.id) : '',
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

  const companyNum = Number(values?.company);
  return {
    company:
      Number.isFinite(companyNum) && String(values?.company).trim() !== ''
        ? companyNum
        : values?.company,
    ...base,
  };
}

export function buildItemCategoryFormConfig({
  defaultCompanyId = '',
  lockCompany = false,
  initialFilters = {},
} = {}) {
  return {
    modelName: 'Item Category',
    icon: 'solar:folder-with-files-broken',
    size: 'lg',
    fetchDetail: true,
    utilsApi: itemCategoryApi.getUtils,
    schema: itemCategoryCreateSchema,
    editSchema: itemCategoryEditSchema,
    defaultValues: getDefaultItemCategoryValues(null, defaultCompanyId, initialFilters),
    initialValues: (record) => getDefaultItemCategoryValues(record, defaultCompanyId, initialFilters),
    transformSubmit: (values, { isEdit }) => normalizeItemCategoryPayload(values, { isEdit }),
    fields: [
      {
        name: 'company',
        label: 'Company',
        type: 'company',
        col: 12,
        editDisabled: true,
        disabled: lockCompany,
        companyName: (record) => record?.company_name || record?.company?.company_name,
        resetOnChange: [
          'parent',
          'inventory_account',
          'cogs_account',
          'adjustment_account',
          'wip_account',
          'direct_cost_account',
        ],
        required: true,
      },
      {
        name: 'name',
        label: 'Category Name',
        type: 'text',
        col: 6,
        required: true,
        placeholder: 'e.g. Electronics',
      },
      {
        name: 'parent',
        label: 'Parent Category',
        type: 'dropdown',
        registryType: 'erp_inv_parent_category',
        placeholder: 'Select parent category (optional)…',
        col: 6,
      },
      {
        name: 'valuation_method',
        label: 'Valuation Method',
        type: 'dropdown',
        registryType: 'erp_inv_valuation_method',
        required: true,
        col: 6,
      },
      {
        name: 'inventory_account',
        label: 'Inventory Account',
        type: 'dropdown',
        registryType: 'erp_inv_account',
        placeholder: 'Select inventory account…',
        col: 6,
      },
      {
        name: 'cogs_account',
        label: 'COGS Account',
        type: 'dropdown',
        registryType: 'erp_inv_account',
        placeholder: 'Select COGS account…',
        col: 4,
      },
      {
        name: 'adjustment_account',
        label: 'Adjustment Account',
        type: 'dropdown',
        registryType: 'erp_inv_account',
        placeholder: 'Select adjustment account…',
        col: 4,
      },
      {
        name: 'wip_account',
        label: 'WIP Account',
        type: 'dropdown',
        registryType: 'erp_inv_account',
        placeholder: 'Select WIP account…',
        col: 4,
      },
      {
        name: 'direct_cost_account',
        label: 'Direct Cost Account',
        type: 'dropdown',
        registryType: 'erp_inv_account',
        placeholder: 'Select direct cost account…',
        col: 6,
      },
      {
        name: 'category_priority',
        label: 'Category Priority',
        type: 'number',
        min: 0,
        step: 1,
        col: 6,
        helpText: 'Lower number = higher priority during cost allocation.',
      },
      {
        name: 'is_active',
        label: 'Active Status',
        type: 'switch',
        col: 12,
      },
    ],
  };
}

export const ITEM_CATEGORY_FORM_CONFIG = buildItemCategoryFormConfig();
