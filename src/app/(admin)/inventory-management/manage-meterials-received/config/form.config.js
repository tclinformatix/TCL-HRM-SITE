import { z } from 'zod';

export const GRN_HEADER_CREATE_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    purchase_order_id: z.string().trim().min(1, 'Purchase Order is required'),
    warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
    challan_no: z.string().optional().default(''),
    settlement_mode: z.string().optional().default('SUPPLIER'),
    receive_date: z.string().trim().min(1, 'Receive Date is required'),
    transport_cost_currency_id: z
      .union([z.string(), z.number()])
      .refine((v) => String(v || '').trim().length > 0, {
        message: 'Transport Cost Currency is required',
      }),
    remarks: z.string().optional().default(''),
    lines: z.array(z.any()).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.settlement_mode !== 'EMPLOYEE' && !String(data.challan_no || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['challan_no'],
        message: 'Challan Number is required for supplier-settled purchase orders',
      });
    }
  });

export const GRN_GENERAL_CREATE_SCHEMA = z.object({
  company: z.string().optional().default(''),
  requisition_id: z.string().trim().min(1, 'Requisition is required'),
  warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
  receive_date: z.string().trim().min(1, 'Receive Date is required'),
  remarks: z.string().optional().default(''),
  lines: z.array(z.any()).optional().default([]),
});

export function createGrnEditSchema({ requireChallan = true } = {}) {
  return z
    .object({
      challan_no: z.string().optional().default(''),
      receive_date: z.string().trim().min(1, 'Receive Date is required'),
      warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
      transport_cost_currency_id: z
        .union([z.string(), z.number()])
        .optional()
        .default(''),
      remarks: z.string().optional().default(''),
    })
    .superRefine((data, ctx) => {
      if (requireChallan && !String(data.challan_no || '').trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['challan_no'],
          message: 'Challan Number is required',
        });
      }
    });
}

export const GRN_HEADER_EDIT_SCHEMA = createGrnEditSchema({ requireChallan: true });

export const GRN_LINE_EDIT_SCHEMA = z.object({
  received_quantity: z.coerce
    .number({ invalid_type_error: 'Received quantity is required' })
    .positive('Received quantity must be greater than 0'),
  challan_quantity: z
    .union([z.literal(''), z.coerce.number().min(0, 'Challan quantity cannot be negative')])
    .optional(),
  transport_cost: z.coerce
    .number({ invalid_type_error: 'Transport cost must be numeric' })
    .min(0, 'Transport cost cannot be negative')
    .optional()
    .default(0),
  load_unload_cost: z.coerce
    .number({ invalid_type_error: 'Load/unload cost must be numeric' })
    .min(0, 'Load/unload cost cannot be negative')
    .optional()
    .default(0),
  remarks: z.string().optional().default(''),
});

export const GRN_REVERSE_SCHEMA = z.object({
  reversal_reason: z.string().trim().min(1, 'Reversal reason is required'),
});
