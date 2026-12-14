import { z } from 'zod';
import { ceilTo3Decimals } from '@/core';
import { ACCOUNTING_CONFIG_SENTINEL_ID } from '../utils/procurementAccountingConfigApi';

const requiredAccountSchema = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, `${label} is required.`)
    .refine(
      (v) => v !== ACCOUNTING_CONFIG_SENTINEL_ID,
      `${label} cannot be configured until Company Accounting Config is created.`
    );

const optionalAccountSchema = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v == null ? '' : String(v).trim()))
  .refine(
    (v) => v !== ACCOUNTING_CONFIG_SENTINEL_ID,
    'Company Accounting Config is required before selecting an account.'
  );

export const PROCUREMENT_ACCOUNTING_CONFIG_SCHEMA = z.object({
  default_ap_account: requiredAccountSchema('GR-IR Clearing Account'),
  purchase_returns_account: optionalAccountSchema.optional().default(''),
  rejected_goods_loss_account: requiredAccountSchema('Rejected Goods Loss Account'),
  grni_ap_account: requiredAccountSchema('Accounts Payable Account'),
  input_vat_account: requiredAccountSchema('Input VAT Account'),
  ait_payable_account: requiredAccountSchema('AIT Payable Account'),
  purchase_price_variance_account: requiredAccountSchema(
    'Purchase Price Variance Account'
  ),
  other_po_charges_account: optionalAccountSchema.optional().default(''),
  employee_purchase_account: optionalAccountSchema.optional().default(''),
  landed_cost_clearing_account: requiredAccountSchema(
    'Landed Cost Clearing Account'
  ),
  default_grn_journal: requiredAccountSchema('Default GRN Journal'),
  debit_note_journal: requiredAccountSchema('Debit Note Journal'),
  vendor_bill_journal: requiredAccountSchema('Vendor Bill Journal'),
  price_tolerance_percentage: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v !== '', 'Price Tolerance Percentage is required.')
    .refine((v) => {
      const n = Number(v);
      return !Number.isNaN(n) && n >= 0 && n <= 100;
    }, 'Price Tolerance Percentage must be between 0 and 100.'),
});

export const EMPTY_PROCUREMENT_CONFIG = {
  default_ap_account: '',
  purchase_returns_account: '',
  rejected_goods_loss_account: '',
  grni_ap_account: '',
  input_vat_account: '',
  ait_payable_account: '',
  purchase_price_variance_account: '',
  other_po_charges_account: '',
  employee_purchase_account: '',
  landed_cost_clearing_account: '',
  default_grn_journal: '',
  debit_note_journal: '',
  vendor_bill_journal: '',
  price_tolerance_percentage: '0.000',
};

export function toProcurementConfigForm(data) {
  if (!data) return { ...EMPTY_PROCUREMENT_CONFIG };
  return {
    default_ap_account: data.default_ap_account ? String(data.default_ap_account) : '',
    purchase_returns_account: data.purchase_returns_account
      ? String(data.purchase_returns_account)
      : '',
    rejected_goods_loss_account: data.rejected_goods_loss_account
      ? String(data.rejected_goods_loss_account)
      : '',
    grni_ap_account: data.grni_ap_account ? String(data.grni_ap_account) : '',
    input_vat_account: data.input_vat_account ? String(data.input_vat_account) : '',
    ait_payable_account: data.ait_payable_account ? String(data.ait_payable_account) : '',
    purchase_price_variance_account: data.purchase_price_variance_account
      ? String(data.purchase_price_variance_account)
      : '',
    other_po_charges_account: data.other_po_charges_account
      ? String(data.other_po_charges_account)
      : '',
    employee_purchase_account: data.employee_purchase_account
      ? String(data.employee_purchase_account)
      : '',
    landed_cost_clearing_account: data.landed_cost_clearing_account
      ? String(data.landed_cost_clearing_account)
      : '',
    default_grn_journal: data.default_grn_journal ? String(data.default_grn_journal) : '',
    debit_note_journal: data.debit_note_journal ? String(data.debit_note_journal) : '',
    vendor_bill_journal: data.vendor_bill_journal ? String(data.vendor_bill_journal) : '',
    price_tolerance_percentage:
      data.price_tolerance_percentage != null
        ? Number(data.price_tolerance_percentage).toFixed(3)
        : '0.000',
  };
}

