import { z } from 'zod';
import { addMoney, formatAmount, subMoney, todayDhaka } from '@/core';

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()));

export const VENDOR_ADJUSTMENT_LINE_SCHEMA = z.object({
  advance: optStr(),
  vendor_bill: optStr(),
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
});

export const VENDOR_ADJUSTMENT_SCHEMA = z
  .object({
    company: optStr(),
    supplier: optStr().refine((v) => v.length > 0, 'Select a supplier.'),
    adjustment_date: z
      .string()
      .trim()
      .min(1, 'Adjustment date is required.'),
    narration: z.string().optional().default(''),
    lines: z.array(VENDOR_ADJUSTMENT_LINE_SCHEMA).default([]),
  })
  .superRefine((vals, ctx) => {
    const clean = (vals.lines || []).filter(
      (l) => l.advance && l.vendor_bill && Number(l.amount) > 0
    );
    if (clean.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lines'],
        message: 'Add at least one line: a credit, a bill and an amount.',
      });
    }
  });

export function getVendorAdjustmentDefaults(record = null) {
  return {
    company: record?.company ? String(record.company) : '',
    supplier: record?.supplier ? String(record.supplier) : '',
    adjustment_date: record?.adjustment_date || todayDhaka(),
    narration: record?.narration || '',
    lines: (record?.lines || []).map((l) => ({
      advance: l.advance ? String(l.advance) : '',
      vendor_bill: l.vendor_bill ? String(l.vendor_bill) : '',
      amount: l.amount != null ? String(l.amount) : '',
    })),
  };
}

export function validateAdjustmentCreditLimits(lines = [], credits = []) {
  const creditById = Object.fromEntries(
    (credits || []).map((c) => [String(c.id), c])
  );
  const usedByCredit = {};
  (lines || []).forEach((l) => {
    if (!l?.advance || !(Number(l.amount) > 0)) return;
    const key = String(l.advance);
    usedByCredit[key] = addMoney(usedByCredit[key] || 0, l.amount, 3);
  });

  const over = Object.entries(usedByCredit).find(
    ([id, used]) =>
      creditById[id] && subMoney(creditById[id].available || 0, used, 3) < 0
  );
  if (over) {
    const credit = creditById[over[0]];
    return `${credit.advance_no} only has ${formatAmount(
      credit.available
    )} available.`;
  }
  return null;
}

export function toVendorAdjustmentPayload(values) {
  const cleanLines = (values.lines || [])
    .filter((l) => l.advance && l.vendor_bill && Number(l.amount) > 0)
    .map((l) => ({
      advance: l.advance,
      vendor_bill: l.vendor_bill,
      amount: l.amount,
    }));

  return {
    supplier: values.supplier,
    adjustment_date: values.adjustment_date,
    narration: values.narration || '',
    lines: cleanLines,
  };
}

export const ADJUSTMENT_REASON_SCHEMA = z.object({
  reason: z.string().trim().min(1, 'Reason is required.'),
  reversal_date: z.string().optional().default(''),
});
