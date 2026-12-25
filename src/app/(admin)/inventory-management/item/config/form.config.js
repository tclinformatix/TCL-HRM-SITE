import { z } from 'zod';
import { itemApi } from '../utils/itemApi';

const requiredId = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, { message: `${label} is required.` });

const optionalString = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
  .optional()
  .default('');

const toNullableId = (val) => {
  const s = String(val ?? '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : s;
};

const toNullableDecimal = (val) => {
  const s = String(val ?? '').trim();
  return s ? s : null;
};

const typeFlagsRefinement = (data, ctx) => {
  const hasAny =
    Boolean(data.is_stock_item) ||
    Boolean(data.is_service) ||
    Boolean(data.is_producible) ||
    Boolean(data.is_tool) ||
    Boolean(data.is_consumable);
  if (!hasAny) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['is_stock_item'],
      message: 'Select at least one item type flag.',
    });
  }
};

const sharedItemFields = {
  category: optionalString,
  sub_category: requiredId('Sub-Category'),
  name: z
    .string()
    .trim()
    .min(1, 'Item name is required.')
    .max(200, 'Item name must be 200 characters or fewer.'),
  base_uom: requiredId('Base UOM'),
  purchase_uom: requiredId('Purchase UOM'),
  sale_uom: requiredId('Sale UOM'),
  is_stock_item: z.boolean().default(false),
  is_consumable: z.boolean().default(false),
  is_service: z.boolean().default(false),
  is_producible: z.boolean().default(false),
  is_tool: z.boolean().default(false),
  is_batch_tracked: z.boolean().default(false),
  is_serial_tracked: z.boolean().default(false),
  is_active: z.boolean().default(true),
  min_stock_level: optionalString,
  reorder_qty: optionalString,
  barcode: optionalString,
  description: optionalString,
  specification: optionalString,
  brand: optionalString,
  manufacturer: optionalString,
  weight: optionalString,
  weight_uom: optionalString,
  length: optionalString,
  width: optionalString,
  height: optionalString,
  hs_code: optionalString,
  default_tax_code: optionalString,
  image_url: optionalString,
  default_warehouse: optionalString,
  valuation_method_override: optionalString,
};

export const itemCreateSchema = z
  .object({
    company: requiredId('Company'),
    ...sharedItemFields,
  })
  .superRefine(typeFlagsRefinement);

export const itemEditSchema = z
  .object({
    company: optionalString,
    ...sharedItemFields,
  })
  .superRefine(typeFlagsRefinement);

export const cloneItemSchema = z.object({
  new_name: z.string().trim().max(200, 'Name must be 200 characters or fewer.').optional().default(''),
});

export const supplierLinkCreateSchema = z.object({
  company: optionalString,
  supplier: requiredId('Supplier'),
  supplier_sku: optionalString,
  last_purchase_price: optionalString,
  lead_time_days: optionalString,
  is_preferred: z.boolean().default(false),
});

export const supplierLinkEditSchema = z.object({
  company: optionalString,
  supplier: optionalString,
  supplier_sku: optionalString,
  last_purchase_price: optionalString,
  lead_time_days: optionalString,
  is_preferred: z.boolean().default(false),
});

export function getDefaultItemValues(record = null, companyId = '', initialFilters = {}) {
  const extractId = (val) => {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'object') return val.id !== undefined ? String(val.id) : '';
    return String(val);
  };

  const resolvedCompany =
    record?.company?.id ?? record?.company_id ?? record?.company ?? companyId ?? '';
  const resolvedCategory =
    record?.category?.id ??
    record?.sub_category_detail?.category ??
    record?.category ??
    initialFilters?.category_id ??
    '';
  const resolvedSubCategory =
    record?.sub_category?.id ??
    record?.sub_category_detail?.id ??
    record?.sub_category ??
    initialFilters?.sub_category_id ??
    '';

  const isStock = record
    ? Boolean(record.is_stock_item)
    : initialFilters?.is_stock_item === 'true';
  const isService = record
    ? Boolean(record.is_service)
    : initialFilters?.is_stock_item !== 'true' && initialFilters?.is_service === 'true';

  return {
    company: resolvedCompany ? String(resolvedCompany) : '',
    category: resolvedCategory ? String(resolvedCategory) : '',
    sub_category: resolvedSubCategory ? String(resolvedSubCategory) : '',
    name: record?.name || '',
    base_uom: extractId(record?.base_uom ?? record?.base_uom_detail),
    purchase_uom: extractId(record?.purchase_uom ?? record?.purchase_uom_detail),
    sale_uom: extractId(record?.sale_uom ?? record?.sale_uom_detail),
    is_stock_item: isStock,
    is_consumable: Boolean(record?.is_consumable),
    is_service: isService,
    is_producible: record
      ? Boolean(record.is_producible)
      : initialFilters?.is_producible === 'true',
    is_tool: record ? Boolean(record.is_tool) : initialFilters?.is_tool === 'true',
    is_batch_tracked: Boolean(record?.is_batch_tracked),
    is_serial_tracked: Boolean(record?.is_serial_tracked),
    is_active: record?.is_active !== undefined ? Boolean(record.is_active) : true,
    min_stock_level:
      record?.min_stock_level !== null && record?.min_stock_level !== undefined
        ? String(record.min_stock_level)
        : '0.000',
    reorder_qty:
      record?.reorder_qty !== null && record?.reorder_qty !== undefined
        ? String(record.reorder_qty)
        : '0.000',
    barcode: record?.barcode || '',
    description: record?.description || '',
    specification: record?.specification || '',
    brand: record?.brand || '',
    manufacturer: record?.manufacturer || '',
    weight: record?.weight !== null && record?.weight !== undefined ? String(record.weight) : '',
    weight_uom: extractId(record?.weight_uom ?? record?.weight_uom_detail),
    length: record?.length !== null && record?.length !== undefined ? String(record.length) : '',
    width: record?.width !== null && record?.width !== undefined ? String(record.width) : '',
    height: record?.height !== null && record?.height !== undefined ? String(record.height) : '',
    hs_code: record?.hs_code || '',
    default_tax_code: extractId(record?.default_tax_code),
    image_url: record?.image_url || '',
    default_warehouse: extractId(record?.default_warehouse),
    valuation_method_override: record?.valuation_method_override || '',
  };
}

