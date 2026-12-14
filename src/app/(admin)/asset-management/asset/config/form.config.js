import { z } from 'zod';
import { isValidIpAddress } from '@/utils/validators';

export const FIELD_KEY_ALIASES = {
  brand: 'brand',
  'model / model number': 'model',
  model: 'model',
  'serial number': 'serial_no',
  serial_no: 'serial_no',
  'year of manufacture': 'year_of_manufacture',
  year_of_manufacture: 'year_of_manufacture',
  'chassis number': 'chassis_no',
  chassis_no: 'chassis_no',
  'engine number': 'engine_no',
  'engine no': 'engine_no',
  engine_no: 'engine_no',
  'registration / license plate': 'registration_no',
  registration_no: 'registration_no',
  'registration expiry date': 'registration_expiry',
  'registration expiry': 'registration_expiry',
  registration_expiry: 'registration_expiry',
  'physical address / location': 'address',
  address: 'address',
  'land area': 'land_area',
  land_area: 'land_area',
  'land area unit': 'land_area_unit',
  land_area_unit: 'land_area_unit',
  'gps coordinates': 'gps_coordinates',
  gps_coordinates: 'gps_coordinates',
  'ip address': 'ip_address',
  ip_address: 'ip_address',
  'mac address': 'mac_address',
  mac_address: 'mac_address',
  hostname: 'hostname',
  'operating system / firmware': 'os_version',
  os_version: 'os_version',
  'capacity / power rating': 'capacity',
  capacity: 'capacity',
  'capacity unit': 'capacity_unit',
  capacity_unit: 'capacity_unit',
  'purchase date': 'purchase_date',
  purchase_date: 'purchase_date',
  'purchase cost': 'purchase_cost',
  purchase_cost: 'purchase_cost',
  'warranty end date': 'warranty_end_date',
  warranty_end_date: 'warranty_end_date',
  'insurance policy number': 'insurance_policy_no',
  insurance_policy_no: 'insurance_policy_no',
  'insurance expiry date': 'insurance_expiry',
  insurance_expiry: 'insurance_expiry',
  'insured / sum assured value': 'insured_value',
  insured_value: 'insured_value',
  'current location': 'current_location',
  location: 'current_location',
  current_location: 'current_location',
  project: 'project',
  'current project': 'project',
  custodian: 'custodian',
  'responsible person': 'custodian',
  'custodian / responsible person': 'custodian',
  'requires fuel log': 'requires_fuel_log',
  requires_fuel_log: 'requires_fuel_log',
  'requires meter log': 'requires_meter_log',
  requires_meter_log: 'requires_meter_log',
  'requires work log': 'requires_work_log',
  requires_work_log: 'requires_work_log',
};

export const BOOLEAN_FIELD_KEYS = new Set([
  'requires_fuel_log',
  'requires_meter_log',
  'requires_work_log',
]);

export const NUMBER_FIELD_KEYS = new Set([
  'purchase_cost',
  'insured_value',
  'land_area',
  'year_of_manufacture',
]);

export const DROPDOWN_FIELD_TYPES = {
  current_location: 'erp_asset_location',
  project: 'erp_asset_project',
  custodian: 'erp_asset_custodian',
  land_area_unit: 'erp_asset_land_area_unit',
};

/** Base fields always rendered in the fixed top sections of AssetModal (never duplicated dynamically). */
export const BASE_DYNAMIC_EXCLUSIONS = new Set([
  'name',
  'category',
  'sub_category',
  'current_location',
  'project',
  'custodian',
  'purchase_date',
  'purchase_cost',
  'warranty_end_date',
  'insurance_policy_no',
  'insurance_expiry',
  'insured_value',
]);

export const normalizeRequirementLevel = (value) =>
  String(value || 'OPTIONAL')
    .trim()
    .toUpperCase();

export const toCanonicalAssetFieldKey = (raw) => {
  const normalized = String(raw || '')
    .trim()
    .toLowerCase();
  if (FIELD_KEY_ALIASES[normalized]) return FIELD_KEY_ALIASES[normalized];
  return normalized.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
};

