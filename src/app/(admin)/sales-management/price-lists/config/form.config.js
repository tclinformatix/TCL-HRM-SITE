import { z } from 'zod';
import { todayIso } from '../utils/helper';

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

const optNum = (fallback = '0') =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) =>
      v == null || String(v).trim() === '' ? fallback : String(v).trim()
    );

export const EMPTY_PRICE_LIST_LINE = {
  item: '',
  item_label: '',
  uom: '',
  uom_symbol: '',
  min_quantity: '1',
  unit_price: '',
  discount_percent: '0',
};

export const PRICE_LIST_LINE_SCHEMA = z
  .object({
    item: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Item is required.'),
    item_label: optStr(),
    uom: optStr(),
    uom_symbol: optStr(),
    min_quantity: optNum('1'),
    unit_price: z
      .union([z.string(), z.number()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0 && Number.isFinite(Number(v)) && Number(v) >= 0, {
        message: 'Unit price must be 0 or greater.',
      }),
    discount_percent: optNum('0'),
  })
  .superRefine((line, ctx) => {
    const minQty = Number(line.min_quantity || 0);
    if (!Number.isFinite(minQty) || minQty <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['min_quantity'],
        message: 'Min quantity must be greater than 0.',
      });
    }
    const disc = Number(line.discount_percent || 0);
    if (!Number.isFinite(disc) || disc < 0 || disc > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discount_percent'],
        message: 'Discount must be between 0% and 100%.',
      });
    }
  });

export const PRICE_LIST_SCHEMA = z
  .object({
    company: optStr(),
    name: z.string().trim().min(1, 'Name is required.'),
    kind: z.enum(['SALES', 'TRANSFER', 'INTERCOMPANY']).default('SALES'),
    currency: optStr(),
    customer: optStr(),
    customer_group: optStr(),
    priority: optNum('100'),
    valid_from: z.string().trim().min(1, 'Valid from date is required.'),
    valid_to: optStr(),
    notes: optStr(),
    lines: z.array(PRICE_LIST_LINE_SCHEMA).default([]),
  })
  .superRefine((vals, ctx) => {
    if (vals.customer && vals.customer_group) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customer_group'],
        message: 'Choose a customer OR a customer group, not both.',
      });
    }

    if (vals.valid_to && vals.valid_from && vals.valid_to < vals.valid_from) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['valid_to'],
        message: 'Valid to date cannot be before valid from date.',
      });
    }

    const seen = new Set();
    (vals.lines || []).forEach((line, idx) => {
      const key = `${line.item}|${line.uom || ''}|${Number(line.min_quantity || 0)}`;
      if (seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, 'min_quantity'],
          message: 'Duplicate item, unit, and minimum quantity combination.',
        });
      }
      seen.add(key);
    });
  });

export function getPriceListDefaults(record = null) {
  if (!record) {
    return {
      name: '',
      kind: 'SALES',
      currency: '',
      customer: '',
      customer_group: '',
      priority: '100',
      valid_from: todayIso(),
      valid_to: '',
      notes: '',
      lines: [{ ...EMPTY_PRICE_LIST_LINE }],
    };
  }

  return {
    name: record.name || '',
    kind: record.kind || 'SALES',
    currency: record.currency != null ? String(record.currency) : '',
    customer: record.customer != null ? String(record.customer) : '',
    customer_group:
      record.customer_group != null ? String(record.customer_group) : '',
    priority: String(record.priority ?? '100'),
    valid_from: record.valid_from || todayIso(),
    valid_to: record.valid_to || '',
    notes: record.notes || '',
    lines:
      Array.isArray(record.lines) && record.lines.length > 0
        ? record.lines.map((l) => ({
            item: l.item != null ? String(l.item) : '',
            item_label:
              l.item_sku && l.item_name
                ? `${l.item_sku} — ${l.item_name}`
                : l.item_name || '',
            uom: l.uom != null ? String(l.uom) : '',
            uom_symbol: l.uom_symbol || '',
            min_quantity: String(l.min_quantity ?? '1'),
            unit_price: l.unit_price != null ? String(l.unit_price) : '',
            discount_percent: String(l.discount_percent ?? '0'),
          }))
        : [],
  };
}

export function toPriceListPayload(
  values,
  { companyId = null, isEdit = false, isVersionLocked = false } = {}
) {
  const base = {
    name: String(values.name || '').trim(),
    priority: Number(values.priority || 100),
    valid_from: values.valid_from || todayIso(),
    valid_to: values.valid_to || null,
    notes: values.notes || '',
    lines: (values.lines || []).map((l) => {
      const row = {
        item: Number(l.item),
        min_quantity: l.min_quantity || '1',
        unit_price: String(l.unit_price),
        discount_percent: l.discount_percent || '0',
      };
      if (l.uom) {
        row.uom = Number(l.uom);
      }
      return row;
    }),
  };

  if (companyId && !isEdit) {
    base.company = companyId;
  }

  if (!isVersionLocked) {
    base.kind = values.kind || 'SALES';
    base.currency = values.currency ? Number(values.currency) : null;
    base.customer = values.customer ? Number(values.customer) : null;
    base.customer_group = values.customer_group
      ? Number(values.customer_group)
      : null;
  }

  return base;
}
