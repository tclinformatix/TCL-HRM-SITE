import { z } from 'zod';
import { ceilTo3Decimals, todayDhaka } from '@/core';
import { assetMaintenancePlanApi } from '../utils/assetMaintenancePlanApi';

const hasVal = (v) => v !== '' && v !== null && v !== undefined;

const optionalStringId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()));

const baseSchemaShape = {
  company: optionalStringId,
  name: z
    .string()
    .trim()
    .min(1, 'Maintenance Plan Name is required.')
    .max(150, 'Plan name must be at most 150 characters.'),
  interval_days: z.union([z.string(), z.number()]).optional().default(''),
  interval_hours: z.union([z.string(), z.number()]).optional().default(''),
  last_service_date: z.string().optional().default(''),
  last_service_hour_meter: z.union([z.string(), z.number()]).optional().default(''),
  active: z.boolean().default(true),
};

const addMaintenanceRefinements = (schema) =>
  schema.superRefine((data, ctx) => {
    const hasDays = hasVal(data.interval_days);
    const hasHours = hasVal(data.interval_hours);

    if (hasDays === hasHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide either Interval (Days) or Interval (Hours), but not both.',
        path: ['interval_days'],
      });
    }

    if (hasDays) {
      const daysVal = Number(data.interval_days);
      if (Number.isNaN(daysVal) || daysVal <= 0 || !Number.isInteger(daysVal)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Interval (Days) must be a positive whole number.',
          path: ['interval_days'],
        });
      }
    }

    if (hasHours) {
      const hoursVal = Number(data.interval_hours);
      if (Number.isNaN(hoursVal) || hoursVal <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Interval (Hours) must be greater than 0.',
          path: ['interval_hours'],
        });
      }
    }

    if (hasVal(data.last_service_hour_meter)) {
      const meterVal = Number(data.last_service_hour_meter);
      if (Number.isNaN(meterVal) || meterVal < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Last Service Hour Meter must be a number ≥ 0.',
          path: ['last_service_hour_meter'],
        });
      }
    }
  });

export const assetMaintenancePlanCreateSchema = addMaintenanceRefinements(
  z.object({
    asset: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
      message: 'Asset is required.',
    }),
    ...baseSchemaShape,
  })
);

export const assetMaintenancePlanEditSchema = addMaintenanceRefinements(
  z.object({
    asset: z.union([z.string(), z.number()]).optional().default(''),
    ...baseSchemaShape,
  })
);

export const assetMaintenancePlanSchema = assetMaintenancePlanCreateSchema;

const formatAssetDisplayLabel = (record, lockedAssetId = '', lockedAssetLabel = '') => {
  if (record?.asset_name) {
    return record?.asset_code ? `${record.asset_name} (${record.asset_code})` : record.asset_name;
  }
  if (record?.asset_code) return record.asset_code;
  if (record?.asset) return `Asset #${record.asset}`;
  return lockedAssetLabel || (lockedAssetId ? `Asset #${lockedAssetId}` : '');
};

export const getDefaultAssetMaintenancePlanValues = (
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
  name: record?.name ?? '',
  interval_days:
    record?.interval_days !== null && record?.interval_days !== undefined
      ? String(record.interval_days)
      : '',
  interval_hours:
    record?.interval_hours !== null && record?.interval_hours !== undefined
      ? String(record.interval_hours)
      : '',
  last_service_date: record?.last_service_date ? String(record.last_service_date).slice(0, 10) : '',
  last_service_hour_meter:
    record?.last_service_hour_meter !== null && record?.last_service_hour_meter !== undefined
      ? String(record.last_service_hour_meter)
      : '',
  active: record?.active ?? true,
});

export const normalizeAssetMaintenancePlanPayload = (values, { isEdit = false } = {}) => {
  const hasDays = hasVal(values.interval_days);
  const hasHours = hasVal(values.interval_hours);

  const payload = {
    name: String(values.name ?? '').trim(),
    interval_days: hasDays ? parseInt(values.interval_days, 10) : null,
    interval_hours: hasHours ? ceilTo3Decimals(values.interval_hours) : null,
    last_service_date: values.last_service_date ? String(values.last_service_date) : null,
    last_service_hour_meter: hasVal(values.last_service_hour_meter)
      ? ceilTo3Decimals(values.last_service_hour_meter)
      : null,
    active: Boolean(values.active),
  };

  if (!isEdit) {
    payload.asset = Number(values.asset);
  }

  return payload;
};

export const buildAssetMaintenancePlanFormConfig = ({
  lockedAssetId = '',
  lockedAssetLabel = '',
  defaultCompanyId = '',
} = {}) => {
  const hasLockedAsset = Boolean(lockedAssetId);

  return {
    modelName: 'Asset Maintenance Plan',
    icon: 'solar:calendar-add-broken',
    size: 'lg',
    fetchDetail: true,
    utilsApi: assetMaintenancePlanApi.getUtils,
    schema: assetMaintenancePlanCreateSchema,
    editSchema: assetMaintenancePlanEditSchema,
    defaultValues: getDefaultAssetMaintenancePlanValues(
      null,
      lockedAssetId,
      defaultCompanyId,
      lockedAssetLabel
    ),
    initialValues: (record) =>
      getDefaultAssetMaintenancePlanValues(
        record,
        lockedAssetId,
        defaultCompanyId,
        lockedAssetLabel
      ),
    transformSubmit: (values, { isEdit }) =>
      normalizeAssetMaintenancePlanPayload(values, { isEdit }),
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
        utilsApi: assetMaintenancePlanApi.getUtils,
        dependsOn: 'company',
        required: true,
        isClearable: false,
        col: 12,
        when: (_, { isEdit }) => !isEdit && !hasLockedAsset,
      },
      {
        name: 'name',
        label: 'Maintenance Plan Name',
        type: 'text',
        required: true,
        maxLength: 150,
        placeholder: 'e.g. Komatsu Excavator Service A',
        col: 12,
      },
      {
        name: 'interval_days',
        label: 'Interval (Days)',
        type: 'number',
        min: 1,
        step: '1',
        placeholder: 'e.g. 30',
        disabled: (values) => hasVal(values?.interval_hours),
        col: 6,
      },
      {
        name: 'interval_hours',
        label: 'Interval (Hours)',
        type: 'number',
        min: 0.01,
        step: '0.01',
        placeholder: 'e.g. 250.00',
        disabled: (values) => hasVal(values?.interval_days),
        col: 6,
      },
      {
        name: 'last_service_date',
        label: 'Last Service Date',
        type: 'date',
        max: () => todayDhaka(),
        col: 6,
      },
      {
        name: 'last_service_hour_meter',
        label: 'Last Service Hour Meter (hrs)',
        type: 'number',
        min: 0,
        step: '0.001',
        placeholder: 'e.g. 1500.000',
        col: 6,
      },
      {
        name: 'active',
        label: 'Active Plan',
        type: 'switch',
        col: 12,
      },
    ],
  };
};

export const ASSET_MAINTENANCE_PLAN_FORM_CONFIG = buildAssetMaintenancePlanFormConfig();
