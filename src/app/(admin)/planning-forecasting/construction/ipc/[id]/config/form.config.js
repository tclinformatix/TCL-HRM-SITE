import { z } from 'zod';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

const reqStr = (msg) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, msg);

export const ipcEditSchema = z.object({
  period_from: optStr,
  period_to: optStr,
  escalation_amount: optStr,
  vat_amount: optStr,
  tax_amount: optStr,
});

export const postReceiptSchema = z.object({
  bank_account: reqStr('Bank account is required.'),
  receipt_date: reqStr('Receipt date is required.'),
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) > 0),
      'Amount must be greater than zero.'
    ),
});

export const buildIpcUpdatePayload = (vals, detail) => ({
  measurements:
    detail?.billing_measurements?.map((m) => m.work_measurement || m.id) || [],
  period_from: vals.period_from || null,
  period_to: vals.period_to || null,
  escalation_amount: vals.escalation_amount ? Number(vals.escalation_amount) : 0,
  vat_amount: vals.vat_amount ? Number(vals.vat_amount) : 0,
  tax_amount: vals.tax_amount ? Number(vals.tax_amount) : 0,
});
