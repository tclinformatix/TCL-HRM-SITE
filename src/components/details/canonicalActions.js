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
    label: 'Submit for Approval',
    statusFallback: (s) => !s || String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Submit for Approval',
      message: 'Are you sure you want to submit this record for approval?',
      confirmLabel: 'Submit',
      variant: 'success',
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
  },

  edit: {
    key: 'edit',
    permission: 'update',
    recordKey: 'can_edit',
    placement: 'primary',
    variant: 'warning',
    icon: 'solar:pen-2-broken',
    label: 'Edit',
    statusFallback: (s) => !s || ['DRAFT', 'PENDING'].includes(String(s).toUpperCase()),
  },

  // ─── 2. DROPDOWN ACTIONS (Rendered Inside "Actions ▾" Menu) ───────────────────
  cancel: {
    key: 'cancel',
    permission: 'cancel',
    apiMethod: 'cancel',
    recordKey: 'can_cancel',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    label: 'Cancel Request',
    statusFallback: (s) => ['DRAFT', 'PENDING', 'SUBMITTED'].includes(String(s).toUpperCase()),
    requiresReason: true,
  },

  reverse: {
    key: 'reverse',
    permission: 'reverse',
    apiMethod: 'reverse',
    recordKey: 'can_reverse',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:restart-broken',
    label: 'Reverse Record',
    statusFallback: (s) => String(s).toUpperCase() === 'APPROVED',
    requiresReason: true,
  },

  delete: {
    key: 'delete',
    permission: 'delete',
    apiMethod: 'delete',
    recordKey: 'can_delete',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    label: 'Delete Record',
    statusFallback: (s) => String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Delete Record',
      message: 'Are you sure you want to delete this record? This action cannot be undone.',
      confirmLabel: 'Delete',
      variant: 'danger',
    },
  },

  history: {
    key: 'history',
    permission: 'auditView',
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:history-broken',
    label: 'Audit History',
    statusFallback: () => true,
  },

  exportPdf: {
    key: 'exportPdf',
    permission: 'view',
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-download-broken',
    label: 'Download Letter / PDF',
    statusFallback: () => true,
  },
};

export default CANONICAL_ACTIONS;