export const humanizeAssetFieldKey = (key) =>
  String(key || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const isDateLikeAssetField = (fieldKey) => {
  const k = String(fieldKey || '').toLowerCase();
  return k.includes('date') || k.includes('expiry');
};

export const toDateInput = (value) => {
  if (!value) return '';
  const raw = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : '';
};

/**
 * Merges category-inherited and sub-category-specific requirement lists into a
 * `{ [apiKey]: { key, label, requirement } }` map (sub-category overrides inherited).
 */
export const resolveRequirementMap = ({
  inherited = [],
  specific = [],
  schemaObject = null,
} = {}) => {
  const map = {};

  if (schemaObject && typeof schemaObject === 'object' && !Array.isArray(schemaObject)) {
    Object.entries(schemaObject).forEach(([rawKey, req]) => {
      const key = toCanonicalAssetFieldKey(rawKey);
      if (!key) return;
      map[key] = {
        key,
        label: humanizeAssetFieldKey(key),
        requirement: normalizeRequirementLevel(req),
      };
    });
    return map;
  }

  [...inherited, ...specific].forEach((item) => {
    const rawName = item?.field_name || item?.field || item?.asset_field || '';
    const key = toCanonicalAssetFieldKey(rawName);
    if (!key) return;
    map[key] = {
      key,
      label: String(item?.field_name || humanizeAssetFieldKey(key)),
      requirement: normalizeRequirementLevel(item?.requirement),
    };
  });

  return map;
};

const ALL_DYNAMIC_KEYS = [
  'brand',
  'model',
  'serial_no',
  'year_of_manufacture',
  'chassis_no',
  'engine_no',
  'registration_no',
  'registration_expiry',
  'address',
  'land_area',
  'land_area_unit',
  'gps_coordinates',
  'ip_address',
  'mac_address',
  'hostname',
  'os_version',
  'capacity',
  'capacity_unit',
  'requires_fuel_log',
  'requires_meter_log',
  'requires_work_log',
];

const commonAssetShape = {
  company: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v === null || v === undefined ? '' : String(v).trim())),
  name: z.string().trim().min(1, 'Asset Name is required.'),
  current_location: z.string().trim().min(1, 'Current Location is required.'),
  project: z.string().optional().default(''),
  custodian: z.string().trim().min(1, 'Custodian is required.'),
  purchase_date: z.string().optional().default(''),
  purchase_cost: z.union([z.string(), z.number()]).optional().default(''),
  warranty_end_date: z.string().optional().default(''),
  insurance_policy_no: z.string().optional().default(''),
  insurance_expiry: z.string().optional().default(''),
  insured_value: z.union([z.string(), z.number()]).optional().default(''),
  brand: z.string().optional().default(''),
  model: z.string().optional().default(''),
  serial_no: z.string().optional().default(''),
  year_of_manufacture: z.union([z.string(), z.number()]).optional().default(''),
  chassis_no: z.string().optional().default(''),
  engine_no: z.string().optional().default(''),
  registration_no: z.string().optional().default(''),
  registration_expiry: z.string().optional().default(''),
  address: z.string().optional().default(''),
  land_area: z.union([z.string(), z.number()]).optional().default(''),
  land_area_unit: z.string().optional().default(''),
  gps_coordinates: z.string().optional().default(''),
  ip_address: z.string().optional().default(''),
  mac_address: z.string().optional().default(''),
  hostname: z.string().optional().default(''),
  os_version: z.string().optional().default(''),
  capacity: z.string().optional().default(''),
  capacity_unit: z.string().optional().default(''),
  requires_fuel_log: z.boolean().optional().default(false),
  requires_meter_log: z.boolean().optional().default(false),
  requires_work_log: z.boolean().optional().default(false),
};

