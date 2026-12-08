import { z } from 'zod';

export const GL_RECONCILIATION_CREATE_SCHEMA = z.object({
  company_id: z.string().trim().min(1, 'Company is required'),
  period_id: z.string().trim().min(1, 'Fiscal period is required'),
  as_of_date: z.string().optional().default(''),
  remarks: z.string().optional().default(''),
});

export const GL_RECON_ROUTE_LINE_SCHEMA = z
  .object({
    line_id: z.string().trim().min(1, 'Please pick the reconciling line to route'),
    document_type: z.enum(['STOCK_ADJUSTMENT', 'EXISTING_VOUCHER', 'JOURNAL_ENTRY']),
    warehouse_id: z.string().optional().default(''),
    cost_center_id: z.string().optional().default(''),
    notes: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (
      data.document_type === 'STOCK_ADJUSTMENT' &&
      !String(data.warehouse_id || '').trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['warehouse_id'],
        message: 'Warehouse is required to raise a Stock Adjustment',
      });
    }
  });

export const GL_RECON_REASON_SCHEMA = z.object({
  reason: z.string().trim().min(1, 'Reason is required'),
});

export const GL_RECON_OVERRIDE_SCHEMA = z.object({
  override_reason: z.string().trim().min(1, 'Override reason is required'),
});

export function getCreateReconDefaultValues() {
  return {
    company_id: '',
    period_id: '',
    as_of_date: '',
    remarks: '',
  };
}
