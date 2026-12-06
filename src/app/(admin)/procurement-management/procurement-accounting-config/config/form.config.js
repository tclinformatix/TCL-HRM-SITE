import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';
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
    default_ap_account: data.default_ap_account || '',
    purchase_returns_account: data.purchase_returns_account || '',
    rejected_goods_loss_account: data.rejected_goods_loss_account || '',
    grni_ap_account: data.grni_ap_account || '',
    input_vat_account: data.input_vat_account || '',
    ait_payable_account: data.ait_payable_account || '',
    purchase_price_variance_account: data.purchase_price_variance_account || '',
    other_po_charges_account: data.other_po_charges_account || '',
    employee_purchase_account: data.employee_purchase_account || '',
    landed_cost_clearing_account: data.landed_cost_clearing_account || '',
    default_grn_journal: data.default_grn_journal || '',
    debit_note_journal: data.debit_note_journal || '',
    vendor_bill_journal: data.vendor_bill_journal || '',
    price_tolerance_percentage:
      data.price_tolerance_percentage != null
        ? Number(data.price_tolerance_percentage).toFixed(3)
        : '0.000',
  };
}

export function toProcurementConfigPayload(values, companyId) {
  const tolerance = ceilTo3Decimals(Number(values.price_tolerance_percentage));
  return {
    company: companyId,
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
