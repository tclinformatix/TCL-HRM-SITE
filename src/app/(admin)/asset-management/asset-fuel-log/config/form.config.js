import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';

const positiveNumberSchema = (label) =>
  z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', { message: `${label} is required.` })
    .transform((v) => Number(v))
    .refine((n) => !Number.isNaN(n) && n > 0, {
      message: `${label} must be greater than zero.`,
    });

const baseFields = {
  fuel_date: z.string().trim().min(1, 'Fuel Date is required.'),
  fuel_type: z.string().trim().min(1, 'Fuel Type is required.'),
  quantity: positiveNumberSchema('Quantity'),
  unit: z.string().trim().min(1, 'Unit is required.'),
  rate_per_unit: positiveNumberSchema('Rate Per Unit'),
  supplier: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
    message: 'Supplier is required.',
  }),
  slip_no: z.string().trim().min(1, 'Slip No is required.'),
  notes: z.string().optional().default(''),
};

export const assetFuelLogCreateSchema = z.object({
  asset: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
    message: 'Asset is required.',
  }),
  ...baseFields,
});

export const assetFuelLogEditSchema = z.object({
  asset: z.union([z.string(), z.number()]).optional().default(''),
  ...baseFields,
  supplier: z.union([z.string(), z.number()]).optional().default(''),
});

export const assetFuelLogSchema = assetFuelLogCreateSchema;

export const getDefaultAssetFuelLogValues = (record = null, lockedAssetId = '') => ({
  asset: String(record?.asset ?? lockedAssetId ?? ''),
  fuel_date: record?.fuel_date ? String(record.fuel_date).slice(0, 10) : '',
  fuel_type: record?.fuel_type || 'GASOLINE_PETROL',
  quantity:
    record?.quantity !== undefined && record?.quantity !== null ? String(record.quantity) : '',
  unit: record?.unit || 'LTR',
  rate_per_unit:
    record?.rate_per_unit !== undefined && record?.rate_per_unit !== null
      ? String(record.rate_per_unit)
      : '',
  supplier: record?.supplier !== undefined && record?.supplier !== null ? String(record.supplier) : '',
  slip_no: record?.slip_no ?? '',
  notes: record?.notes ?? '',
});

export const normalizeAssetFuelLogPayload = (values, { isEdit = false } = {}) => {
  const payload = {
    fuel_date: values.fuel_date,
    fuel_type: values.fuel_type,
    quantity: ceilTo3Decimals(values.quantity),
    unit: values.unit,
    rate_per_unit: ceilTo3Decimals(values.rate_per_unit),
    slip_no: String(values.slip_no ?? '').trim(),
    notes: String(values.notes ?? '').trim(),
  };

  if (values.supplier !== undefined && String(values.supplier).trim() !== '') {
    payload.supplier = String(values.supplier).trim();
  }

  if (!isEdit) {
    payload.asset = Number(values.asset);
  }

  return payload;
};
