import { z } from 'zod';
import { todayDhaka } from '@/utils/dhakaDate';
import { formatAmount } from '@/utils/numberFormatter';
import {
  computeLine,
  computePoTotals,
  round3,
} from '../utils/poCalculations';
import {
  adjustmentsFromRecord,
  adjustmentsPayload,
  validateAdjustments,
} from '../components/PoAdjustmentsEditor';
import {
  shopBillsPayload,
  validateShopBills,
} from '../components/ShopBillsEditor';

export const SETTLE_SUPPLIER = 'SUPPLIER';
export const SETTLE_EMPLOYEE = 'EMPLOYEE';

export const PO_CREATION_MODE_OPTIONS = [
  { label: 'Direct Purchase', value: 'direct' },
  { label: 'From Requisition', value: 'from_requisition' },
  { label: 'From Raised PO', value: 'from_raised_po' },
];

const stripHtml = (val) => String(val || '').replace(/<[^>]*>/g, '').trim();

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

const optNum = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

export const CREATE_PO_LINE_SCHEMA = z.object({
  checked: z.boolean().optional().default(true),
  item_id: optStr(),
  item_name: z.string().optional().default(''),
  item_sku: z.string().optional().default(''),
  order_unit_id: optStr(),
  unit_name: z.string().optional().default(''),
  unit_symbol: z.string().optional().default(''),
  ordered_quantity: optNum(),
  unit_price: optNum(),
  description: z.string().optional().default(''),
  value_added_tax_percentage: optNum().default('15.000'),
  advance_income_tax_percentage: optNum().default('5.000'),
  discount_amount: optNum().default('0.000'),
  shop_bill_ref: optStr(),
  tagged_requisition_line_id: optStr(),
});

export const CREATE_PO_LINE_DEFAULT = {
  checked: true,
  item_id: '',
  item_name: '',
  item_sku: '',
  order_unit_id: '',
  unit_name: '',
  unit_symbol: '',
  ordered_quantity: '1',
  unit_price: '0.00',
  description: '',
  value_added_tax_percentage: '15.000',
  advance_income_tax_percentage: '5.000',
  discount_amount: '0.000',
  shop_bill_ref: '',
  tagged_requisition_line_id: '',
};