const applyAssetBusinessRules = (schema, requirementMap = {}) =>
  schema.superRefine((data, ctx) => {
    const ip = String(data.ip_address ?? '').trim();
    if (ip && !isValidIpAddress(ip)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'IP Address must be a valid IPv4 or IPv6 address.',
        path: ['ip_address'],
      });
    }

    if (data.requires_work_log && (!data.requires_fuel_log || !data.requires_meter_log)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Work log requires both Fuel Log and Meter Log to be enabled.',
        path: ['requires_work_log'],
      });
    }

    Object.values(requirementMap || {}).forEach((req) => {
      if (req.requirement !== 'REQUIRED') return;
      if (BOOLEAN_FIELD_KEYS.has(req.key)) return;
      const val = data[req.key];
      if (val === undefined || val === null || String(val).trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${req.label || humanizeAssetFieldKey(req.key)} is required.`,
          path: [req.key],
        });
      }
    });
  });

export const buildAssetCreateSchema = (requirementMap = {}) =>
  applyAssetBusinessRules(
    z.object({
      category: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim().length > 0, {
        message: 'Category is required.',
      }),
      sub_category: z
        .union([z.string(), z.number()])
        .refine((v) => String(v ?? '').trim().length > 0, {
          message: 'Sub Category is required.',
        }),
      ...commonAssetShape,
    }),
    requirementMap
  );

export const buildAssetEditSchema = (requirementMap = {}) =>
  applyAssetBusinessRules(
    z.object({
      category: z.union([z.string(), z.number()]).optional().default(''),
      sub_category: z.union([z.string(), z.number()]).optional().default(''),
      ...commonAssetShape,
    }),
    requirementMap
  );

export const assetSchema = buildAssetCreateSchema();

export const getDefaultAssetValues = (
  record = null,
  { initialCategoryId = '', initialSubCategoryId = '', defaultCompanyId = '' } = {}
) => {
  const base = {
    company: String(record?.company ?? defaultCompanyId ?? ''),
    name: record?.name ?? '',
    category: String(record?.category ?? initialCategoryId ?? ''),
    sub_category: String(record?.sub_category ?? initialSubCategoryId ?? ''),
    current_location: String(record?.current_location ?? ''),
    project: String(record?.project ?? ''),
    custodian: String(record?.custodian ?? ''),
    purchase_date: toDateInput(record?.purchase_date),
    purchase_cost:
      record?.purchase_cost !== null && record?.purchase_cost !== undefined
        ? String(record.purchase_cost)
        : '',
    warranty_end_date: toDateInput(record?.warranty_end_date),
    insurance_policy_no: record?.insurance_policy_no ?? '',
    insurance_expiry: toDateInput(record?.insurance_expiry),
    insured_value:
      record?.insured_value !== null && record?.insured_value !== undefined
        ? String(record.insured_value)
        : '',
  };

  ALL_DYNAMIC_KEYS.forEach((key) => {
    if (BOOLEAN_FIELD_KEYS.has(key)) {
      base[key] = Boolean(record?.[key]);
    } else if (isDateLikeAssetField(key)) {
      base[key] = toDateInput(record?.[key]);
    } else {
      base[key] =
        record?.[key] !== null && record?.[key] !== undefined ? String(record[key]) : '';
    }
  });

  return base;
};

export const normalizeAssetPayload = (
  values,
  { isEdit = false, companyId = '', requirementMap = {} } = {}
) => {
  const payload = {
    name: String(values.name ?? '').trim(),
    current_location: String(values.current_location ?? '').trim(),
    custodian: String(values.custodian ?? '').trim(),
  };

  const resolvedCompany = values.company || companyId || '';

  if (!isEdit) {
    if (resolvedCompany) payload.company = resolvedCompany;
    payload.category = Number(values.category);
    payload.sub_category = Number(values.sub_category);
  }

  if (values.project && String(values.project).trim() !== '') {
    payload.project = String(values.project).trim();
  } else if (isEdit) {
    payload.project = null;
  }

  const optionalKeys = [
    'purchase_date',
    'purchase_cost',
    'warranty_end_date',
    'insurance_policy_no',
    'insurance_expiry',
    'insured_value',
    ...ALL_DYNAMIC_KEYS,
  ];

  optionalKeys.forEach((key) => {
    const req = requirementMap?.[key]?.requirement;
    if (req === 'HIDDEN') return;

    const raw = values[key];
    if (BOOLEAN_FIELD_KEYS.has(key)) {
      if (req || raw === true || isEdit) {
        payload[key] = Boolean(raw);
      }
      return;
    }

    const trimmed = String(raw ?? '').trim();
    if (trimmed === '') {
      if (isEdit) payload[key] = null;
      return;
    }

    if (NUMBER_FIELD_KEYS.has(key)) {
      const parsed = Number(trimmed);
      payload[key] = Number.isNaN(parsed) ? trimmed : parsed;
      return;
    }

    payload[key] = trimmed;
  });

  return payload;
};
