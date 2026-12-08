import { z } from 'zod';
import { ceilTo3Decimals } from '@/utils/numberFormatter';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

const reqStr = (msg) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, msg);

export const packageEditSchema = z
  .object({
    title: reqStr('Title is required.'),
    execution_mode: reqStr('Execution mode is required.'),
    subcontractor: optStr,
    package_value: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => (v == null ? '' : String(v).trim()))
      .refine(
        (v) => v.length > 0 && !Number.isNaN(Number(v)) && Number(v) > 0,
        'Package value must be greater than zero.'
      ),
    currency: optStr,
    retention_pct: optStr,
    advance_pct: optStr,
    advance_recovery_pct: optStr,
    is_back_to_back: z.boolean().optional().default(false),
  })
  .superRefine((vals, ctx) => {
    if (vals.execution_mode === 'subcontract' && !vals.subcontractor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['subcontractor'],
        message: 'Subcontractor is required for subcontract execution mode.',
      });
    }
  });

export const packageLineSchema = z.object({
  boq_line: optStr,
  description: reqStr('Description is required.'),
  quantity: optStr,
  unit: optStr,
  sub_rate: optStr,
  client_rate: optStr,
  amount: optStr,
});

const optNum = (v) => (v === '' || v == null ? null : Number(v));

export const buildPackageUpdatePayload = (vals) => {
  const isSubcontract = vals.execution_mode === 'subcontract';
  return {
    execution_mode: vals.execution_mode,
    subcontractor: isSubcontract ? vals.subcontractor : null,
    title: vals.title,
    package_value: Number(vals.package_value),
    currency: vals.currency || null,
    retention_pct: optNum(vals.retention_pct),
    advance_pct: optNum(vals.advance_pct),
    advance_recovery_pct: optNum(vals.advance_recovery_pct),
    is_back_to_back: Boolean(vals.is_back_to_back),
  };
};

export const buildPackageLinePayload = (vals) => ({
  boq_line: vals.boq_line || null,
  description: vals.description,
  quantity: vals.quantity ? ceilTo3Decimals(vals.quantity).toFixed(3) : '0.000',
  sub_rate: vals.sub_rate ? ceilTo3Decimals(vals.sub_rate).toFixed(3) : '0.000',
  client_rate: vals.client_rate
    ? ceilTo3Decimals(vals.client_rate).toFixed(3)
    : '0.000',
  amount: vals.amount ? ceilTo3Decimals(vals.amount).toFixed(3) : '0.000',
  unit: vals.unit || '',
});
