import { z } from 'zod';
import { todayDhaka } from '@/core';

export const blankValue = (v) => v === '' || v === null || v === undefined;

const strValue = (v) => (blankValue(v) ? '' : String(v));

const numValue = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export const sameNumericOrText = (a, b) => {
  if (blankValue(a) && blankValue(b)) return true;
  if (blankValue(a) || blankValue(b)) return false;
  const x = parseFloat(a);
  const y = parseFloat(b);
  if (Number.isFinite(x) && Number.isFinite(y)) return Math.abs(x - y) < 1e-9;
  return String(a) === String(b);
};

export const BILL_EDIT_LINE_FIELDS = [
  'billed_quantity',
  'invoice_unit_price',
  'discount_amount',
  'vat_percentage',
  'ait_percentage',
];

export const CREATE_VENDOR_BILL_SCHEMA = z.object({
  company: z.string().optional().default(''),
  supplier: z.string().trim().min(1, 'Select a supplier.'),
  purchase_order: z.string().trim().min(1, 'Select a purchase order.'),
  bill_type: z.enum(['GOODS', 'FREIGHT']).default('GOODS'),
  supplier_invoice_no: z
    .string()
    .trim()
    .min(1, 'Supplier invoice no is required.'),
  supplier_invoice_date: z
    .string()
    .trim()
    .min(1, 'Supplier invoice date is required.'),
  supplier_invoice_received_date: z.string().optional().default(''),
  exchange_rate: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => !v || (Number.isFinite(Number(v)) && Number(v) > 0),
      'Exchange rate must be greater than 0.'
    ),
  other_charges: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => !v || (Number.isFinite(Number(v)) && Number(v) >= 0),
      'Unplanned charges cannot be negative.'
    ),
  remarks: z.string().optional().default(''),
});

export function getCreateVendorBillDefaults() {
  return {
    company: '',
    supplier: '',
    purchase_order: '',
    bill_type: 'GOODS',
    supplier_invoice_no: '',
    supplier_invoice_date: todayDhaka(),
    supplier_invoice_received_date: '',
    exchange_rate: '',
    other_charges: '',
    remarks: '',
  };
}

export function buildCreateVendorBillPayload(
  headerValues,
  chosenRows,
  selectedLines,
  adjustmentOverrides = {}
) {
  const line_items = (chosenRows || []).map((row) => {
    const line = selectedLines?.[row.grn_line] || {};
    const entry = {
      grn_line: row.grn_line,
      billed_quantity: parseFloat(line.billed_quantity) || 0,
      invoice_unit_price: parseFloat(line.invoice_unit_price) || 0,
    };
    if (!blankValue(line.vat_percentage)) {
      entry.vat_percentage = parseFloat(line.vat_percentage);
    }
    if (!blankValue(line.ait_percentage)) {
      entry.ait_percentage = parseFloat(line.ait_percentage);
    }
    if (!blankValue(line.discount_amount)) {
      entry.discount_amount = parseFloat(line.discount_amount);
    }
    return entry;
  });

  const adjustments = Object.entries(adjustmentOverrides || {})
    .filter(([, amount]) => !blankValue(amount))
    .map(([po_adjustment, amount]) => ({
      po_adjustment,
      amount: parseFloat(amount),
    }));

  return {
    purchase_order: headerValues.purchase_order,
    bill_type: headerValues.bill_type || 'GOODS',
    supplier: headerValues.supplier,
    supplier_invoice_no: String(headerValues.supplier_invoice_no || '').trim(),
    supplier_invoice_date: headerValues.supplier_invoice_date,
    supplier_invoice_received_date:
      headerValues.supplier_invoice_received_date || null,
    exchange_rate: headerValues.exchange_rate || null,
    other_charges: headerValues.other_charges || 0,
    remarks: headerValues.remarks || '',
    line_items,
    adjustments,
  };
}

export const EDIT_VENDOR_BILL_SCHEMA = z.object({
  supplier_invoice_no: z
    .string()
    .trim()
    .min(1, 'Supplier invoice no is required.'),
  supplier_invoice_date: z
    .string()
    .trim()
    .min(1, 'Supplier invoice date is required.'),
  supplier_invoice_received_date: z.string().optional().default(''),
  exchange_rate: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
  other_charges: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
  remarks: z.string().optional().default(''),
});

export function getEditVendorBillDefaults(bill = null) {
  return {
    supplier_invoice_no: bill?.supplier_invoice_no || '',
    supplier_invoice_date: bill?.supplier_invoice_date || '',
    supplier_invoice_received_date:
      bill?.supplier_invoice_received_date || '',
    exchange_rate: strValue(bill?.exchange_rate),
    other_charges: strValue(bill?.other_charges),
    remarks: bill?.remarks || '',
  };
}

export function buildEditVendorBillDiffPayload(
  headerValues,
  bill,
  editedLines = {},
  editedAdjustments = {}
) {
  const payload = {};
  const original = getEditVendorBillDefaults(bill);

  Object.keys(original).forEach((field) => {
    if (sameNumericOrText(headerValues[field], original[field])) return;
    if (field === 'supplier_invoice_received_date') {
      payload[field] = headerValues[field] || null;
    } else if (field === 'other_charges') {
      payload[field] = numValue(headerValues[field]);
    } else if (field === 'exchange_rate') {
      payload[field] = headerValues[field] || null;
    } else {
      payload[field] =
        typeof headerValues[field] === 'string'
          ? headerValues[field].trim()
          : headerValues[field];
    }
  });

  const line_items = [];
  (bill?.line_items || []).forEach((line) => {
    const edited = editedLines?.[line.id] || {};
    const changed = {};
    BILL_EDIT_LINE_FIELDS.forEach((field) => {
      if (
        !blankValue(edited[field]) &&
        !sameNumericOrText(edited[field], line[field])
      ) {
        changed[field] = parseFloat(edited[field]);
      }
    });
    if (Object.keys(changed).length > 0) {
      line_items.push({ id: line.id, ...changed });
    }
  });
  if (line_items.length > 0) payload.line_items = line_items;

  const adjustmentRows = [];
  (bill?.adjustments || []).forEach((adj) => {
    const typed = editedAdjustments?.[adj.id];
    if (blankValue(typed)) {
      if (adj.amount_overridden) {
        adjustmentRows.push({
          id: adj.id,
          po_adjustment: adj.po_adjustment,
          reset: true,
        });
      }
      return;
    }
    if (!sameNumericOrText(typed, adj.amount)) {
      adjustmentRows.push({
        id: adj.id,
        po_adjustment: adj.po_adjustment,
        amount: parseFloat(typed),
      });
    }
  });
  if (adjustmentRows.length > 0) payload.adjustments = adjustmentRows;

  return payload;
}
