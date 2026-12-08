import { z } from 'zod';
import { zOptionalId, zRequiredId } from '@/core';

const nonNegativeNumericString = (label, { max } = {}) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0), {
      message: `${label} must be 0 or greater.`,
    })
    .refine(
      (v) => max === undefined || v === '' || Number(v) <= max,
      {
        message: `${label} cannot exceed ${max}.`,
      }
    );

export const SALES_CONFIGURATION_SCHEMA = z.object({
  ar_account: zOptionalId(),
  customer_advance_account: zOptionalId(),
  bad_debt_account: zOptionalId(),
  default_revenue_account: zRequiredId('Default Sales Revenue is required.'),
  service_revenue_account: zOptionalId(),
  sales_return_account: zOptionalId(),
  sales_discount_account: zOptionalId(),
  cogs_account: zOptionalId(),
  deferred_revenue_account: zOptionalId(),
  accrued_revenue_account: zOptionalId(),
  output_vat_account: zOptionalId(),
  vds_receivable_account: zOptionalId(),
  ait_receivable_account: zOptionalId(),
  sales_journal: zRequiredId('Sales Journal is required.'),
  delivery_journal: zOptionalId(),
  default_cost_center: zOptionalId(),
  credit_check_mode: z.string().trim().optional().default('BLOCK'),
  invoice_policy: z.string().trim().optional().default('ON_DELIVERY'),
  quotation_validity_days: nonNegativeNumericString('Quotation Validity (days)').optional().default('30'),
  max_discount_percent: nonNegativeNumericString('Max Line Discount %', { max: 100 }).optional().default('100'),
  vat_registration_no: z.string().optional().default(''),
  vat_registered_address: z.string().optional().default(''),
});

const TEXT_FIELDS = new Set(['vat_registration_no', 'vat_registered_address']);

const SCALAR_ID_FIELDS = [
  'ar_account',
  'customer_advance_account',
  'bad_debt_account',
  'default_revenue_account',
  'service_revenue_account',
  'sales_return_account',
  'sales_discount_account',
  'cogs_account',
  'deferred_revenue_account',
  'accrued_revenue_account',
  'output_vat_account',
  'vds_receivable_account',
  'ait_receivable_account',
  'sales_journal',
  'delivery_journal',
  'default_cost_center',
];

export const SALES_CONFIGURATION_DEFAULT_VALUES = {
  ar_account: '',
  customer_advance_account: '',
  bad_debt_account: '',
  default_revenue_account: '',
  service_revenue_account: '',
  sales_return_account: '',
  sales_discount_account: '',
  cogs_account: '',
  deferred_revenue_account: '',
  accrued_revenue_account: '',
  output_vat_account: '',
  vds_receivable_account: '',
  ait_receivable_account: '',
  sales_journal: '',
  delivery_journal: '',
  default_cost_center: '',
  credit_check_mode: 'BLOCK',
  invoice_policy: 'ON_DELIVERY',
  quotation_validity_days: '30',
  max_discount_percent: '100',
  vat_registration_no: '',
  vat_registered_address: '',
};

export function toSalesConfigInitialValues(record) {
  if (!record) return { ...SALES_CONFIGURATION_DEFAULT_VALUES };
  const next = { ...SALES_CONFIGURATION_DEFAULT_VALUES };
  SCALAR_ID_FIELDS.forEach((key) => {
    next[key] = record[key] != null ? String(record[key]) : '';
  });
  next.credit_check_mode = record.credit_check_mode || 'BLOCK';
  next.invoice_policy = record.invoice_policy || 'ON_DELIVERY';
  next.quotation_validity_days =
    record.quotation_validity_days != null ? String(record.quotation_validity_days) : '30';
  next.max_discount_percent =
    record.max_discount_percent != null ? String(record.max_discount_percent) : '100';
  next.vat_registration_no = record.vat_registration_no ?? '';
  next.vat_registered_address = record.vat_registered_address ?? '';
  return next;
}

export function toSalesConfigPayload(values) {
  const payload = {};
  Object.entries(values || {}).forEach(([key, val]) => {
    payload[key] = val === '' && !TEXT_FIELDS.has(key) ? null : val;
  });
  return payload;
}

