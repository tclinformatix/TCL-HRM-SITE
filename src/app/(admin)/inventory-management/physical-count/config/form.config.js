import { z } from 'zod';
import { todayDhaka } from '@/core';

const notFutureDate = (val) => {
  if (!val) return true;
  return val <= todayDhaka();
};

export const PHYSICAL_COUNT_LINE_ITEM_SCHEMA = z.object({
  item_id: z.string().trim().min(1, 'Item is required'),
  counted_quantity: z.coerce
    .number({ invalid_type_error: 'Counted quantity is required' })
    .min(0, 'Counted quantity cannot be negative'),
  remarks: z.string().optional().default(''),
});

export const PHYSICAL_COUNT_CREATE_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
    count_date: z
      .string()
      .trim()
      .min(1, 'Count Date is required')
      .refine(notFutureDate, 'Count Date cannot be in the future'),
    remarks: z.string().optional().default(''),
    lines: z
      .array(PHYSICAL_COUNT_LINE_ITEM_SCHEMA)
      .min(1, 'At least 1 line item is required'),
  })
  .superRefine((data, ctx) => {
    const seen = new Set();
    data.lines.forEach((line, idx) => {
      if (line.item_id && seen.has(line.item_id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, 'item_id'],
          message: 'Duplicate item selected',
        });
      }
      if (line.item_id) seen.add(line.item_id);
    });
  });

export const GENERATE_ADJUSTMENT_SCHEMA = z.object({
  cost_center_id: z.string().optional().default(''),
  adjustment_date: z
    .string()
    .trim()
    .min(1, 'Adjustment Date is required')
    .refine(notFutureDate, 'Adjustment Date cannot be in the future'),
});

export function getPhysicalCountDefaultValues() {
  return {
    warehouse_id: '',
    count_date: todayDhaka(),
    remarks: '',
    lines: [{ item_id: '', counted_quantity: '', remarks: '' }],
  };
}