export const CREATE_PO_SCHEMA = z
  .object({
    po_creation_type: z
      .enum(['direct', 'from_requisition', 'from_raised_po', ''])
      .refine(
        (v) => ['direct', 'from_requisition', 'from_raised_po'].includes(v),
        'PO Creation Mode is required.'
      ),
    source_id: optStr(),
    settlement_mode: z
      .enum([SETTLE_SUPPLIER, SETTLE_EMPLOYEE])
      .default(SETTLE_SUPPLIER),
    settlement_employee_id: optStr(),
    supplier_id: optStr(),
    expected_delivery_date: z
      .string()
      .trim()
      .min(1, 'Expected Delivery Date is required.')
      .refine(
        (v) => v >= todayDhaka(),
        'Expected Delivery Date cannot be in the past.'
      ),
    delivery_contact_person: optStr(),
    delivery_contact_person_contact_no: z.string().optional().default(''),
    delivery_address: z.string().trim().min(1, 'Delivery Address is required.'),
    purchase_currency_id: optStr().refine(
      (v) => v.length > 0,
      'Purchase Currency is required.'
    ),
    exchange_currency_id: optStr().refine(
      (v) => v.length > 0,
      'Exchange Currency is required.'
    ),
    exchange_rate: optNum().refine((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0;
    }, 'Exchange rate must be greater than 0.'),
    default_value_added_tax_percentage: optNum().refine((v) => {
      const n = Number(v || 0);
      return Number.isFinite(n) && n >= 0;
    }, 'Default VAT percentage cannot be negative.'),
    default_advance_income_tax_percentage: optNum().refine((v) => {
      const n = Number(v || 0);
      return Number.isFinite(n) && n >= 0;
    }, 'Default AIT percentage cannot be negative.'),
    advance_recovery_percent: optNum().refine((v) => {
      if (!v) return true;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 && n <= 100;
    }, 'Advance Recovery % must be between 0 and 100.'),
    remarks: z.string().optional().default(''),
    terms_and_conditions_id: optStr().refine(
      (v) => v.length > 0,
      'Terms & Conditions Template is required.'
    ),
    terms_and_conditions_text: z
      .string()
      .refine(
        (val) => stripHtml(val).length > 0,
        'Terms & Conditions Text is required.'
      ),
    shop_bills: z.array(z.any()).default([]),
    adjustments: z.array(z.any()).default([]),
    line_items: z.array(CREATE_PO_LINE_SCHEMA).default([]),
  })
  .superRefine((vals, ctx) => {
    const mode = vals.po_creation_type;
    const isDirect = mode === 'direct';
    const isEmployeeSettled =
      isDirect && vals.settlement_mode === SETTLE_EMPLOYEE;

    if (!isDirect && !vals.source_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['source_id'],
        message: `${
          mode === 'from_raised_po' ? 'Raised Requisition' : 'Requisition'
        } No is required.`,
      });
    }

    if (isDirect && !isEmployeeSettled && !vals.supplier_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['supplier_id'],
        message: 'Supplier is required.',
      });
    }

    if (isEmployeeSettled) {
      if (!vals.settlement_employee_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['settlement_employee_id'],
          message: 'Choose who paid for this purchase.',
        });
      }
      if (!vals.shop_bills || vals.shop_bills.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['shop_bills'],
          message: 'Add at least one shop bill.',
        });
      } else {
        const billProblems = validateShopBills(vals.shop_bills);
        if (billProblems.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['shop_bills'],
            message: billProblems[0],
          });
        }
      }
    }

    const activeLines = isDirect
      ? vals.line_items
      : vals.line_items.filter((l) => Boolean(l.checked));

    if (activeLines.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['line_items'],
        message: 'Please add or select at least one line item.',
      });
      return;
    }

    activeLines.forEach((line, idx) => {
      if (isEmployeeSettled && !line.shop_bill_ref) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'shop_bill_ref'],
          message: `Row ${idx + 1}: choose the shop bill this item was bought on.`,
        });
      }
      if (!line.item_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'item_id'],
          message: `Item is missing at row ${idx + 1}.`,
        });
      }
      if (!line.order_unit_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'order_unit_id'],
          message: `UOM is missing at row ${idx + 1}.`,
        });
      }
      if (!(Number(line.ordered_quantity) > 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'ordered_quantity'],
          message: `Ordered quantity must be greater than 0 at row ${idx + 1}.`,
        });
      }
      if (line.unit_price === '' || Number(line.unit_price) < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'unit_price'],
          message: `Unit price cannot be negative at row ${idx + 1}.`,
        });
      }
      if (Number(line.value_added_tax_percentage || 0) < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'value_added_tax_percentage'],
          message: `VAT percentage cannot be negative at row ${idx + 1}.`,
        });
      }
      if (Number(line.advance_income_tax_percentage || 0) < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'advance_income_tax_percentage'],
          message: `AIT percentage cannot be negative at row ${idx + 1}.`,
        });
      }
      if (Number(line.discount_amount || 0) < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'discount_amount'],
          message: `Discount amount cannot be negative at row ${idx + 1}.`,
        });
      }
      const { gross } = computeLine({
        qty: line.ordered_quantity,
        unitPrice: line.unit_price,
        vatPct: line.value_added_tax_percentage,
        aitPct: line.advance_income_tax_percentage,
        discount: line.discount_amount,
      });
      if (Number(line.discount_amount || 0) > gross) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['line_items', idx, 'discount_amount'],
          message: `Discount at row ${idx + 1} (${formatAmount(
            line.discount_amount
          )}) is larger than its gross amount (${formatAmount(gross)}).`,
        });
      }
    });

    const computed = activeLines.map((line) =>
      computeLine({
        qty: line.ordered_quantity,
        unitPrice: line.unit_price,
        vatPct: line.value_added_tax_percentage,
        aitPct: line.advance_income_tax_percentage,
        discount: line.discount_amount,
      })
    );
    const totals = computePoTotals(computed, {
      adjustments: vals.adjustments || [],
    });

    const adjErrors = validateAdjustments(
      vals.adjustments || [],
      totals.linesTotal,
      totals.taxable
    );
    if (adjErrors.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['adjustments'],
        message: adjErrors[0],
      });
    }

    if (totals.grandTotal < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['adjustments'],
        message: 'Grand total cannot be negative — reduce the deductions.',
      });
    }
  });

export const CREATE_PO_DEFAULTS = {
  po_creation_type: '',
  source_id: '',
  settlement_mode: SETTLE_SUPPLIER,
  settlement_employee_id: '',
  supplier_id: '',
  expected_delivery_date: '',
  delivery_contact_person: '',
  delivery_contact_person_contact_no: '',
  delivery_address: '',
  purchase_currency_id: '',
  exchange_currency_id: '',
  exchange_rate: '1.000',
  default_value_added_tax_percentage: '15.000',
  default_advance_income_tax_percentage: '5.000',
  advance_recovery_percent: '',
  remarks: '',
  terms_and_conditions_id: '',
  terms_and_conditions_text: '',
  shop_bills: [],
  adjustments: [],
  line_items: [],
};

