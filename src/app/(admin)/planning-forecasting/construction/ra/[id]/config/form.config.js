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

export const raEditSchema = z.object({
  period_from: optStr,
  period_to: optStr,
  gross_work_value: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v.length > 0 && !Number.isNaN(Number(v)) && Number(v) >= 0,
      'Gross work value is required.'
    ),
  escalation_amount: optStr,
  material_recovery_amount: optStr,
  ait_amount: optStr,
  vat_amount: optStr,
});

export const payRaSchema = z.object({
  bank_account: reqStr('Bank account is required.'),
  payment_date: reqStr('Payment date is required.'),
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v.length > 0 && !Number.isNaN(Number(v)) && Number(v) > 0,
      'Amount must be greater than zero.'
    ),
  ap_account: optStr,
  payment_method: optStr.default('EFT'),
  currency: optStr,
  cost_center: optStr,
  narration: optStr,
});

export const buildRaUpdatePayload = (vals, detail) => ({
  package: detail?.package || null,
  work_order: detail?.work_order || null,
  subcontractor: detail?.subcontractor || null,
  period_from: vals.period_from || null,
  period_to: vals.period_to || null,
  gross_work_value: Number(vals.gross_work_value),
  escalation_amount: vals.escalation_amount ? Number(vals.escalation_amount) : 0,
  material_recovery_amount: vals.material_recovery_amount
    ? Number(vals.material_recovery_amount)
    : 0,
  ait_amount: vals.ait_amount ? Number(vals.ait_amount) : 0,
  vat_amount: vals.vat_amount ? Number(vals.vat_amount) : 0,
});
