import { z } from 'zod';
import { itemSubcategoryApi } from '../utils/itemSubcategoryApi';

const requiredCategory = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Category is required.' });

export const itemSubcategoryCreateSchema = z.object({
  company: z.union([z.string(), z.number()]).optional().default(''),
  category: requiredCategory,
  name: z
    .string()
    .trim()
    .min(1, 'Subcategory name is required.')
    .max(150, 'Subcategory name must be 150 characters or fewer.'),
});

export const itemSubcategoryEditSchema = z.object({
  company: z.union([z.string(), z.number()]).optional().default(''),
  category: z.union([z.string(), z.number()]).optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Subcategory name is required.')
    .max(150, 'Subcategory name must be 150 characters or fewer.'),
});

export function getDefaultItemSubcategoryValues(
  record = null,
  initialFilters = {},
  defaultCompanyId = ''
) {
  const resolvedCompany =
    record?.company?.id ?? record?.company_id ?? record?.company ?? defaultCompanyId ?? '';
  const resolvedCategory =
    record?.category?.id ?? record?.category ?? initialFilters?.category_id ?? '';
  return {
    company: resolvedCompany ? String(resolvedCompany) : '',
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
      Number.isFinite(catNum) && String(values?.category).trim() !== ''
        ? catNum
        : values?.category,
    name,
  };
}

export function buildItemSubcategoryFormConfig({
  defaultCompanyId = '',
  defaultCategoryId = '',
  defaultCategoryLabel = '',
  lockCompany = false,
  lockCategory = false,
  initialFilters = {},
} = {}) {
  const mergedFilters = defaultCategoryId
    ? { ...initialFilters, category_id: defaultCategoryId }
    : initialFilters;

  return {
    modelName: 'Item Subcategory',
    icon: 'solar:folder-open-broken',
    size: 'md',
    fetchDetail: false,
    utilsApi: itemSubcategoryApi.getUtils,
    schema: itemSubcategoryCreateSchema,
    editSchema: itemSubcategoryEditSchema,
    defaultValues: getDefaultItemSubcategoryValues(null, mergedFilters, defaultCompanyId),
    initialValues: (record) =>
      getDefaultItemSubcategoryValues(record, mergedFilters, defaultCompanyId),
    transformSubmit: (values, { isEdit }) => normalizeItemSubcategoryPayload(values, { isEdit }),
    fields: [
      {
        name: 'company',
        label: 'Company',
        type: 'company',
        col: 12,
        editDisabled: true,
        disabled: lockCompany,
        companyName: (record) => record?.company_name || record?.company?.company_name,
        resetOnChange: ['category'],
      },
      {
        name: 'name',
        label: 'Subcategory Name',
        type: 'text',
        col: 12,
        required: true,
        placeholder: 'e.g. Raw Materials',
      },
      {
        name: 'category',
        label: 'Category',
        type: 'dropdown',
        registryType: 'erp_inv_subcat_category',
        col: 12,
        required: true,
        editDisabled: true,
        disabled: lockCategory,
        initialOption: (record) => {
          const cid = record?.category?.id ?? record?.category ?? defaultCategoryId;
          if (!cid) return undefined;
          const label = record?.category_name
            ? record?.category_code
              ? `${record.category_name} (${record.category_code})`
              : record.category_name
            : defaultCategoryLabel || String(cid);
          return { value: String(cid), label };
        },
      },
    ],
  };
}

export const ITEM_SUBCATEGORY_FORM_CONFIG = buildItemSubcategoryFormConfig();