export function toCreatePoPayload(values, companyId) {
  const mode = values.po_creation_type;
  const isDirect = mode === 'direct';
  const isEmployeeSettled =
    isDirect && values.settlement_mode === SETTLE_EMPLOYEE;

  const activeLines = isDirect
    ? values.line_items || []
    : (values.line_items || []).filter((l) => Boolean(l.checked));

  const raisedIdNum = Number(values.source_id);

  return {
    company_id: companyId,
    po_creation_type: mode,
    raised_for_po_id:
      mode === 'from_raised_po'
        ? Number.isNaN(raisedIdNum)
          ? values.source_id
          : raisedIdNum
        : null,
    requisition_id: mode === 'from_requisition' ? values.source_id : null,
    requisition_pk: mode === 'from_requisition' ? values.source_id : null,
    supplier_id: isEmployeeSettled ? null : values.supplier_id || null,
    settlement_mode: isDirect ? values.settlement_mode : SETTLE_SUPPLIER,
    settlement_employee_id: isEmployeeSettled
      ? values.settlement_employee_id
      : null,
    shop_bills: isEmployeeSettled
      ? shopBillsPayload(values.shop_bills || [])
      : undefined,
    purchase_currency_id: Number(values.purchase_currency_id),
    exchange_currency_id: Number(values.exchange_currency_id),
    exchange_rate: round3(values.exchange_rate).toFixed(3),
    default_value_added_tax_percentage: round3(
      values.default_value_added_tax_percentage || 0
    ).toFixed(3),
    default_advance_income_tax_percentage: isEmployeeSettled
      ? '0.000'
      : round3(values.default_advance_income_tax_percentage || 0).toFixed(3),
    adjustments: adjustmentsPayload(values.adjustments || []),
    expected_delivery_date: values.expected_delivery_date,
    delivery_address: values.delivery_address,
    delivery_contact_person: values.delivery_contact_person || null,
    delivery_contact_person_contact_no:
      values.delivery_contact_person_contact_no || null,
    terms_and_conditions_id: Number(values.terms_and_conditions_id),
    terms_and_conditions_text: values.terms_and_conditions_text,
    remarks: values.remarks || null,
    advance_recovery_percent:
      isEmployeeSettled || !values.advance_recovery_percent
        ? null
        : round3(values.advance_recovery_percent).toFixed(3),
    line_items: activeLines.map((line) => {
      const item = {
        item_id: line.item_id,
        order_unit_id: line.order_unit_id,
        ordered_quantity: round3(line.ordered_quantity).toFixed(3),
        unit_price: round3(line.unit_price).toFixed(3),
        description: line.description || null,
        value_added_tax_percentage: round3(
          line.value_added_tax_percentage || 0
        ).toFixed(3),
        advance_income_tax_percentage: isEmployeeSettled
          ? '0.000'
          : round3(line.advance_income_tax_percentage || 0).toFixed(3),
        discount_amount: round3(line.discount_amount || 0).toFixed(3),
      };
      if (isEmployeeSettled) {
        item.shop_bill_ref = line.shop_bill_ref;
      }
      if (mode === 'from_raised_po' || mode === 'from_requisition') {
        item.tagged_requisition_line_id = line.tagged_requisition_line_id;
      }
      return item;
    }),
  };
}

export const EDIT_PO_SCHEMA = z
  .object({
    supplier_id: optStr(),
    terms_and_conditions_id: optStr(),
    terms_and_conditions_text: z
      .string()
      .refine(
        (val) => stripHtml(val).length > 0,
        'Terms & Conditions Text is required.'
      ),
    expected_delivery_date: z
      .string()
      .trim()
      .min(1, 'Expected Delivery Date is required.'),
    delivery_address: z.string().optional().default(''),
    delivery_contact_person: optStr(),
    delivery_contact_person_contact_no: z.string().optional().default(''),
    remarks: z.string().optional().default(''),
    advance_recovery_percent: optNum().refine((v) => {
      if (!v) return true;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 && n <= 100;
    }, 'Advance Recovery % must be between 0 and 100.'),
    exchange_rate: optNum().refine((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0;
    }, 'Exchange rate must be greater than 0.'),
    purchase_currency_id: optStr().refine(
      (v) => v.length > 0,
      'Purchase Currency is required.'
    ),
    exchange_currency_id: optStr().refine(
      (v) => v.length > 0,
      'Exchange Currency is required.'
    ),
    default_value_added_tax_percentage: optNum().refine((v) => {
      const n = Number(v || 0);
      return Number.isFinite(n) && n >= 0;
    }, 'Default VAT percentage cannot be negative.'),
    default_advance_income_tax_percentage: optNum().refine((v) => {
      const n = Number(v || 0);
      return Number.isFinite(n) && n >= 0;
    }, 'Default AIT percentage cannot be negative.'),
    apply_vat_to_lines: z.boolean().default(false),
    apply_ait_to_lines: z.boolean().default(false),
    adjustments: z.array(z.any()).default([]),
    lines_total_ref: z.number().nullable().optional(),
    taxable_total_ref: z.number().nullable().optional(),
  })
  .superRefine((vals, ctx) => {
    const errs = validateAdjustments(
      vals.adjustments || [],
      vals.lines_total_ref ?? null,
      vals.taxable_total_ref ?? null
    );
    if (errs.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['adjustments'],
        message: errs[0],
      });
    }
  });

