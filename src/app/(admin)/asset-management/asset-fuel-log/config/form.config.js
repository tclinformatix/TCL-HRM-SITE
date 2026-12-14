import { z } from 'zod';
import { ceilTo3Decimals, todayDhaka } from '@/core';
import { assetFuelLogApi } from '../utils/assetFuelLogApi';

const optionalStringId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

const positiveNumberSchema = (label) =>
  z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', { message: `${label} is required.` })
    .transform((v) => Number(v))
    .refine((n) => !Number.isNaN(n) && n > 0, {
      message: `${label} must be greater than zero.`,
    });

const baseFields = {
  company: optionalStringId,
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

const formatAssetDisplayLabel = (record, lockedAssetId = '', lockedAssetLabel = '') => {
  if (record?.asset_name) {
    return record?.asset_code ? `${record.asset_name} (${record.asset_code})` : record.asset_name;
  }
  if (record?.asset_code) return record.asset_code;
  if (record?.asset) return `Asset #${record.asset}`;
  return lockedAssetLabel || (lockedAssetId ? `Asset #${lockedAssetId}` : '');
};

export const getDefaultAssetFuelLogValues = (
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
  fuel_date: record?.fuel_date ? String(record.fuel_date).slice(0, 10) : todayDhaka(),
  fuel_type: record?.fuel_type || 'GASOLINE_PETROL',
  quantity:
    record?.quantity !== undefined && record?.quantity !== null ? String(record.quantity) : '',
  unit: record?.unit || 'LTR',
  rate_per_unit:
    record?.rate_per_unit !== undefined && record?.rate_per_unit !== null
      ? String(record.rate_per_unit)
      : '',
  supplier:
    record?.supplier !== undefined && record?.supplier !== null ? String(record.supplier) : '',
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

export const buildAssetFuelLogFormConfig = ({
  lockedAssetId = '',
  lockedAssetLabel = '',
  defaultCompanyId = '',
} = {}) => {
  const hasLockedAsset = Boolean(lockedAssetId);

  return {
    modelName: 'Asset Fuel Log',
    icon: 'solar:gas-station-broken',
    size: 'lg',
    fetchDetail: true,
    utilsApi: assetFuelLogApi.getUtils,
    schema: assetFuelLogCreateSchema,
    editSchema: assetFuelLogEditSchema,
    defaultValues: getDefaultAssetFuelLogValues(
      null,
      lockedAssetId,
      defaultCompanyId,
      lockedAssetLabel
    ),
    initialValues: (record) =>
      getDefaultAssetFuelLogValues(record, lockedAssetId, defaultCompanyId, lockedAssetLabel),
    transformSubmit: (values, { isEdit }) => normalizeAssetFuelLogPayload(values, { isEdit }),
    fields: [
      ...(!(hasLockedAsset && defaultCompanyId)
        ? [
            {
              name: 'company',
              label: 'Company',
              type: 'company',
              col: 12,
              editDisabled: true,
              resetOnChange: ['asset', 'supplier'],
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
        utilsApi: assetFuelLogApi.getUtils,
        dependsOn: 'company',
        required: true,
        isClearable: false,
        col: 12,
        when: (_, { isEdit }) => !isEdit && !hasLockedAsset,
      },
      {
        name: 'fuel_date',
        label: 'Fuel Date',
        type: 'date',
        required: true,
        max: () => todayDhaka(),
        col: 6,
      },
      {
        name: 'fuel_type',
        label: 'Fuel Type',
        type: 'dropdown',
        registryType: 'erp_asset_fuel_type',
        utilsApi: assetFuelLogApi.getUtils,
        required: true,
        isClearable: false,
        col: 6,
      },
      {
        name: 'quantity',
        label: 'Quantity',
        type: 'number',
        required: true,
        min: 0.001,
        step: '0.001',
        placeholder: 'e.g. 12',
        col: 4,
      },
      {
        name: 'unit',
        label: 'Unit',
        type: 'dropdown',
        registryType: 'erp_asset_fuel_unit',
        utilsApi: assetFuelLogApi.getUtils,
        required: true,
        isClearable: false,
        col: 4,
      },
      {
        name: 'rate_per_unit',
        label: 'Rate Per Unit',
        type: 'number',
        required: true,
        min: 0.001,
        step: '0.001',
        placeholder: 'e.g. 2.54',
        col: 4,
      },
      {
        name: 'supplier',
        label: 'Supplier',
        type: 'dropdown',
        registryType: 'erp_asset_supplier',
        utilsApi: assetFuelLogApi.getUtils,
        dependsOn: 'company',
        required: (_, { isEdit }) => !isEdit,
        col: 6,
        initialOption: (record) =>
          record?.supplier && record?.supplier_name
            ? { value: String(record.supplier), label: record.supplier_name }
            : undefined,
      },
      {
        name: 'slip_no',
        label: 'Slip No',
        type: 'text',
        required: true,
        placeholder: 'e.g. SLIP-123',
        col: 6,
      },
      {
        name: 'notes',
        label: 'Notes',
        type: 'textarea',
        rows: 3,
        placeholder: 'Enter remarks or extra details...',
        col: 12,
      },
    ],
  };
};

export const ASSET_FUEL_LOG_FORM_CONFIG = buildAssetFuelLogFormConfig();
