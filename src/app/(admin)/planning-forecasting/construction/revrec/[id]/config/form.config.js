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

export const revRecEditSchema = z
  .object({
    method: reqStr('Method is required.'),
    as_of_date: reqStr('As of date is required.'),
    period_label: optStr,
    percent_complete: optStr,
    estimated_cost: optStr,
  })
  .superRefine((vals, ctx) => {
    if (
      ['measured', 'manual'].includes(vals.method) &&
      vals.percent_complete === ''
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['percent_complete'],
        message: 'Percent Complete is required for the selected method.',
      });
    }
  });

export const revRecCreateSchema = z
  .object({
    contract: reqStr('Contract is required.'),
    method: reqStr('Method is required.'),
    as_of_date: reqStr('As of date is required.'),
    period_label: optStr,
    percent_complete: optStr,
    estimated_cost: optStr,
  })
  .superRefine((vals, ctx) => {
    if (
      ['measured', 'manual'].includes(vals.method) &&
      vals.percent_complete === ''
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['percent_complete'],
        message: 'Percent Complete is required for the selected method.',
      });
    }
  });

export const buildRevRecUpdatePayload = (vals) => ({
  method: vals.method,
  as_of_date: vals.as_of_date,
  period_label: vals.period_label || '',
  percent_complete: ['measured', 'manual'].includes(vals.method)
    ? Number(vals.percent_complete)
    : null,
  estimated_cost: vals.estimated_cost ? Number(vals.estimated_cost) : null,
});
