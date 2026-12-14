import { z } from 'zod';
import { addMoney, mulMoney, percentOf, roundMoney, subMoney } from '@/core';

const pctField = (label) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '0').trim())
    .refine((v) => {
      const n = Number(v);
      return !Number.isNaN(n) && n >= 0 && n <= 100;
    }, `${label} must be between 0 and 100.`);

const nonNegField = (label, required = false) =>
  z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => !required || v.length > 0, `${label} is required.`)
    .refine((v) => {
      if (!v) return true;
      const n = Number(v);
      return !Number.isNaN(n) && n >= 0;
    }, `${label} must be zero or positive.`);

export const SUPPLIER_QUOTATION_HEADER_SCHEMA = z.object({
  vat_percentage: pctField('VAT percentage'),
  ait_percentage: pctField('AIT percentage'),
  discount: nonNegField('Discount amount', false),
});

export const SQ_LINE_ITEM_SCHEMA = z.object({
  rfq_line_item_id: z
    .union([z.string(), z.number()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Please select an RFQ line item.'),
  unit_price: nonNegField('Unit price', true),
  value_added_tax_percentage: pctField('VAT percentage'),
  advance_income_tax_percentage: pctField('AIT percentage'),
  discount_amount: nonNegField('Discount amount', false),
  notes: z.string().optional().default(''),
});

export const SQ_LINE_ITEM_DEFAULTS = {
  rfq_line_item_id: '',
  unit_price: '',
  value_added_tax_percentage: '0.000',
  advance_income_tax_percentage: '0.000',
  discount_amount: '0.000',
  notes: '',
};

export function toSqHeaderPayload(values) {
  return {
    vat_percentage: roundMoney(values.vat_percentage || 0, 3).toFixed(3),
    ait_percentage: roundMoney(values.ait_percentage || 0, 3).toFixed(3),
    discount: roundMoney(values.discount || 0, 3).toFixed(3),
  };
}

export function toSqLineItemPayload(values) {
  const idVal = Number(values.rfq_line_item_id);
  return {
    rfq_line_item_id: Number.isNaN(idVal) ? values.rfq_line_item_id : idVal,
    unit_price: roundMoney(values.unit_price || 0, 3).toFixed(3),
    value_added_tax_percentage: roundMoney(
      values.value_added_tax_percentage || 0,
      3
    ).toFixed(3),
    advance_income_tax_percentage: roundMoney(
      values.advance_income_tax_percentage || 0,
      3
    ).toFixed(3),
    discount_amount: roundMoney(values.discount_amount || 0, 3).toFixed(3),
    notes: String(values.notes || '').trim(),
  };
}

export function computeSqLinePreviewTotal({
  quantity = 0,
  unitPrice = 0,
  vatPercentage = 0,
  aitPercentage = 0,
  discountAmount = 0,
}) {
  const subtotal = mulMoney(quantity, unitPrice, 4);
  const vatAmount = percentOf(subtotal, vatPercentage, 4);
  const subtotalWithVat = addMoney(subtotal, vatAmount, 4);
  const aitAmount = percentOf(subtotalWithVat, aitPercentage, 4);
  return subMoney(subMoney(subtotalWithVat, aitAmount, 4), discountAmount, 4);
}

export const SQ_LINE_ITEM_FORM_TEST_CASES = {
  validPayload: {
    rfq_line_item_id: '12',
    unit_price: '150.000',
    value_added_tax_percentage: '15.000',
    advance_income_tax_percentage: '5.000',
    discount_amount: '0.000',
    notes: 'Ex-warehouse rate',
  },
  invalidCases: [
    {
      name: 'missing rfq_line_item_id',
      data: {
        rfq_line_item_id: '',
        unit_price: '100',
        value_added_tax_percentage: '0',
        advance_income_tax_percentage: '0',
        discount_amount: '0',
      },
    },
    {
      name: 'negative unit_price',
      data: {
        rfq_line_item_id: '12',
        unit_price: '-5',
        value_added_tax_percentage: '0',
        advance_income_tax_percentage: '0',
        discount_amount: '0',
      },
    },
    {
      name: 'VAT percentage over 100',
      data: {
        rfq_line_item_id: '12',
        unit_price: '100',
        value_added_tax_percentage: '120',
        advance_income_tax_percentage: '0',
        discount_amount: '0',
      },
    },
  ],
};
