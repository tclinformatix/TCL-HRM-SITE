import { z } from 'zod';
import { todayDhaka } from '@/utils/dhakaDate';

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
    item: z.union([z.string(), z.number()]).optional(),
    batch_number: z.string().optional(),
    manufacture_date: z.string().optional().default(''),
    expiry_date: z.string().optional().default(''),
    is_active: z.boolean().default(true),
  })
  .superRefine(dateRefinement);

export function getDefaultBatchValues(record = null, { fixedItemId = null, initialFilters = {} } = {}) {
  const resolvedItem =
    fixedItemId ?? record?.item?.id ?? record?.item ?? initialFilters?.item_id ?? '';

  return {
    item: resolvedItem ? String(resolvedItem) : '',
    batch_number: record?.batch_number || '',
    manufacture_date: record?.manufacture_date || '',
    expiry_date: record?.expiry_date || '',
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