export const SALES_CONFIGURATION_FORM_CONFIG = {
  modelName: 'Sales Configuration',
  schema: SALES_CONFIGURATION_SCHEMA,
  defaultValues: SALES_CONFIGURATION_DEFAULT_VALUES,
  initialValues: toSalesConfigInitialValues,
  transformSubmit: toSalesConfigPayload,
  sections: [
    {
      key: 'receivables',
      title: 'Receivables & Advances',
      icon: 'solar:hand-money-broken',
      subtitle:
        'Blank receivable / advance accounts fall back to the treasury configuration used by receipts.',
      fields: [
        { name: 'ar_account', label: 'Accounts Receivable', type: 'dropdown', lookupKind: 'account', col: 4 },
        { name: 'customer_advance_account', label: 'Customer Advances', type: 'dropdown', lookupKind: 'account', col: 4 },
        { name: 'bad_debt_account', label: 'Bad Debt / Write-off', type: 'dropdown', lookupKind: 'account', col: 4 },
      ],
    },
    {
      key: 'revenue',
      title: 'Revenue & Cost of Sales',
      icon: 'solar:graph-up-broken',
      subtitle:
        "An item category's own revenue / return / COGS account wins over these defaults.",
      fields: [
        {
          name: 'default_revenue_account',
          label: 'Default Sales Revenue',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          col: 4,
        },
        { name: 'service_revenue_account', label: 'Service Revenue', type: 'dropdown', lookupKind: 'account', col: 4 },
        { name: 'sales_return_account', label: 'Sales Returns', type: 'dropdown', lookupKind: 'account', col: 4 },
        {
          name: 'sales_discount_account',
          label: 'Discount Allowed',
          type: 'dropdown',
          lookupKind: 'account',
          helperText: 'Blank nets discounts into revenue.',
          col: 4,
        },
        { name: 'cogs_account', label: 'Default Cost of Sales', type: 'dropdown', lookupKind: 'account', col: 4 },
        { name: 'deferred_revenue_account', label: 'Deferred Revenue', type: 'dropdown', lookupKind: 'account', col: 4 },
        {
          name: 'accrued_revenue_account',
          label: 'Accrued (Unbilled) Revenue',
          type: 'dropdown',
          lookupKind: 'account',
          col: 4,
        },
      ],
    },
    {
      key: 'taxes',
      title: 'Sales Taxes',
      icon: 'solar:bill-check-broken',
      subtitle: 'Used when a sales tax code has no GL account of its own.',
      fields: [
        { name: 'output_vat_account', label: 'Output VAT', type: 'dropdown', lookupKind: 'account', col: 4 },
        { name: 'vds_receivable_account', label: 'VDS Receivable', type: 'dropdown', lookupKind: 'account', col: 4 },
        { name: 'ait_receivable_account', label: 'AIT Receivable', type: 'dropdown', lookupKind: 'account', col: 4 },
      ],
    },
    {
      key: 'journals',
      title: 'Journals & Dimensions',
      icon: 'solar:notebook-broken',
      fields: [
        {
          name: 'sales_journal',
          label: 'Sales Journal',
          type: 'dropdown',
          lookupKind: 'journal',
          required: true,
          col: 4,
        },
        {
          name: 'delivery_journal',
          label: 'Delivery (COGS) Journal',
          type: 'dropdown',
          lookupKind: 'journal',
          helperText: 'Blank uses the sales journal.',
          col: 4,
        },
        {
          name: 'default_cost_center',
          label: 'Default Cost Center',
          type: 'dropdown',
          lookupKind: 'costCenter',
          col: 4,
        },
      ],
    },
    {
      key: 'controls',
      title: 'Controls',
      icon: 'solar:shield-check-broken',
      fields: [
        {
          name: 'credit_check_mode',
          label: 'Credit Check',
          type: 'dropdown',
          isClearable: false,
          options: [
            { value: 'BLOCK', label: 'Block until released' },
            { value: 'WARN', label: 'Warn and continue' },
            { value: 'NONE', label: 'No credit check' },
          ],
          col: 4,
        },
        {
          name: 'invoice_policy',
          label: 'Invoice Goods',
          type: 'dropdown',
          isClearable: false,
          options: [
            { value: 'ON_DELIVERY', label: 'Only what has been delivered' },
            { value: 'ON_ORDER', label: 'What has been ordered' },
          ],
          col: 4,
        },
        {
          name: 'quotation_validity_days',
          label: 'Quotation Validity (days)',
          type: 'number',
          min: 0,
          step: '1',
          col: 4,
        },
        {
          name: 'max_discount_percent',
          label: 'Max Line Discount %',
          type: 'number',
          min: 0,
          max: 100,
          step: '0.001',
          col: 4,
        },
        {
          name: 'vat_registration_no',
          label: 'Seller BIN (Mushak-6.3)',
          type: 'text',
          col: 4,
        },
        {
          name: 'vat_registered_address',
          label: 'VAT Registered Address',
          type: 'text',
          col: 4,
        },
      ],
    },
  ],
};

export default SALES_CONFIGURATION_FORM_CONFIG;
