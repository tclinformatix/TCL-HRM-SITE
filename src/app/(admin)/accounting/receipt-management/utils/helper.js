import { z } from 'zod';
import { formatAmount } from '@/utils/numberFormatter';
import { buildStandardLifecycleFields } from '@/components/modals/LifecycleActionModal';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const toArray = unwrapUtilsList;

export const fmt = (v) => formatAmount(v);

export const toOpt = (arr, getValue, getLabel) =>
  unwrapUtilsList(arr).map((i) => ({ value: getValue(i), label: getLabel(i) }));

export const parsePagination = (data) => {
  const p = data?.pagination || {};
  return {
    currentPage: p.current_page ?? data?.current_page ?? 1,
    totalPage: p.total_pages ?? data?.total_pages ?? 1,
    totalRecords: p.total_count ?? data?.count ?? 0,
  };
};

export const RECEIPT_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'REVERSED', label: 'Reversed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const RECEIPT_TYPES = [
  { value: 'CUSTOMER', label: 'Customer Collection' },
  { value: 'ADVANCE', label: 'Advance Collection' },
  { value: 'SECURITY_DEPOSIT', label: 'Security Deposit' },
  { value: 'REFUND', label: 'Refund Receipt' },
];

export const RECEIPT_METHODS = [
  { value: 'EFT', label: 'Electronic Funds Transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'CASH', label: 'Cash' },
  { value: 'RTGS', label: 'RTGS' },
  { value: 'BEFTN', label: 'BEFTN' },
];

export const STATUS_COLORS = {
  DRAFT: 'secondary',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  POSTED: 'success',
  REVERSED: 'dark',
  REJECTED: 'danger',
  CANCELLED: 'secondary',
};

export const receiptFormSchema = z
  .object({
    receipt_type: z.string().min(1, 'Receipt type is required'),
    receipt_method: z.string().min(1, 'Receipt method is required'),
    bank_account: z.string().min(1, 'Bank account is required.'),
    receipt_date: z.string().min(1, 'Receipt date is required'),
    incoming_cheque: z.string().optional().default(''),
    amount: z.union([z.number(), z.string()]).transform((v) => Number(v || 0)),
    allocations: z
      .array(
        z.object({
          reference: z.string().optional().default(''),
          allocated_amount: z
            .union([z.number(), z.string()])
            .transform((v) => Number(v || 0)),
        })
      )
      .optional()
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (data.amount <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Receipt amount must be greater than zero.',
        path: ['amount'],
      });
    }
    if (data.receipt_method === 'CHEQUE' && !data.incoming_cheque) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a cheque for a cheque receipt.',
        path: ['incoming_cheque'],
      });
    }
    const allocTotal = (data.allocations || []).reduce(
      (sum, a) => sum + (Number(a.allocated_amount) || 0),
      0
    );
    if (allocTotal > data.amount + 1e-9) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Allocations exceed the receipt amount.',
        path: ['allocations'],
      });
    }
  });

export const allowedActions = (receipt) => {
  if (!receipt) return [];
  const s = receipt.status;
  const out = [];
  if (s === 'DRAFT') {
    out.push({
      key: 'submit',
      label: 'Submit',
      variant: 'primary',
      icon: 'solar:arrow-right-up-broken',
    });
    out.push({
      key: 'cancel',
      label: 'Cancel',
      variant: 'soft-secondary',
      icon: 'solar:close-circle-broken',
      needs: 'reason',
    });
  }
  if (s === 'SUBMITTED') {
    const underChain = Boolean(receipt.signatory_details && receipt.signatory_details['1']);
    if (!underChain) {
      if (!receipt.is_submitter) {
        out.push({
          key: 'approve',
          label: 'Approve',
          variant: 'info',
          icon: 'solar:check-read-broken',
        });
      }
      out.push({
        key: 'reject',
        label: 'Reject',
        variant: 'soft-danger',
        icon: 'solar:close-circle-broken',
        needs: 'reject',
      });
    }
    out.push({
      key: 'cancel',
      label: 'Cancel',
      variant: 'soft-secondary',
      icon: 'solar:close-circle-broken',
      needs: 'reason',
    });
  }
  if (s === 'APPROVED') {
    out.push({
      key: 'post',
      label: 'Post',
      variant: 'success',
      icon: 'solar:check-circle-broken',
    });
    out.push({
      key: 'reject',
      label: 'Reject',
      variant: 'soft-danger',
      icon: 'solar:close-circle-broken',
      needs: 'reject',
    });
    out.push({
      key: 'cancel',
      label: 'Cancel',
      variant: 'soft-secondary',
      icon: 'solar:close-circle-broken',
      needs: 'reason',
    });
  }
  if (s === 'POSTED') {
    out.push({
      key: 'reverse',
      label: 'Reverse',
      variant: 'soft-danger',
      icon: 'solar:undo-left-round-broken',
      needs: 'reverse',
    });
  }
  return out;
};

export const getReceiptLifecycleModalProps = (api) => ({
  resolveTitle: (act) => `${act.label} receipt ${act.receipt.receipt_no}`,
  resolveSubtitle: (act) =>
    `Amount ${fmt(act.receipt.amount)} · ${act.receipt.status_display || act.receipt.status}`,
  resolveFields: (act) =>
    buildStandardLifecycleFields({
      needs: act.needs,
      actionLabel: act.label,
      entityLabel: 'receipt',
      defaultDate: act.receipt?.receipt_date,
      reversalHelpText: 'Posts a mirror entry and unwinds the AR collection.',
      reasonRequired: act.needs === 'reject',
    }),
  onSubmit: async (act, values) => {
    if (act.key === 'cancel') {
      await api.receipts.cancel(act.receipt.id, values.reason);
    } else if (act.key === 'reject') {
      await api.receipts.reject(act.receipt.id, values.reason);
    } else if (act.key === 'reverse') {
      await api.receipts.reverse(act.receipt.id, {
        reversal_date: values.reversal_date,
        reason: values.reason,
      });
    }
  },
});