export function getEditPoDefaults(record = null) {
  if (!record) {
    return {
      supplier_id: '',
      terms_and_conditions_id: '',
      terms_and_conditions_text: '',
      expected_delivery_date: '',
      delivery_address: '',
      delivery_contact_person: '',
      delivery_contact_person_contact_no: '',
      remarks: '',
      advance_recovery_percent: '',
      exchange_rate: '1.000',
      purchase_currency_id: '',
      exchange_currency_id: '',
      default_value_added_tax_percentage: '0.000',
      default_advance_income_tax_percentage: '0.000',
      apply_vat_to_lines: false,
      apply_ait_to_lines: false,
      adjustments: [],
      lines_total_ref: null,
      taxable_total_ref: null,
    };
  }
  const currentTermsId =
    record.terms_and_conditions_id || record.terms_and_conditions || '';
  const taxableRef =
    record.subtotal != null
      ? Number(record.subtotal) - Number(record.discount_amount || 0)
      : null;

  return {
    supplier_id: record.supplier ? String(record.supplier) : '',
    terms_and_conditions_id: currentTermsId ? String(currentTermsId) : '',
    terms_and_conditions_text: record.terms_and_conditions_text || '',
    expected_delivery_date: record.expected_delivery_date
      ? String(record.expected_delivery_date).split('T')[0]
      : '',
    delivery_address: record.delivery_address || '',
    delivery_contact_person: record.delivery_contact_person
      ? String(record.delivery_contact_person)
      : '',
    delivery_contact_person_contact_no:
      record.delivery_contact_person_contact_no || '',
    remarks: record.remarks || '',
    advance_recovery_percent:
      record.advance_recovery_percent != null
        ? String(record.advance_recovery_percent)
        : '',
    exchange_rate: record.exchange_rate || '1.000',
    purchase_currency_id: record.purchase_currency
      ? String(record.purchase_currency)
      : '',
    exchange_currency_id: record.exchange_currency
      ? String(record.exchange_currency)
      : '',
    default_value_added_tax_percentage:
      record.default_value_added_tax_percentage || '0.000',
    default_advance_income_tax_percentage:
      record.default_advance_income_tax_percentage || '0.000',
    apply_vat_to_lines: false,
    apply_ait_to_lines: false,
    adjustments: adjustmentsFromRecord(record),
    lines_total_ref:
      record.lines_total != null ? Number(record.lines_total) : null,
    taxable_total_ref: taxableRef,
  };
}

export function toEditPoPayload(values, record = null) {
  const isEmployeeSettled = record?.settlement_mode === SETTLE_EMPLOYEE;
  return {
    supplier_id: isEmployeeSettled ? null : values.supplier_id || null,
    terms_and_conditions_id: values.terms_and_conditions_id
      ? Number(values.terms_and_conditions_id)
      : null,
    terms_and_conditions_text: values.terms_and_conditions_text,
    expected_delivery_date: values.expected_delivery_date,
    delivery_address: values.delivery_address || null,
    delivery_contact_person: values.delivery_contact_person || null,
    delivery_contact_person_contact_no:
      values.delivery_contact_person_contact_no || null,
    remarks: values.remarks || null,
    advance_recovery_percent:
      isEmployeeSettled || !values.advance_recovery_percent
        ? null
        : round3(values.advance_recovery_percent).toFixed(3),
    exchange_rate: round3(values.exchange_rate || 1).toFixed(3),
    purchase_currency_id: Number(values.purchase_currency_id),
    exchange_currency_id: Number(values.exchange_currency_id),
    adjustments: adjustmentsPayload(values.adjustments || []),
    default_value_added_tax_percentage: round3(
      values.default_value_added_tax_percentage || 0
    ).toFixed(3),
    default_advance_income_tax_percentage: isEmployeeSettled
      ? '0.000'
      : round3(values.default_advance_income_tax_percentage || 0).toFixed(3),
  };
}

export const ASSIGN_SUPPLIER_SCHEMA = z.object({
  supplier_id: z.string().trim().min(1, 'Supplier is required.'),
});
