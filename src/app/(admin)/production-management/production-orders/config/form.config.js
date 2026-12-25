import { z } from 'zod';

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v)));

export const EMPTY_PRODUCTION_ORDER = {
  company: '',
  item: '',
  quantity: '',
  warehouse: '',
  cost_center: '',
  planned_start: '',
  planned_end: '',
  source: 'MANUAL',
  remarks: '',
};

export function buildOrderSchema({ hasSalesOrderLine = false } = {}) {
  return z
    .object({
      company: optStr(),
      item: z
        .union([z.string(), z.number(), z.null(), z.undefined()])
        .transform((v) => String(v ?? '').trim())
        .refine((v) => v.length > 0, 'Choose the item to make.'),
      quantity: optStr(),
      warehouse: optStr(),
      cost_center: optStr(),
      planned_start: optStr(),
      planned_end: optStr(),
      source: z.string().default('MANUAL'),
      remarks: optStr(),
    })
    .superRefine((vals, ctx) => {
      if (!hasSalesOrderLine && !(Number(vals.quantity) > 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['quantity'],
          message: 'The quantity must be above zero.',
        });
      }
    });
}

export const EMPTY_OPERATION_LOG = {
  operation: '',
  log_date: '',
  labour_hours: '',
  machine_hours: '',
  output_quantity: '',
  remarks: '',
};

export const logSchema = z
  .object({
    operation: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Choose the operation.'),
    log_date: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Date is required.'),
    labour_hours: optStr(),
    machine_hours: optStr(),
    output_quantity: optStr(),
    remarks: optStr(),
  })
  .superRefine((vals, ctx) => {
    const anyEntered = [
      vals.labour_hours,
      vals.machine_hours,
      vals.output_quantity,
    ].some((v) => Number(v) > 0);
    if (!anyEntered) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['labour_hours'],
        message: 'Enter hours or output.',
      });
    }
  });
