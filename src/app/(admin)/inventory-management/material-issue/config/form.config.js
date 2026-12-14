import { z } from 'zod';

export const MATERIAL_ISSUE_FREEFORM_SCHEMA = z.object({
  company: z.string().optional().default(''),
  project_code: z.string().trim().min(1, 'Project is required'),
  warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
  cost_center_id: z.string().optional().default(''),
  requisition_id: z.string().optional().default(''),
  issue_date: z.string().trim().min(1, 'Issue Date is required'),
  purpose: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const MATERIAL_ISSUE_REQ_SCHEMA = z.object({
  company: z.string().optional().default(''),
  project_code: z.string().trim().min(1, 'Project is required'),
  requisition_id: z.string().trim().min(1, 'Requisition is required'),
  issue_date: z.string().trim().min(1, 'Issue Date is required'),
  purpose: z.string().optional().default(''),
});

export const MATERIAL_ISSUE_GRN_SCHEMA = z.object({
  company: z.string().optional().default(''),
  grn_id: z.string().trim().min(1, 'Goods Receipt Note (GRN) is required'),
  issue_date: z.string().trim().min(1, 'Issue Date is required'),
  project_code: z.string().optional().default(''),
  cost_center_id: z.string().optional().default(''),
  purpose: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
  lines: z.array(z.any()).optional().default([]),
});

export const MATERIAL_ISSUE_HEADER_EDIT_SCHEMA = z.object({
  project_code: z.string().optional().default(''),
  warehouse_id: z.string().trim().min(1, 'Warehouse is required'),
  cost_center_id: z.string().optional().default(''),
  requisition_id: z.string().optional().default(''),
  issue_date: z.string().trim().min(1, 'Issue Date is required'),
  purpose: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const MATERIAL_ISSUE_LINE_SCHEMA = z.object({
  item_id: z.string().trim().min(1, 'Item is required'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity is required' })
    .positive('Quantity must be greater than 0'),
  entered_uom_id: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === null || v === '' ? '' : String(v))),
  bin_id: z.string().optional().default(''),
  batch_id: z.string().optional().default(''),
  serial_numbers_text: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const MATERIAL_ISSUE_REVERSE_SCHEMA = z.object({
  reversal_reason: z.string().trim().min(1, 'Reversal reason is required'),
});
