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

export const PAYMENT_STATUSES = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'RELEASED', label: 'Released' },
  { value: 'POSTED', label: 'Posted' },
  { value: 'REVERSED', label: 'Reversed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const PAYMENT_TYPES = [
  { value: 'VENDOR', label: 'Vendor Payment' },
  { value: 'EMPLOYEE', label: 'Employee Payment' },
  { value: 'TAX', label: 'Tax Payment' },
  { value: 'UTILITY', label: 'Utility Payment' },
  { value: 'PROJECT', label: 'Project Payment' },
  { value: 'MISC', label: 'Miscellaneous Payment' },
];

export const PAYMENT_METHODS = [
  { value: 'EFT', label: 'Electronic Funds Transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'CASH', label: 'Cash' },
  { value: 'RTGS', label: 'RTGS' },
  { value: 'BEFTN', label: 'BEFTN' },
  { value: 'WIRE', label: 'Wire Transfer' },
];

export const STATUS_COLORS = {
  DRAFT: 'secondary',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  RELEASED: 'primary',
  POSTED: 'success',
  REVERSED: 'dark',
  REJECTED: 'danger',
  CANCELLED: 'secondary',
};

export const PAYABLE_STATUS_COLORS = {
  OUTSTANDING: 'secondary',
  BILLED: 'warning',
  PARTIALLY_PAID: 'info',
  FULLY_PAID: 'success',
  REVERSED: 'dark',
};

export const paymentFormSchema = z
  .object({
    payment_type: z.string().min(1, 'Payment type is required'),
    payment_method: z.string().min(1, 'Payment method is required'),
    bank_account: z.string().min(1, 'Bank account is required.'),
    payment_date: z.string().min(1, 'Payment date is required'),
    supplier: z.string().optional().default(''),
    payee_employee: z.string().optional().default(''),
    cheque_book: z.string().optional().default(''),
    cheque_project: z.string().optional().default(''),
    amount: z.union([z.number(), z.string()]).transform((v) => Number(v || 0)),
    withheld_ait: z
      .union([z.number(), z.string()])
      .optional()
      .default(0)
      .transform((v) => Number(v || 0)),
  })
  .superRefine((data, ctx) => {
    if (data.payment_type === 'VENDOR' && !data.supplier) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a supplier for a vendor payment.',
        path: ['supplier'],
      });
    }
    if (data.payment_type === 'EMPLOYEE' && !data.payee_employee) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select the employee being paid.',
        path: ['payee_employee'],
      });
    }
    if (data.amount <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Payment amount must be greater than zero.',
        path: ['amount'],
      });
    }
    if (data.withheld_ait >= data.amount && data.amount > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Withheld AIT must be less than the payment amount.',
        path: ['withheld_ait'],
      });
    }
    if (data.payment_method === 'CHEQUE' && !data.cheque_book) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a cheque book to write the cheque on.',
        path: ['cheque_book'],
      });
    }
    if (data.payment_method === 'CHEQUE' && !data.cheque_project) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a project for the cheque.',
        path: ['cheque_project'],
      });
    }
  });

export const allowedActions = (payment) => {
  if (!payment) return [];
  const s = payment.status;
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
      key: 'release',
      label: 'Release',
      variant: 'info',
      icon: 'solar:hand-money-broken',
    });
    out.push({
      key: 'cancel',
      label: 'Cancel',
      variant: 'soft-secondary',
      icon: 'solar:close-circle-broken',
      needs: 'reason',
    });
  }
  if (s === 'RELEASED') {
    out.push({
      key: 'post',
      label: 'Post',
      variant: 'success',
      icon: 'solar:check-circle-broken',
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

export const getPaymentLifecycleModalProps = (api) => ({
  resolveTitle: (act) => `${act.label} payment ${act.payment.payment_no}`,
  resolveSubtitle: (act) =>
    `Amount ${fmt(act.payment.amount)} · ${act.payment.status_display || act.payment.status}`,
  resolveFields: (act) =>
    buildStandardLifecycleFields({
      needs: act.needs,
      actionLabel: act.label,
      entityLabel: 'payment',
      defaultDate: act.payment?.payment_date,
      reversalHelpText: 'Posts a mirror entry and unwinds the AP settlement.',
      reasonRequired: false,
    }),
  onSubmit: async (act, values) => {
    if (act.key === 'cancel') {
      await api.payments.cancel(act.payment.id, values.reason);
    } else if (act.key === 'reverse') {
      await api.payments.reverse(act.payment.id, {
        reversal_date: values.reversal_date,
        reason: values.reason,
      });
    }
  },
});