export function toProcurementConfigPayload(values, companyId) {
  const tolerance = ceilTo3Decimals(Number(values.price_tolerance_percentage));
  return {
    ...(companyId !== undefined ? { company: companyId } : {}),
    default_ap_account: values.default_ap_account,
    purchase_returns_account: values.purchase_returns_account || null,
    rejected_goods_loss_account: values.rejected_goods_loss_account,
    grni_ap_account: values.grni_ap_account,
    input_vat_account: values.input_vat_account,
    ait_payable_account: values.ait_payable_account,
    purchase_price_variance_account: values.purchase_price_variance_account,
    other_po_charges_account: values.other_po_charges_account || null,
    employee_purchase_account: values.employee_purchase_account || null,
    landed_cost_clearing_account: values.landed_cost_clearing_account,
    default_grn_journal: values.default_grn_journal,
    debit_note_journal: values.debit_note_journal,
    vendor_bill_journal: values.vendor_bill_journal,
    price_tolerance_percentage: tolerance.toFixed(3),
  };
}

const makeAccountReadRender = (key) => (rec) =>
  rec?.[`${key}_code`]
    ? `${rec[`${key}_code`]} - ${rec[`${key}_name`] || ''}`.trim()
    : rec?.[`${key}_name`] || '—';

const makeJournalReadRender = (key) => (rec) =>
  rec?.[`${key}_name`]
    ? `${rec[`${key}_name`]}${rec[`${key}_category`] ? ` (${rec[`${key}_category`]})` : ''}`
    : '—';

export const PROCUREMENT_ACCOUNTING_FORM_CONFIG = {
  modelName: 'Procurement Accounting Config',
  schema: PROCUREMENT_ACCOUNTING_CONFIG_SCHEMA,
  defaultValues: EMPTY_PROCUREMENT_CONFIG,
  initialValues: toProcurementConfigForm,
  transformSubmit: (values) => toProcurementConfigPayload(values),
  sections: [
    {
      key: 'ap-purchase',
      title: 'AP & Purchase Accounts',
      icon: 'solar:bill-list-broken',
      subtitle:
        'Two-account GR/IR flow: GRN credits GR-IR Clearing -> Vendor Bill moves it to Accounts Payable -> Payment debits Accounts Payable.',
      fields: [
        {
          name: 'default_ap_account',
          label: 'GR-IR Clearing (Goods Received, Not Invoiced)',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select GR-IR Clearing Account',
          helperText:
            'Credited when a GRN is approved and cleared when the Vendor Bill is posted — NOT your real Accounts Payable.',
          readRender: makeAccountReadRender('default_ap_account'),
          col: 6,
        },
        {
          name: 'purchase_returns_account',
          label: 'Purchase Returns Account (not used)',
          type: 'dropdown',
          lookupKind: 'account',
          placeholder: 'Not needed',
          helperText:
            "Supplier returns credit each item category's inventory account, so the ledger always matches the stock that left. This account is ignored and can be cleared.",
          readRender: makeAccountReadRender('purchase_returns_account'),
          col: 6,
        },
        {
          name: 'rejected_goods_loss_account',
          label: 'Rejected Goods Loss Account',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select Rejected Goods Loss Account',
          readRender: makeAccountReadRender('rejected_goods_loss_account'),
          col: 6,
        },
        {
          name: 'grni_ap_account',
          label: 'Accounts Payable (real AP)',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select Accounts Payable Account',
          helperText:
            'Credited when a Vendor Bill is posted and debited when you pay the supplier — the true supplier payable.',
          readRender: makeAccountReadRender('grni_ap_account'),
          col: 6,
        },
        {
          name: 'purchase_price_variance_account',
          label: 'Purchase Price Variance Account',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select Purchase Price Variance Account',
          readRender: makeAccountReadRender('purchase_price_variance_account'),
          col: 6,
        },
        {
          name: 'employee_purchase_account',
          label: 'Employee Purchase Account',
          type: 'dropdown',
          lookupKind: 'account',
          placeholder: 'Select an asset account (optional)',
          helperText:
            'The running balance settled with an employee who buys for cash at local shops. Must carry an active EMPLOYEE sub-ledger policy under Accounting Configuration > Sub-ledger Policies.',
          readRender: makeAccountReadRender('employee_purchase_account'),
          col: 6,
        },
        {
          name: 'other_po_charges_account',
          label: 'PO Charges Not in Item Cost Account',
          type: 'dropdown',
          lookupKind: 'account',
          placeholder: 'Select an expense account (optional)',
          helperText:
            'PO adjustments marked "not in item cost" (installation, admin fee) are debited here — or credited for a deduction — when the supplier bill posts.',
          readRender: makeAccountReadRender('other_po_charges_account'),
          col: 6,
        },
        {
          name: 'landed_cost_clearing_account',
          label: 'Landed Cost Clearing Account',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select Landed Cost Clearing Account',
          readRender: makeAccountReadRender('landed_cost_clearing_account'),
          col: 6,
        },
      ],
    },
    {
      key: 'tax-vat',
      title: 'Tax & VAT Accounts',
      icon: 'solar:percent-broken',
      fields: [
        {
          name: 'input_vat_account',
          label: 'Input VAT Account',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select Input VAT Account',
          readRender: makeAccountReadRender('input_vat_account'),
          col: 6,
        },
        {
          name: 'ait_payable_account',
          label: 'AIT Payable Account',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          placeholder: 'Select AIT Payable Account',
          readRender: makeAccountReadRender('ait_payable_account'),
          col: 6,
        },
      ],
    },
    {
      key: 'journals',
      title: 'Journals Configuration',
      icon: 'solar:notebook-broken',
      fields: [
        {
          name: 'default_grn_journal',
          label: 'Default GRN Journal',
          type: 'dropdown',
          lookupKind: 'journal',
          required: true,
          placeholder: 'Select GRN Journal',
          readRender: makeJournalReadRender('default_grn_journal'),
          col: 4,
        },
        {
          name: 'debit_note_journal',
          label: 'Debit Note Journal',
          type: 'dropdown',
          lookupKind: 'journal',
          required: true,
          placeholder: 'Select Debit Note Journal',
          readRender: makeJournalReadRender('debit_note_journal'),
          col: 4,
        },
        {
          name: 'vendor_bill_journal',
          label: 'Vendor Bill Journal',
          type: 'dropdown',
          lookupKind: 'journal',
          required: true,
          placeholder: 'Select Vendor Bill Journal',
          readRender: makeJournalReadRender('vendor_bill_journal'),
          col: 4,
        },
      ],
    },
    {
      key: 'controls',
      title: 'Controls & Tolerances',
      icon: 'solar:shield-warning-broken',
      fields: [
        {
          name: 'price_tolerance_percentage',
          label: 'Price Tolerance Percentage',
          type: 'number',
          required: true,
          min: 0,
          max: 100,
          step: '0.001',
          suffixText: '%',
          readRender: (rec) =>
            rec?.price_tolerance_percentage != null
              ? `${Number(rec.price_tolerance_percentage).toFixed(3)} %`
              : '—',
          col: 4,
        },
      ],
    },
  ],
};

