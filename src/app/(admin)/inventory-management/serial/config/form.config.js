import { z } from 'zod';

const requiredItem = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Item is required.' });

export const serialCreateSchema = z.object({
  item: requiredItem,
  serial_no: z
    .string()
    .trim()
    .min(1, 'Serial number is required.')
    .max(150, 'Serial number must be 150 characters or fewer.'),
  is_active: z.boolean().default(true),
});

export const serialEditSchema = z.object({
  item: z.union([z.string(), z.number()]).optional(),
  serial_no: z
    .string()
    .trim()
    .min(1, 'Serial number is required.')
    .max(150, 'Serial number must be 150 characters or fewer.'),
  status: z.string().trim().min(1, 'Status is required.'),
  is_active: z.boolean().default(true),
});

export function getDefaultSerialValues(
  record = null,
  { fixedItemId = null, initialFilters = {} } = {}
) {
  const resolvedItem =
    fixedItemId ?? record?.item?.id ?? record?.item ?? initialFilters?.item_id ?? '';

  return {
    item: resolvedItem ? String(resolvedItem) : '',
    serial_no: record?.serial_no || '',
    status: record?.status || 'AVAILABLE',
    is_active: record?.is_active !== undefined ? Boolean(record.is_active) : true,
  };
}

export function normalizeSerialPayload(values, { isEdit = false } = {}) {
  const serialNo = String(values?.serial_no || '').trim();
  if (isEdit) {
    return {
      serial_no: serialNo,
      status: String(values?.status || 'AVAILABLE').trim(),
      is_active: Boolean(values?.is_active ?? true),
    };
  }

  const itemNum = Number(values?.item);
  return {
    item:
      Number.isFinite(itemNum) && String(values?.item).trim() !== '' ? itemNum : values?.item,
    serial_no: serialNo,
    is_active: Boolean(values?.is_active ?? true),
  };
}
