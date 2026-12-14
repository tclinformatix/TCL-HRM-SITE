import { z } from 'zod';
import { todayDhaka } from '@/core';

const notFutureDate = (val) => {
  if (!val) return true;
  return val <= todayDhaka();
};

export const STOCK_TRANSFER_CREATE_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    destination_warehouse_id: z.string().trim().min(1, 'Destination Warehouse is required'),
    is_project_store: z.boolean().optional().default(false),
    requisition_id: z.string().optional().default(''),
    source_warehouse_id: z.string().trim().min(1, 'Source Warehouse is required'),
    transfer_date: z
      .string()
      .trim()
      .min(1, 'Transfer Date is required')
      .refine(notFutureDate, 'Transfer Date cannot be in the future'),
    reason: z.string().optional().default(''),
    remarks: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.is_project_store && !String(data.requisition_id || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['requisition_id'],
        message: 'Approved requisition is required for a project store destination',
      });
    }
    if (
      data.source_warehouse_id &&
      data.destination_warehouse_id &&
      String(data.source_warehouse_id) === String(data.destination_warehouse_id)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['source_warehouse_id'],
        message: 'Source and Destination Warehouses must differ',
      });
    }
  });

export const STOCK_TRANSFER_EDIT_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    source_warehouse_id: z.string().trim().min(1, 'Source Warehouse is required'),
    destination_warehouse_id: z.string().trim().min(1, 'Destination Warehouse is required'),
    transfer_date: z
      .string()
      .trim()
      .min(1, 'Transfer Date is required')
      .refine(notFutureDate, 'Transfer Date cannot be in the future'),
    reason: z.string().optional().default(''),
    remarks: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (
      data.source_warehouse_id &&
      data.destination_warehouse_id &&
      String(data.source_warehouse_id) === String(data.destination_warehouse_id)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['destination_warehouse_id'],
        message: 'Destination warehouse must differ from source warehouse',
      });
    }
  });

export const STOCK_TRANSFER_LINE_SCHEMA = z.object({
  item_id: z.string().trim().min(1, 'Item is required'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity is required' })
    .positive('Quantity must be greater than 0'),
  entered_uom_id: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === null || v === '' ? '' : String(v))),
  source_bin_id: z.string().optional().default(''),
  destination_bin_id: z.string().optional().default(''),
  batch_id: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export function createStockTransferLineSchema({ maxAtp } = {}) {
  return STOCK_TRANSFER_LINE_SCHEMA.superRefine((data, ctx) => {
    if (typeof maxAtp === 'number' && !Number.isNaN(maxAtp) && data.quantity > maxAtp) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quantity'],
        message: `Entered quantity (${data.quantity}) exceeds available stock (${maxAtp})`,
      });
    }
  });
}

export const STOCK_TRANSFER_REVERSE_SCHEMA = z.object({
  reversal_reason: z.string().trim().min(1, 'Reversal reason is required'),
});

export function getStockTransferDefaultValues(record = null) {
  if (!record) {
    return {
      company: '',
      destination_warehouse_id: '',
      is_project_store: false,
      requisition_id: '',
      source_warehouse_id: '',
      transfer_date: todayDhaka(),
      reason: '',
      remarks: '',
    };
  }
  return {
    ...(record?.company ? { company: String(record.company) } : {}),
    source_warehouse_id: String(record?.source_warehouse || ''),
    destination_warehouse_id: String(record?.destination_warehouse || ''),
    transfer_date: String(record?.transfer_date || ''),
    reason: String(record?.reason || ''),
    remarks: String(record?.remarks || ''),
  };
}

export function getStockTransferLineDefaultValues(lineItem = null, requisitionId = '') {
  if (!lineItem) {
    return {
      item_id: '',
      quantity: '',
      entered_uom_id: '',
      source_bin_id: '',
      destination_bin_id: '',
      batch_id: '',
      remarks: '',
    };
  }
  return {
    item_id: String(
      (requisitionId ? lineItem?.requisition_line : null) ||
        lineItem?.item_id ||
        lineItem?.item ||
        ''
    ),
    quantity: lineItem?.entered_quantity ?? lineItem?.quantity ?? '',
    entered_uom_id:
      lineItem?.entered_uom_id != null
        ? String(lineItem.entered_uom_id)
        : lineItem?.entered_uom != null
          ? String(lineItem.entered_uom)
          : '',
    source_bin_id: String(lineItem?.source_bin_id || lineItem?.source_bin || ''),
    destination_bin_id: String(lineItem?.destination_bin_id || lineItem?.destination_bin || ''),
    batch_id: String(lineItem?.batch_id || lineItem?.batch || ''),
    remarks: String(lineItem?.remarks || ''),
  };
}