export const PROCUREMENT_CONFIG_FORM_TEST_CASES = {
  validPayload: {
    default_ap_account: 'acc-1',
    purchase_returns_account: '',
    rejected_goods_loss_account: 'acc-2',
    grni_ap_account: 'acc-3',
    input_vat_account: 'acc-4',
    ait_payable_account: 'acc-5',
    purchase_price_variance_account: 'acc-6',
    other_po_charges_account: '',
    employee_purchase_account: '',
    landed_cost_clearing_account: 'acc-7',
    default_grn_journal: 'jnl-1',
    debit_note_journal: 'jnl-2',
    vendor_bill_journal: 'jnl-3',
    price_tolerance_percentage: '5.000',
  },
  invalidCases: [
    {
      name: 'sentinel -1 account id',
      data: {
        default_ap_account: '-1',
        rejected_goods_loss_account: 'acc-2',
        grni_ap_account: 'acc-3',
        input_vat_account: 'acc-4',
        ait_payable_account: 'acc-5',
        purchase_price_variance_account: 'acc-6',
        landed_cost_clearing_account: 'acc-7',
        default_grn_journal: 'jnl-1',
        debit_note_journal: 'jnl-2',
        vendor_bill_journal: 'jnl-3',
        price_tolerance_percentage: '5.000',
      },
    },
    {
      name: 'price tolerance above 100',
      data: {
        default_ap_account: 'acc-1',
        rejected_goods_loss_account: 'acc-2',
        grni_ap_account: 'acc-3',
        input_vat_account: 'acc-4',
        ait_payable_account: 'acc-5',
        purchase_price_variance_account: 'acc-6',
        landed_cost_clearing_account: 'acc-7',
        default_grn_journal: 'jnl-1',
        debit_note_journal: 'jnl-2',
        vendor_bill_journal: 'jnl-3',
        price_tolerance_percentage: '120',
      },
    },
  ],
};
