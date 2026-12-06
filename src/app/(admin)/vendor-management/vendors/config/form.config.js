import { z } from 'zod';

export const VENDOR_FORM_DEFAULTS = {
  vendor_name: '',
  contact_no: '',
  email: '',
  representative: '',
  country: '',
  office_address: '',
  is_a_foreign_supplier: false,
  is_active: true,
  is_local_shop: false,
  bank_name: '',
  branch_name: '',
  account_name: '',
  account_no: '',
  bank_routing_no: '',
  tin_no: '',
  bin_no: '',
};

export const CAPABILITY_META_DEFAULTS = {
  lead_time_days: '',
  price: '',
  is_preferred: false,
  notes: '',
  sync_to_item_supplier: false,
};

const FULL_SUPPLIER_REQUIRED = [
  ['office_address', 'Office address'],
  ['bank_name', 'Bank name'],
  ['branch_name', 'Branch'],
  ['account_name', 'Account name'],
  ['account_no', 'Account number'],
  ['bank_routing_no', 'Routing number'],
];

const optionalText = () =>
  z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v == null ? '' : v));

/**
 * Matches backend `VendorCreateSerializer` / `_LocalShopRulesMixin`:
 * - `vendor_name` is always required (max 200).
 * - When `is_local_shop` is false, `office_address` and all 5 bank fields are required.
 * - Optional `email`, if supplied, must be a valid email address.
 */
export const vendorSchema = z
  .object({
    vendor_name: z
      .string({ required_error: 'Vendor name is required' })
      .trim()
      .min(1, 'Vendor name is required')
      .max(200, 'Vendor name must be at most 200 characters'),
    contact_no: optionalText(),
    email: optionalText().refine(
      (val) => !val.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()),
      'Enter a valid email address'
    ),
    representative: optionalText(),
    country: optionalText(),
    office_address: optionalText(),
    is_a_foreign_supplier: z.boolean().default(false),
    is_active: z.boolean().default(true),
    is_local_shop: z.boolean().default(false),
    bank_name: optionalText(),
    branch_name: optionalText(),
    account_name: optionalText(),
    account_no: optionalText(),
    bank_routing_no: optionalText(),
    tin_no: optionalText(),
    bin_no: optionalText(),
  })
  .superRefine((data, ctx) => {
    if (data.is_local_shop) return;
    FULL_SUPPLIER_REQUIRED.forEach(([field, label]) => {
      if (!String(data[field] || '').trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [field],
          message: `${label} is required for a full supplier. Keep "Local shop" ticked to leave it blank.`,
        });
      }
    });
  });

export const assignTypeSchema = z.object({
  vendor_type: z
    .string({ required_error: 'Vendor type is required' })
    .min(1, 'Select a vendor type'),
});

export const capabilityMetaSchema = z.object({
  lead_time_days: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v === '' || v === null || v === undefined ? '' : String(v)))
    .refine((v) => v === '' || (/^\d+$/.test(v) && Number(v) >= 0), 'Lead time must be a whole number (0 or greater)'),
  price: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v === '' || v === null || v === undefined ? '' : String(v)))
    .refine(
      (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0),
      'Price must be a valid non-negative number'
    ),
  notes: optionalText(),
  is_preferred: z.boolean().default(false),
  sync_to_item_supplier: z.boolean().default(false),
});

export const normalizeVendorPayload = (values, { typeAssignments = [], capabilities = [] } = {}) => ({
  vendor_name: String(values.vendor_name || '').trim(),
  contact_no: String(values.contact_no || '').trim(),
  email: String(values.email || '').trim(),
  representative: String(values.representative || '').trim(),
  country: String(values.country || '').trim(),
  office_address: String(values.office_address || '').trim(),
  is_a_foreign_supplier: Boolean(values.is_a_foreign_supplier),
  is_active: Boolean(values.is_active),
  is_local_shop: Boolean(values.is_local_shop),
  bank_name: String(values.bank_name || '').trim(),
  branch_name: String(values.branch_name || '').trim(),
  account_name: String(values.account_name || '').trim(),
  account_no: String(values.account_no || '').trim(),
  bank_routing_no: String(values.bank_routing_no || '').trim(),
  tin_no: String(values.tin_no || '').trim(),
  bin_no: String(values.bin_no || '').trim(),
  type_assignments: typeAssignments,
  capabilities,
});

export const normalizeCapabilityMetaPayload = (capability, values) => ({
  capability_id: capability.id,
  capability_type: capability.capability_type,
  lead_time_days: values.lead_time_days === '' ? null : Number(values.lead_time_days),
  price: values.price === '' ? null : values.price,
  is_preferred: Boolean(values.is_preferred),
  notes: String(values.notes || '').trim(),
  sync_to_item_supplier: Boolean(values.sync_to_item_supplier),
});
