/**
 * Canonical Action Catalog
 * Standard registry for actions across ERP details pages with default placement,
 * icons, variants, permissions, and fallback status rules.
 */

export const CANONICAL_ACTIONS = {
  // ─── 1. PRIMARY ACTIONS (Rendered Outside by Default) ────────────────────────
  submit: {
    key: 'submit',
    permission: 'submit',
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

  approve: {
    key: 'approve',
    permission: 'approve',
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

  reject: {
    key: 'reject',
    permission: 'reject',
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

  // ─── 2. DROPDOWN ACTIONS (Rendered Inside "Actions ▾" Menu) ───────────────────
  edit: {
    key: 'edit',
    permission: 'update',
    recordKey: 'can_edit',
    placement: 'dropdown',
    variant: 'warning',
    icon: 'solar:pen-2-broken',
    label: 'Edit',
    statusFallback: (s) => !s || ['DRAFT', 'PENDING'].includes(String(s).toUpperCase()),
  },

  cancel: {
    key: 'cancel',
    permission: 'cancel',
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

  reverse: {
    key: 'reverse',
    permission: 'reverse',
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

  delete: {
    key: 'delete',
    permission: 'delete',
    apiMethod: 'delete',
    recordKey: 'can_delete',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    label: 'Delete',
    statusFallback: (s) => String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Delete Record',
      message: 'Are you sure you want to delete this record? This action cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
      icon: 'solar:trash-bin-trash-broken',
      irreversible: true,
    },
  },

  history: {
    key: 'history',
    permission: 'auditView',
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:history-broken',
    label: 'Feature Record History',
    statusFallback: () => true,
  },

  exportPdf: {
    key: 'exportPdf',
    permission: 'view',
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-download-broken',
    label: 'Download PDF',
    statusFallback: () => true,
  },
};

export default CANONICAL_ACTIONS;
