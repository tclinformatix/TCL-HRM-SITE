import { z } from 'zod';
import { serialApi } from '../utils/serialApi';

const requiredItem = z
  .union([z.string(), z.number()])
  .transform((v) => String(v ?? '').trim())
  .refine((v) => v.length > 0, { message: 'Item is required.' });

export const serialCreateSchema = z.object({
  company: z.string().optional().default(''),
  item: requiredItem,
  serial_no: z
    .string()
    .trim()
    .min(1, 'Serial number is required.')
    .max(150, 'Serial number must be 150 characters or fewer.'),
  is_active: z.boolean().default(true),
});

export const serialEditSchema = z.object({
  company: z.string().optional().default(''),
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
    company: String(record?.company?.id ?? record?.company ?? ''),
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

export function buildSerialFormConfig(initialFilters = {}) {
  return {
    modelName: 'Serial Number',
    size: 'md',
    schema: serialCreateSchema,
    editSchema: serialEditSchema,
    utilsApi: serialApi.getUtils,
    defaultValues: getDefaultSerialValues(null, { initialFilters }),
    initialValues: (record) => getDefaultSerialValues(record, { initialFilters }),
    transformSubmit: (values, { isEdit }) => normalizeSerialPayload(values, { isEdit }),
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
          const code = record?.item_code || record?.item_sku;
          return {
            value: String(itemId),
            label: code
              ? `${code}${record?.item_name ? ` — ${record.item_name}` : ''}`
              : record?.item_name || String(itemId),
          };
        },
      },
      {
        name: 'serial_no',
        type: 'text',
        label: 'Serial Number',
        placeholder: 'Enter unique serial number',
        required: true,
        col: 12,
      },
      {
        name: 'status',
        type: 'dropdown',
        registryType: 'erp_inv_serial_status',
        label: 'Status',
        required: true,
        when: (_vals, { isEdit }) => isEdit,
        col: 12,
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

export const SERIAL_FORM_CONFIG = buildSerialFormConfig();
