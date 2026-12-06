import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';

const readingValueSchema = z
  .union([z.string(), z.number()])
  .refine((v) => String(v ?? '').trim() !== '', { message: 'Reading Value is required.' })
  .transform((v) => Number(v))
  .refine((n) => !Number.isNaN(n) && n >= 0, {
    message: 'Reading Value must be a valid non-negative number.',
  });

export const assetMeterReadingCreateSchema = z.object({
  asset: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
    message: 'Asset is required.',
  }),
  meter_type: z.string().trim().min(1, 'Meter Type is required.'),
  reading_value: readingValueSchema,
  source_note: z.string().optional().default(''),
});

export const assetMeterReadingEditSchema = z.object({
  asset: z.union([z.string(), z.number()]).optional().default(''),
  meter_type: z.string().trim().min(1, 'Meter Type is required.'),
  reading_value: readingValueSchema,
  source_note: z.string().optional().default(''),
});

export const assetMeterReadingSchema = assetMeterReadingCreateSchema;

export const getDefaultAssetMeterReadingValues = (record = null, lockedAssetId = '') => ({
  asset: String(record?.asset ?? lockedAssetId ?? ''),
  meter_type: record?.meter_type || 'HOUR_METER',
  reading_value:
    record?.reading_value !== undefined && record?.reading_value !== null
      ? String(record.reading_value)
      : '',
  source_note: record?.source_note ?? '',
});

export const normalizeAssetMeterReadingPayload = (values, { isEdit = false } = {}) => {
  const payload = {
    meter_type: values.meter_type,
    reading_value: ceilTo3Decimals(values.reading_value),
    source_note: String(values.source_note ?? '').trim(),
  };

  if (!isEdit) {
    payload.asset = Number(values.asset);
  }

  return payload;
};
