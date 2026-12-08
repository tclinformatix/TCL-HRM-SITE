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

export const reliefEditSchema = z.object({
  contract: optStr,
  trigger: optStr.default('manual'),
  relief_date: reqStr('Relief date is required.'),
  narration: optStr,
});

export const reliefLineSchema = z.object({
  cost_center: optStr,
  item_category: reqStr('Please select an Item Category.'),
  amount_base: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v.length > 0 && !Number.isNaN(Number(v)) && Number(v) > 0,
      'Amount must be greater than zero.'
    ),
});

export const buildReliefUpdatePayload = (vals) => ({
  contract: vals.contract || null,
  trigger: vals.trigger || 'manual',
  relief_date: vals.relief_date,
  narration: vals.narration || '',
});

export const buildReliefLinePayload = (vals) => ({
  cost_center: vals.cost_center || null,
  item_category: vals.item_category,
  amount_base: Number(vals.amount_base),
});
