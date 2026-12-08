import { z } from 'zod';
import { todayDhaka } from '@/core';

export const OPENING_STOCK_SCHEMA = z.object({
  company: z.string().optional().default(''),
  project: z.string().trim().min(1, 'Project is required'),
  warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
  cost_center_id: z.string().trim().min(1, 'Cost Center is required'),
  equity_account_id: z.string().trim().min(1, 'Equity Account is required'),
  opening_date: z.string().trim().min(1, 'Opening Date is required'),
  remarks: z.string().optional().default(''),
});

export const OPENING_STOCK_LINE_SCHEMA = z.object({
  item_id: z.string().trim().min(1, 'Item is required'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity is required' })
    .positive('Quantity must be greater than 0'),
  entered_uom_id: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === null || v === '' ? '' : String(v))),
  unit_cost: z.coerce
    .number({ invalid_type_error: 'Unit cost is required' })
    .min(0, 'Unit cost must be 0 or greater'),
  bin_id: z.string().optional().default(''),
  batch_id: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const OPENING_STOCK_REVERSE_SCHEMA = z.object({
  reversal_reason: z.string().trim().min(1, 'Reversal reason is required'),
});

export function getOpeningStockDefaultValues(record = null) {
  if (!record) {
    return {
      company: '',
      project: '',
      warehouse_id: '',
      cost_center_id: '',
      equity_account_id: '',
      opening_date: todayDhaka(),
      remarks: '',
    };
  }
  return {
    ...(record?.company ? { company: String(record.company) } : {}),
    project: String(record?.warehouse_project || ''),
    warehouse_id: String(record?.warehouse || ''),
    cost_center_id: String(record?.cost_center || ''),
    equity_account_id: String(record?.equity_account || ''),
    opening_date: String(record?.opening_date || ''),
    remarks: String(record?.remarks || ''),
  };
}

export function getOpeningStockLineDefaultValues(lineItem = null) {
  if (!lineItem) {
    return {
      item_id: '',
      quantity: '',
      entered_uom_id: '',
      unit_cost: '',
      bin_id: '',
      batch_id: '',
      remarks: '',
    };
  }
  return {
    item_id: String(lineItem?.item || lineItem?.item_id || ''),
    quantity: lineItem?.entered_quantity ?? lineItem?.quantity ?? '',
    entered_uom_id:
      lineItem?.entered_uom !== undefined && lineItem?.entered_uom !== null
        ? String(lineItem.entered_uom)
        : lineItem?.entered_uom_id !== undefined && lineItem?.entered_uom_id !== null
          ? String(lineItem.entered_uom_id)
          : '',
    unit_cost: lineItem?.unit_cost ?? '',
    bin_id: String(lineItem?.bin || lineItem?.bin_id || ''),
    batch_id: String(lineItem?.batch || lineItem?.batch_id || ''),
    remarks: String(lineItem?.remarks || ''),
  };
}
