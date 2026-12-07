import { z } from 'zod';
import { todayDhaka } from '@/core';
import { batchApi } from '../utils/batchApi';

const requiredItem = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Item is required.' });

const dateRefinement = (data, ctx) => {
  const mfg = String(data.manufacture_date || '').trim();
  const exp = String(data.expiry_date || '').trim();

  if (mfg && mfg > todayDhaka()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['manufacture_date'],
      message: 'Manufacture date cannot be in the future.',
    });
  }

  if (mfg && exp && exp < mfg) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['expiry_date'],
      message: 'Expiry date cannot be earlier than manufacture date.',
    });
  }
};

export const batchCreateSchema = z
  .object({
    company: z.string().optional().default(''),
    item: requiredItem,
    batch_number: z
      .string()
      .trim()
      .min(1, 'Batch number is required.')
      .max(100, 'Batch number must be 100 characters or fewer.'),
    manufacture_date: z.string().optional().default(''),
    expiry_date: z.string().optional().default(''),
    is_active: z.boolean().default(true),
  })
  .superRefine(dateRefinement);

export const batchEditSchema = z
  .object({
    company: z.string().optional().default(''),
    item: z.union([z.string(), z.number()]).optional(),
    batch_number: z.string().optional(),
    manufacture_date: z.string().optional().default(''),
    expiry_date: z.string().optional().default(''),
    is_active: z.boolean().default(true),
  })
  .superRefine(dateRefinement);

export function getDefaultBatchValues(
  record = null,
  { fixedItemId = null, initialFilters = {} } = {}
) {
  const resolvedItem =
    fixedItemId ?? record?.item?.id ?? record?.item ?? initialFilters?.item_id ?? '';

  return {
    company: String(record?.company?.id ?? record?.company ?? ''),
    item: resolvedItem ? String(resolvedItem) : '',
    batch_number: record?.batch_number || '',
    manufacture_date: record?.manufacture_date ? String(record.manufacture_date).slice(0, 10) : '',
    expiry_date: record?.expiry_date ? String(record.expiry_date).slice(0, 10) : '',
    is_active: record?.is_active !== undefined ? Boolean(record.is_active) : true,
  };
}

export function normalizeBatchPayload(values, { isEdit = false } = {}) {
  const base = {
    manufacture_date: String(values?.manufacture_date || '').trim() || null,
    expiry_date: String(values?.expiry_date || '').trim() || null,
    is_active: Boolean(values?.is_active ?? true),
  };

  if (isEdit) {
    return base;
  }

  const itemNum = Number(values?.item);
  return {
    item:
      Number.isFinite(itemNum) && String(values?.item).trim() !== '' ? itemNum : values?.item,
    batch_number: String(values?.batch_number || '').trim(),
    ...base,
  };
}

export function buildBatchFormConfig(initialFilters = {}) {
  return {
    modelName: 'Batch',
    size: 'md',
    schema: batchCreateSchema,
    editSchema: batchEditSchema,
    utilsApi: batchApi.getUtils,
    defaultValues: getDefaultBatchValues(null, { initialFilters }),
    initialValues: (record) => getDefaultBatchValues(record, { initialFilters }),
    transformSubmit: (values, { isEdit }) => normalizeBatchPayload(values, { isEdit }),
    fields: [
      {
        name: 'company',
        type: 'company',
        col: 12,
        editDisabled: true,
        resetOnChange: ['item'],
      },
      {
        name: 'item',
        type: 'dropdown',
        registryType: 'erp_inv_item',
        label: 'Item',
        required: true,
        col: 12,
        editDisabled: true,
        initialOption: (record) => {
          const itemId = record?.item?.id ?? record?.item;
          if (!itemId) return undefined;
          return {
            value: String(itemId),
            label: record?.item_sku
              ? `${record.item_sku}${record?.item_name ? ` — ${record.item_name}` : ''}`
              : record?.item_name || String(itemId),
          };
        },
      },
      {
        name: 'batch_number',
        type: 'text',
        label: 'Batch Number',
        placeholder: 'e.g. BATCH-2026-001',
        required: true,
        editDisabled: true,
        col: 12,
      },
      {
        name: 'manufacture_date',
        type: 'date',
        label: 'Manufacture Date',
        maxDate: () => todayDhaka(),
        col: 6,
      },
      {
        name: 'expiry_date',
        type: 'date',
        label: 'Expiry Date',
        col: 6,
      },
      {
        name: 'is_active',
        type: 'switch',
        label: 'Active',
        col: 12,
      },
    ],
  };
}

export const BATCH_FORM_CONFIG = buildBatchFormConfig();