export function normalizeItemPayload(values, { isEdit = false } = {}) {
  const base = {
    name: String(values?.name || '').trim(),
    sub_category: toNullableId(values?.sub_category),
    base_uom: toNullableId(values?.base_uom),
    purchase_uom: toNullableId(values?.purchase_uom),
    sale_uom: toNullableId(values?.sale_uom),
    is_stock_item: Boolean(values?.is_stock_item),
    is_consumable: Boolean(values?.is_consumable),
    is_service: Boolean(values?.is_service),
    is_producible: Boolean(values?.is_producible),
    is_tool: Boolean(values?.is_tool),
    min_stock_level: String(values?.min_stock_level || '0.000'),
    reorder_qty: String(values?.reorder_qty || '0.000'),
    is_batch_tracked: Boolean(values?.is_batch_tracked),
    is_serial_tracked: Boolean(values?.is_serial_tracked),
    barcode: String(values?.barcode || '').trim() || null,
    description: String(values?.description || '').trim() || null,
    specification: String(values?.specification || '').trim() || null,
    brand: String(values?.brand || '').trim() || null,
    manufacturer: String(values?.manufacturer || '').trim() || null,
    weight: toNullableDecimal(values?.weight),
    weight_uom: toNullableId(values?.weight_uom),
    length: toNullableDecimal(values?.length),
    width: toNullableDecimal(values?.width),
    height: toNullableDecimal(values?.height),
    hs_code: String(values?.hs_code || '').trim() || null,
    default_tax_code: toNullableId(values?.default_tax_code),
    image_url: String(values?.image_url || '').trim() || null,
    default_warehouse: toNullableId(values?.default_warehouse),
    valuation_method_override: String(values?.valuation_method_override || '').trim() || null,
  };

  if (isEdit) {
    return {
      ...base,
      is_active: Boolean(values?.is_active ?? true),
    };
  }

  return {
    company: toNullableId(values?.company),
    ...base,
  };
}

export function getDefaultSupplierLinkValues(record = null, defaultCompanyId = '') {
  return {
    company: String(defaultCompanyId || ''),
    supplier: record?.supplier ? String(record.supplier) : '',
    supplier_sku: record?.supplier_sku || '',
    last_purchase_price:
      record?.last_purchase_price !== null && record?.last_purchase_price !== undefined
        ? String(record.last_purchase_price)
        : '',
    lead_time_days:
      record?.lead_time_days !== null && record?.lead_time_days !== undefined
        ? String(record.lead_time_days)
        : '',
    is_preferred: Boolean(record?.is_preferred),
  };
}

export function normalizeSupplierLinkPayload(values, { editingRecord = null } = {}) {
  const leadTimeRaw = String(values?.lead_time_days ?? '').trim();
  const payload = {
    supplier_sku: String(values?.supplier_sku || '').trim() || null,
    last_purchase_price: toNullableDecimal(values?.last_purchase_price),
    lead_time_days: leadTimeRaw ? Number(leadTimeRaw) : null,
    is_preferred: Boolean(values?.is_preferred),
  };

  if (editingRecord?.id) {
    return { ...payload, link_id: editingRecord.id };
  }

  return { ...payload, supplier: toNullableId(values?.supplier) };
}

export function buildSupplierLinkFormConfig({ defaultCompanyId = '' } = {}) {
  return {
    modelName: 'Supplier Link',
    icon: 'solar:shop-broken',
    size: 'md',
    fetchDetail: false,
    utilsApi: itemApi.getUtils,
    schema: supplierLinkCreateSchema,
    editSchema: supplierLinkEditSchema,
    defaultValues: getDefaultSupplierLinkValues(null, defaultCompanyId),
    initialValues: (record) => getDefaultSupplierLinkValues(record, defaultCompanyId),
    transformSubmit: (values, { record }) =>
      normalizeSupplierLinkPayload(values, { editingRecord: record }),
    fields: [
      {
        name: 'company',
        label: 'Company',
        type: 'company',
        col: 12,
        editDisabled: true,
        disabled: true,
      },
      {
        name: 'supplier',
        label: 'Supplier',
        type: 'dropdown',
        registryType: 'erp_inv_supplier',
        col: 12,
        required: true,
        editDisabled: true,
        initialOption: (record) =>
          record?.supplier
            ? {
                value: String(record.supplier),
                label: record.supplier_name || String(record.supplier),
              }
            : undefined,
      },
      {
        name: 'supplier_sku',
        label: 'Supplier SKU',
        type: 'text',
        col: 12,
        placeholder: 'e.g. SUP-SKU-001',
      },
      {
        name: 'last_purchase_price',
        label: 'Last Purchase Price',
        type: 'number',
        col: 6,
        min: 0,
        step: '0.0001',
        placeholder: 'e.g. 150.00',
      },
      {
        name: 'lead_time_days',
        label: 'Lead Time (Days)',
        type: 'number',
        col: 6,
        min: 0,
        step: 1,
        placeholder: 'e.g. 7',
      },
      {
        name: 'is_preferred',
        label: 'Is Preferred Supplier',
        type: 'switch',
        col: 12,
      },
    ],
  };
}
