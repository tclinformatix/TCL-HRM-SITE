import { z } from 'zod';
import { warehouseApi } from '../utils/warehouseApi';
import { binLocationApi } from '../utils/binLocationApi';

const requiredString = (label, max = 200) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} must be ${max} characters or fewer.`);

const requiredId = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, { message: `${label} is required.` });

const optionalId = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
  .optional()
  .default('');

const toNullableNumOrStr = (val) => {
  const s = String(val ?? '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : s;
};

export const warehouseSchema = z.object({
  company: optionalId,
  name: requiredString('Warehouse name', 150),
  warehouse_type: requiredString('Warehouse type', 50),
  project: requiredId('Project'),
  cost_center: optionalId,
  address: requiredString('Address', 500),
  is_active: z.boolean().default(true),
});

export const binLocationCreateSchema = z.object({
  warehouse: requiredId('Warehouse'),
  name: requiredString('Bin location name', 150),
  is_active: z.boolean().default(true),
});

export const binLocationEditSchema = z.object({
  warehouse: optionalId,
  name: requiredString('Bin location name', 150),
  is_active: z.boolean().default(true),
});

export function getDefaultWarehouseValues(
  record = null,
  initialFilters = {},
  defaultCompanyId = ''
) {
  const resolvedCompany =
    record?.company?.id ??
    record?.company_id ??
    record?.company ??
    initialFilters?.company_id ??
    defaultCompanyId ??
    '';
  const resolvedProject =
    record?.project_code ??
    record?.project?.project_code ??
    record?.project ??
    initialFilters?.project_id ??
    '';
  const resolvedCostCenter =
    record?.cost_center?.id ?? record?.cost_center ?? initialFilters?.cost_center_id ?? '';

  return {
    company: resolvedCompany ? String(resolvedCompany) : '',
    name: record?.name || '',
    warehouse_type: record?.warehouse_type || initialFilters?.warehouse_type || '',
    project: resolvedProject ? String(resolvedProject) : '',
    cost_center: resolvedCostCenter ? String(resolvedCostCenter) : '',
    address: record?.address || '',
    is_active:
      record?.is_active !== undefined
        ? Boolean(record.is_active)
        : initialFilters?.is_active !== 'false',
  };
}

export function normalizeWarehousePayload(values) {
  return {
    name: String(values?.name || '').trim(),
    warehouse_type: String(values?.warehouse_type || '').trim(),
    project: String(values?.project || '').trim(),
    cost_center: toNullableNumOrStr(values?.cost_center),
    address: String(values?.address || '').trim(),
    is_active: Boolean(values?.is_active ?? true),
  };
}

export function getDefaultBinLocationValues(record = null, warehouseId = '') {
  const resolvedWarehouse = record?.warehouse?.id ?? record?.warehouse ?? warehouseId ?? '';
  return {
    warehouse: resolvedWarehouse ? String(resolvedWarehouse) : '',
    name: record?.name || '',
    is_active: record?.is_active !== undefined ? Boolean(record.is_active) : true,
  };
}

export function normalizeBinLocationPayload(values, { isEdit = false } = {}) {
  const base = {
    name: String(values?.name || '').trim(),
    is_active: Boolean(values?.is_active ?? true),
  };
  if (isEdit) {
    return base;
  }
  return {
    warehouse: toNullableNumOrStr(values?.warehouse),
    ...base,
  };
}

export function buildWarehouseFormConfig({
  defaultCompanyId = '',
  lockCompany = false,
  initialFilters = {},
} = {}) {
  return {
    modelName: 'Warehouse',
    icon: 'solar:buildings-2-broken',
    size: 'md',
    fetchDetail: true,
    utilsApi: warehouseApi.getUtils,
    schema: warehouseSchema,
    editSchema: warehouseSchema,
    defaultValues: getDefaultWarehouseValues(null, initialFilters, defaultCompanyId),
    initialValues: (record) => getDefaultWarehouseValues(record, initialFilters, defaultCompanyId),
    transformSubmit: (values) => normalizeWarehousePayload(values),
    fields: [
      {
        name: 'company',
        label: 'Company',
        type: 'company',
        col: 12,
        editDisabled: true,
        disabled: lockCompany,
        companyName: (record) => record?.company_name || record?.company?.company_name,
        resetOnChange: ['project', 'cost_center'],
      },
      {
        name: 'name',
        label: 'Warehouse Name',
        type: 'text',
        col: 12,
        required: true,
        placeholder: 'e.g. Main Warehouse',
      },
      {
        name: 'warehouse_type',
        label: 'Warehouse Type',
        type: 'dropdown',
        registryType: 'erp_inv_warehouse_type',
        col: 12,
        required: true,
      },
      {
        name: 'project',
        label: 'Project',
        type: 'dropdown',
        registryType: 'erp_inv_warehouse_project',
        col: 12,
        required: true,
        initialOption: (record) => {
          const code = record?.project_code ?? record?.project?.project_code ?? record?.project;
          if (!code) return undefined;
          return {
            value: String(code),
            label: record?.project_name ? `${code} — ${record.project_name}` : String(code),
          };
        },
      },
      {
        name: 'cost_center',
        label: 'Cost Center',
        type: 'dropdown',
        registryType: 'erp_inv_warehouse_cost_center',
        placeholder: 'Select Cost Center (optional)…',
        col: 12,
        initialOption: (record) => {
          const cc = record?.cost_center?.id ?? record?.cost_center;
          if (!cc) return undefined;
          return {
            value: String(cc),
            label: record?.cost_center_name || String(cc),
          };
        },
      },
      {
        name: 'address',
        label: 'Address',
        type: 'textarea',
        rows: 3,
        col: 12,
        required: true,
        placeholder: 'Enter warehouse address…',
      },
      {
        name: 'is_active',
        label: 'Is Active',
        type: 'switch',
        col: 12,
      },
    ],
  };
}

export const WAREHOUSE_FORM_CONFIG = buildWarehouseFormConfig();

export function buildBinLocationFormConfig({
  defaultWarehouseId = '',
  warehouseLabel = '',
} = {}) {
  return {
    modelName: 'Bin Location',
    icon: 'solar:map-point-broken',
    size: 'md',
    fetchDetail: false,
    utilsApi: binLocationApi.getUtils,
    schema: binLocationCreateSchema,
    editSchema: binLocationEditSchema,
    defaultValues: getDefaultBinLocationValues(null, defaultWarehouseId),
    initialValues: (record) => getDefaultBinLocationValues(record, defaultWarehouseId),
    transformSubmit: (values, { isEdit }) => normalizeBinLocationPayload(values, { isEdit }),
    fields: [
      {
        name: 'warehouse',
        label: 'Warehouse',
        type: 'dropdown',
        registryType: 'erp_inv_warehouse',
        col: 12,
        required: true,
        editDisabled: true,
        disabled: Boolean(defaultWarehouseId),
        initialOption: (record) => {
          const wid = record?.warehouse?.id ?? record?.warehouse ?? defaultWarehouseId;
          if (!wid) return undefined;
          const wName = record?.warehouse_name || '';
          const wCode = record?.warehouse_code || '';
          const resolvedLabel =
            warehouseLabel || (wName ? `${wCode ? `${wCode} — ` : ''}${wName}` : wCode || String(wid));
          return { value: String(wid), label: resolvedLabel };
        },
      },
      {
        name: 'name',
        label: 'Bin Location Name',
        type: 'text',
        col: 12,
        required: true,
        placeholder: 'e.g. Rack A - Shelf 1',
      },
      {
        name: 'is_active',
        label: 'Is Active',
        type: 'switch',
        col: 12,
      },
    ],
  };
}
