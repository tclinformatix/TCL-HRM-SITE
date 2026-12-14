import { z } from 'zod';
import { ceilTo3Decimals } from '@/core';
import { assetMeterReadingApi } from '../utils/assetMeterReadingApi';

const optionalStringId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

const readingValueSchema = z
  .union([z.string(), z.number()])
  .refine((v) => String(v ?? '').trim() !== '', { message: 'Reading Value is required.' })
  .transform((v) => Number(v))
  .refine((n) => !Number.isNaN(n) && n >= 0, {
    message: 'Reading Value must be a valid non-negative number.',
  });

export const assetMeterReadingCreateSchema = z.object({
  company: optionalStringId,
  asset: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
    message: 'Asset is required.',
  }),
  meter_type: z.string().trim().min(1, 'Meter Type is required.'),
  reading_value: readingValueSchema,
  source_note: z.string().optional().default(''),
});

export const assetMeterReadingEditSchema = z.object({
  company: optionalStringId,
  asset: z.union([z.string(), z.number()]).optional().default(''),
  meter_type: z.string().trim().min(1, 'Meter Type is required.'),
  reading_value: readingValueSchema,
  source_note: z.string().optional().default(''),
});

export const assetMeterReadingSchema = assetMeterReadingCreateSchema;

const formatAssetDisplayLabel = (record, lockedAssetId = '', lockedAssetLabel = '') => {
  if (record?.asset_name) {
    return record?.asset_code ? `${record.asset_name} (${record.asset_code})` : record.asset_name;
  }
  if (record?.asset_code) return record.asset_code;
  if (record?.asset) return `Asset #${record.asset}`;
  return lockedAssetLabel || (lockedAssetId ? `Asset #${lockedAssetId}` : '');
};

export const getDefaultAssetMeterReadingValues = (
  record = null,
  lockedAssetId = '',
  defaultCompanyId = '',
  lockedAssetLabel = ''
) => ({
  company: String(
    record?.company_id || record?.company?.id || record?.company || defaultCompanyId || ''
  ),
  asset: String(record?.asset ?? lockedAssetId ?? ''),
  asset_display: formatAssetDisplayLabel(record, lockedAssetId, lockedAssetLabel),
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

export const buildAssetMeterReadingFormConfig = ({
  lockedAssetId = '',
  lockedAssetLabel = '',
  defaultCompanyId = '',
} = {}) => {
  const hasLockedAsset = Boolean(lockedAssetId);

  return {
    modelName: 'Asset Meter Reading',
    icon: 'solar:add-circle-broken',
    size: 'md',
    fetchDetail: true,
    utilsApi: assetMeterReadingApi.getUtils,
    schema: assetMeterReadingCreateSchema,
    editSchema: assetMeterReadingEditSchema,
    defaultValues: getDefaultAssetMeterReadingValues(
      null,
      lockedAssetId,
      defaultCompanyId,
      lockedAssetLabel
    ),
    initialValues: (record) =>
      getDefaultAssetMeterReadingValues(
        record,
        lockedAssetId,
        defaultCompanyId,
        lockedAssetLabel
      ),
    transformSubmit: (values, { isEdit }) =>
      normalizeAssetMeterReadingPayload(values, { isEdit }),
    fields: [
      ...(!(hasLockedAsset && defaultCompanyId)
        ? [
            {
              name: 'company',
              label: 'Company',
              type: 'company',
              col: 12,
              editDisabled: true,
              resetOnChange: ['asset'],
              required: true,
            },
          ]
        : []),
      {
        name: 'asset_display',
        label: 'Asset',
        type: 'text',
        col: 12,
        disabled: true,
        when: (_, { isEdit }) => isEdit || hasLockedAsset,
      },
      {
        name: 'asset',
        label: 'Asset',
        type: 'dropdown',
        registryType: 'erp_asset_item',
        utilsApi: assetMeterReadingApi.getUtils,
        dependsOn: 'company',
        required: true,
        isClearable: false,
        col: 12,
        when: (_, { isEdit }) => !isEdit && !hasLockedAsset,
      },
      {
        name: 'meter_type',
        label: 'Meter Type',
        type: 'dropdown',
        registryType: 'erp_asset_meter_type',
        utilsApi: assetMeterReadingApi.getUtils,
        required: true,
        isClearable: false,
        col: 6,
      },
      {
        name: 'reading_value',
        label: 'Reading Value',
        type: 'number',
        required: true,
        min: 0,
        step: '0.001',
        placeholder: 'e.g. 3.987',
        col: 6,
      },
      {
        name: 'source_note',
        label: 'Source Note',
        type: 'textarea',
        rows: 3,
        placeholder: 'Enter source notes or remarks...',
        col: 12,
      },
    ],
  };
};

export const ASSET_METER_READING_FORM_CONFIG = buildAssetMeterReadingFormConfig();
