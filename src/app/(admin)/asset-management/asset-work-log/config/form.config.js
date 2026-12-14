import { z } from 'zod';
import { ceilTo3Decimals, todayDhaka } from '@/core';

const optionalStringId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

const numericField = (label) =>
  z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', { message: `${label} is required.` })
    .transform((v) => Number(v))
    .refine((n) => !Number.isNaN(n) && n >= 0, {
      message: `${label} must be a valid non-negative number.`,
    });

export const formatTimeToHMS = (timeStr) => {
  if (!timeStr) return '';
  const trimmed = String(timeStr).trim();
  if (trimmed.length === 5) return `${trimmed}:00`;
  return trimmed;
};

export const calculateLiveRunHours = (startTime, endTime) => {
  if (!startTime || !endTime) return null;
  try {
    const [startH, startM, startS = 0] = String(startTime).split(':').map(Number);
    const [endH, endM, endS = 0] = String(endTime).split(':').map(Number);
    if ([startH, startM, startS, endH, endM, endS].some((n) => Number.isNaN(n))) return null;

    let startMin = startH * 60 + startM + startS / 60;
    let endMin = endH * 60 + endM + endS / 60;
    if (endMin <= startMin) endMin += 24 * 60;

    const totalSeconds = Math.round((endMin - startMin) * 60);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  } catch {
    return null;
  }
};

const commonFields = {
  company: optionalStringId,
  work_date: z.string().trim().min(1, 'Work Date is required.'),
  start_time: z.string().trim().min(1, 'Start Time is required.'),
  end_time: z.string().trim().min(1, 'End Time is required.'),
  start_meter: numericField('Start Meter'),
  end_meter: numericField('End Meter'),
  project: z.string().optional().default(''),
  cost_center: z.string().optional().default(''),
  operator: z.string().optional().default(''),
  work_description: z.string().trim().min(1, 'Work Description is required.'),
  remarks: z.string().optional().default(''),
};

export const assetWorkLogCreateSchema = z.object({
  asset: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
    message: 'Asset is required.',
  }),
  asset_meter_reading: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0, {
      message: 'Asset Meter Reading is required.',
    }),
  asset_fuel_reading: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim().length > 0, {
      message: 'Asset Fuel Reading is required.',
    }),
  ...commonFields,
});

export const assetWorkLogEditSchema = z
  .object({
    asset: z.union([z.string(), z.number()]).optional().default(''),
    asset_meter_reading: z.union([z.string(), z.number()]).optional().default(''),
    asset_fuel_reading: z.union([z.string(), z.number()]).optional().default(''),
    ...commonFields,
  })
  .refine((data) => data.end_meter >= data.start_meter, {
    message: 'End Meter cannot be less than Start Meter.',
    path: ['end_meter'],
  });

export const assetWorkLogSchema = assetWorkLogCreateSchema;

export const getDefaultAssetWorkLogValues = (
  record = null,
  lockedAssetId = '',
  defaultCompanyId = ''
) => ({
  company: String(
    record?.company_id || record?.company?.id || record?.company || defaultCompanyId || ''
  ),
  asset: String(record?.asset ?? lockedAssetId ?? ''),
  asset_meter_reading:
    record?.asset_meter_reading !== undefined && record?.asset_meter_reading !== null
      ? String(record.asset_meter_reading)
      : '',
  asset_fuel_reading:
    record?.asset_fuel_reading !== undefined && record?.asset_fuel_reading !== null
      ? String(record.asset_fuel_reading)
      : '',
  work_date: record?.work_date ? String(record.work_date).slice(0, 10) : todayDhaka(),
  start_time: record?.start_time ?? '',
  end_time: record?.end_time ?? '',
  start_meter:
    record?.start_meter !== undefined && record?.start_meter !== null
      ? String(record.start_meter)
      : '',
  end_meter:
    record?.end_meter !== undefined && record?.end_meter !== null
      ? String(record.end_meter)
      : '',
  project: record?.project ? String(record.project) : '',
  cost_center: record?.cost_center ? String(record.cost_center) : '',
  operator: record?.operator ? String(record.operator) : '',
  work_description: record?.work_description ?? '',
  remarks: record?.remarks ?? '',
});

export const normalizeAssetWorkLogPayload = (values, { isEdit = false } = {}) => {
  const payload = {
    work_date: values.work_date,
    start_time: formatTimeToHMS(values.start_time),
    end_time: formatTimeToHMS(values.end_time),
    start_meter: ceilTo3Decimals(values.start_meter),
    end_meter: ceilTo3Decimals(values.end_meter),
    project: values.project ? String(values.project).trim() : null,
    cost_center: values.cost_center ? String(values.cost_center).trim() : null,
    operator: values.operator ? String(values.operator).trim() : null,
    work_description: String(values.work_description ?? '').trim(),
    remarks: String(values.remarks ?? '').trim(),
  };

  if (values.asset_meter_reading !== '' && values.asset_meter_reading !== undefined) {
    payload.asset_meter_reading = Number(values.asset_meter_reading);
  }
  if (values.asset_fuel_reading !== '' && values.asset_fuel_reading !== undefined) {
    payload.asset_fuel_reading = Number(values.asset_fuel_reading);
  }

  if (!isEdit) {
    payload.asset = Number(values.asset);
  }

  return payload;
};
