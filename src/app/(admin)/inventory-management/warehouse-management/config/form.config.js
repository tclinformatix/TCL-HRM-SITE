import { z } from 'zod';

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

export function getDefaultWarehouseValues(record = null, initialFilters = {}) {
  const resolvedProject =
    record?.project_code ??
    record?.project?.project_code ??
    record?.project ??
    initialFilters?.project_id ??
    '';
  const resolvedCostCenter =
    record?.cost_center?.id ?? record?.cost_center ?? initialFilters?.cost_center_id ?? '';

  return {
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
