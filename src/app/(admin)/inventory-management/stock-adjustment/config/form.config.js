import { z } from 'zod';
import { todayDhaka } from '@/core';

const notFutureDate = (val) => {
  if (!val) return true;
  return val <= todayDhaka();
};

export const STOCK_ADJUSTMENT_SCHEMA = z.object({
  company: z.string().optional().default(''),
  warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
  cost_center_id: z.string().optional().default(''),
  adjustment_date: z
    .string()
    .trim()
    .min(1, 'Adjustment Date is required')
    .refine(notFutureDate, 'Adjustment Date cannot be in the future'),
  reason_code: z.string().trim().min(1, 'Reason Category is required'),
  reason: z.string().trim().min(1, 'Reason Details are required'),
  remarks: z.string().optional().default(''),
});

export const STOCK_ADJUSTMENT_LINE_SCHEMA = z
  .object({
    item_id: z.string().trim().min(1, 'Item is required'),
    direction: z.enum(['IN', 'OUT'], {
      required_error: 'Direction is required',
      invalid_type_error: 'Direction must be IN or OUT',
    }),
    quantity: z.coerce
      .number({ invalid_type_error: 'Quantity is required' })
      .positive('Quantity must be greater than 0'),
    unit_cost: z
      .union([z.literal(''), z.coerce.number()])
      .optional(),
    entered_uom_id: z
      .union([z.string(), z.number()])
      .optional()
      .transform((v) => (v === undefined || v === null || v === '' ? '' : String(v))),
    bin_id: z.string().optional().default(''),
    batch_id: z.string().optional().default(''),
    remarks: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.direction === 'IN') {
      const cost = Number(data.unit_cost);
      if (data.unit_cost === '' || data.unit_cost === undefined || Number.isNaN(cost) || cost <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['unit_cost'],
          message: 'Unit cost must be greater than 0 for Write-on (IN) lines',
        });
      }
    }
  });

export const STOCK_ADJUSTMENT_REVERSE_SCHEMA = z.object({
  reversal_reason: z.string().trim().min(1, 'Reversal reason is required'),
});

export function getStockAdjustmentDefaultValues(record = null) {
  if (!record) {
    return {
      company: '',
      warehouse_id: '',
      cost_center_id: '',
      adjustment_date: todayDhaka(),
      reason_code: '',
      reason: '',
      remarks: '',
    };
  }
  return {
    ...(record?.company ? { company: String(record.company) } : {}),
    warehouse_id: String(record?.warehouse || ''),
    cost_center_id: String(record?.cost_center || ''),
    adjustment_date: String(record?.adjustment_date || ''),
    reason_code: String(record?.reason_code || ''),
    reason: String(record?.reason || ''),
    remarks: String(record?.remarks || ''),
  };
}

export function getStockAdjustmentLineDefaultValues(lineItem = null) {
  if (!lineItem) {
    return {
      item_id: '',
      direction: 'IN',
      quantity: '',
      unit_cost: '',
      entered_uom_id: '',
      bin_id: '',
      batch_id: '',
      remarks: '',
    };
  }
  const dir = lineItem?.direction || 'IN';
  return {
    item_id: String(lineItem?.item_id || lineItem?.item || ''),
    direction: dir,
    quantity: lineItem?.entered_quantity ?? lineItem?.quantity ?? '',
    unit_cost: dir === 'OUT' ? '' : (lineItem?.unit_cost ?? ''),
    entered_uom_id:
      lineItem?.entered_uom_id != null
        ? String(lineItem.entered_uom_id)
        : lineItem?.entered_uom != null
          ? String(lineItem.entered_uom)
          : '',
    bin_id: String(lineItem?.bin_id || lineItem?.bin || ''),
    batch_id: String(lineItem?.batch_id || lineItem?.batch || ''),
    remarks: String(lineItem?.remarks || ''),
  };
}
