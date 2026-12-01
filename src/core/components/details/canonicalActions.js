import { DETAILS_ACTIONS, PERMISSIONS } from '../../constants/actions';

/**
 * Canonical Action Catalog
 * Standard registry for actions across ERP details pages with default placement,
 * icons, variants, permissions, and status fallback rules.
 * Uses master DETAILS_ACTIONS and PERMISSIONS registries to ensure 100% DRY compliance.
 */
export const CANONICAL_ACTIONS = {
  // ─── 1. PRIMARY ACTIONS (Rendered Outside by Default) ────────────────────────
  [DETAILS_ACTIONS.SUBMIT]: {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submit',
    recordKey: 'can_submit',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    label: 'Submit',
    statusFallback: (s) => !s || String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Submit Record',
      message: 'Are you sure you want to submit this record for approval?',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },

  [DETAILS_ACTIONS.APPROVE]: {
    key: DETAILS_ACTIONS.APPROVE,
    permission: PERMISSIONS.APPROVE,
    apiMethod: 'approve',
    recordKey: 'can_approve',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:shield-check-bold',
    label: 'Approve',
    statusFallback: (s) => String(s).toUpperCase() === 'PENDING' || String(s).toUpperCase() === 'SUBMITTED',
    confirm: {
      title: 'Approve Record',
      message: 'Are you sure you want to approve this request?',
      confirmLabel: 'Approve',
      variant: 'success',
      icon: 'solar:shield-check-bold',
      irreversible: false,
    },
  },

  [DETAILS_ACTIONS.REJECT]: {
    key: DETAILS_ACTIONS.REJECT,
    permission: PERMISSIONS.REJECT,
    apiMethod: 'reject',
    recordKey: 'can_reject',
    placement: 'primary',
    variant: 'outline-danger',
    icon: 'solar:close-circle-broken',
    label: 'Reject',
    statusFallback: (s) => String(s).toUpperCase() === 'PENDING' || String(s).toUpperCase() === 'SUBMITTED',
    requiresReason: true,
    confirm: {
      title: 'Reject Record',
      message: 'Are you sure you want to reject this request?',
      confirmLabel: 'Reject',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      irreversible: true,
    },
  },

  [DETAILS_ACTIONS.MARK_AS_PAID]: {
    key: DETAILS_ACTIONS.MARK_AS_PAID,
    permission: PERMISSIONS.MARK_AS_PAID,
    apiMethod: 'markAsPaid',
    recordKey: 'can_mark_as_paid',
    placement: 'primary',
    variant: 'soft-success',
    icon: 'solar:wallet-money-broken',
    label: 'Mark as Paid',
    statusFallback: (s) => String(s).toUpperCase() === 'APPROVED',
    confirm: {
      title: 'Mark Record as Paid',
      message: 'Are you sure you want to mark this record as Paid?',
      confirmLabel: 'Mark as Paid',
      variant: 'success',
      icon: 'solar:wallet-money-broken',
      irreversible: false,
    },
  },

  markAsPaid: {
    key: DETAILS_ACTIONS.MARK_AS_PAID,
    permission: PERMISSIONS.MARK_AS_PAID,
    apiMethod: 'markAsPaid',
    recordKey: 'can_mark_as_paid',
    placement: 'primary',
    variant: 'soft-success',
    icon: 'solar:wallet-money-broken',
    label: 'Mark as Paid',
    statusFallback: (s) => String(s).toUpperCase() === 'APPROVED',
    confirm: {
      title: 'Mark Record as Paid',
      message: 'Are you sure you want to mark this record as Paid?',
      confirmLabel: 'Mark as Paid',
      variant: 'success',
      icon: 'solar:wallet-money-broken',
      irreversible: false,
    },
  },

  [DETAILS_ACTIONS.FINALIZE]: {
    key: DETAILS_ACTIONS.FINALIZE,
    permission: PERMISSIONS.FINALIZE,
    apiMethod: 'finalize',
    recordKey: 'can_finalize',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:verified-check-broken',
    label: 'Finalize',
    statusFallback: (s) => String(s).toUpperCase() === 'SUBMITTED',
    confirm: {
      title: 'Finalize Record',
      message:
        'Are you sure you want to finalize this record? Finalized records are locked and cannot be edited.',
      confirmLabel: 'Finalize',
      variant: 'success',
      icon: 'solar:verified-check-broken',
      irreversible: true,
    },
  },

  // ─── 2. DROPDOWN ACTIONS (Rendered Inside "Actions ▾" Menu) ───────────────────
  [DETAILS_ACTIONS.EDIT]: {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    recordKey: 'can_edit',
    placement: 'dropdown',
    variant: 'warning',
    icon: 'solar:pen-2-broken',
    label: 'Edit Record',
    statusFallback: (s) => !s || ['DRAFT', 'PENDING'].includes(String(s).toUpperCase()),
  },

  [DETAILS_ACTIONS.CANCEL]: {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    apiMethod: 'cancel',
    recordKey: 'can_cancel',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    label: 'Cancel',
    statusFallback: (s) => ['DRAFT', 'PENDING', 'SUBMITTED'].includes(String(s).toUpperCase()),
    requiresReason: true,
    confirm: {
      title: 'Cancel Record',
      message: 'Are you sure you want to cancel this record? This action cannot be undone.',
      confirmLabel: 'Cancel',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      irreversible: true,
    },
  },

  [DETAILS_ACTIONS.REVERSE]: {
    key: DETAILS_ACTIONS.REVERSE,
    permission: PERMISSIONS.REVERSE,
    apiMethod: 'reverse',
    recordKey: 'can_reverse',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:restart-broken',
    label: 'Reverse',
    statusFallback: (s) => String(s).toUpperCase() === 'APPROVED',
    requiresReason: true,
    confirm: {
      title: 'Reverse Record',
      message: 'Are you sure you want to reverse this approved record?',
      confirmLabel: 'Reverse',
      variant: 'danger',
      icon: 'solar:restart-broken',
      irreversible: true,
    },
  },

  [DETAILS_ACTIONS.DELETE]: {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    apiMethod: 'delete',
    recordKey: 'can_delete',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    label: 'Delete Record',
    statusFallback: (s) => !s || String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Delete Record',
      message: 'Are you sure you want to delete this record? This action cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },

  [DETAILS_ACTIONS.HISTORY]: {
    key: DETAILS_ACTIONS.HISTORY,
    permission: PERMISSIONS.AUDIT_VIEW,
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:history-broken',
    label: 'Record Audit History',
    statusFallback: () => true,
  },

  [DETAILS_ACTIONS.EXPORT]: {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-download-broken',
    label: 'Download PDF',
    statusFallback: () => true,
  },

  [DETAILS_ACTIONS.EXCEL_EXPORT]: {
    key: DETAILS_ACTIONS.EXCEL_EXPORT,
    permission: PERMISSIONS.EXCEL_EXPORT,
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-download-broken',
    label: 'Download Excel',
    statusFallback: () => true,
  },
};

export default CANONICAL_ACTIONS;
