/**
 * Master Actions & Permissions Constants Registry
 *
 * Single source of truth for all action tokens and RBAC permission keys
 * across listing pages, details pages, headers, and tables.
 * Eliminates raw string literals and prevents typos and regressions.
 */

// ─── 1. RBAC Permission Tokens ───────────────────────────────────────────────
export const PERMISSIONS = Object.freeze({
  VIEW: 'view',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  AUDIT_VIEW: 'audit-view',
  AUDIT_VIEW_MODEL: 'audit-view-model',
  SUBMIT: 'submit',
  APPROVE: 'approve',
  REJECT: 'reject',
  CANCEL: 'cancel',
  REVERSE: 'reverse',
  EXPORT: 'export',
  EXCEL_EXPORT: 'excel_export',
  EXPORT_JSON: 'export-json',
  DISBURSE: 'disburse',
  PUBLISH: 'publish',
  MARK_AS_PAID: 'mark-as-paid',
  FINALIZE: 'finalize',
  // ERP document lifecycle verbs
  POST: 'post',
  RELEASE: 'release',
  RESUBMIT: 'resubmit',
  REOPEN: 'reopen',
  REVISE: 'revise',
  ARCHIVE: 'archive',
  HOLD: 'hold',
  CREDIT_HOLD: 'credit-hold',
  MARK_LOST: 'mark-lost',
  OVERRIDE_CREDIT: 'override-credit',
  CLOSE: 'close',
  DISPATCH: 'dispatch',
  COMPLETE: 'complete',
  QC: 'qc',
  CERTIFY: 'certify',
  VERIFY: 'verify',
  ALLOCATE: 'allocate',
  GENERATE: 'generate',
  IMPORT: 'import',
  OVERRIDE: 'override',
  ACCOUNT_CODE_EDIT: 'account-code-edit',
  CERTIFICATE: 'certificate',
  POST_CERTIFICATE: 'post-certificate',
  REVERSE_CERTIFICATE: 'reverse-certificate',
  CANCEL_CERTIFICATE: 'cancel-certificate',
  BULK_UPLOAD: 'bulk_upload',
  BULK_UPLOAD_EXCEL: 'bulkUploadExcel',
  BULK_UPLOAD_CSV: 'bulkUploadCsv',
  BULK_UPLOAD_JSON: 'bulkUploadJson',
  BULK_SUBMIT: 'bulkSubmit',
});

// ─── 2. Crud Header Actions (Top-Level Page Toolbar) ─────────────────────────
export const HEADER_ACTIONS = Object.freeze({
  CREATE: 'create',
  MODEL_HISTORY: 'modelHistory',
  EXPORT: 'export',
  EXCEL_EXPORT: 'excel_export',
  BULK_UPLOAD: 'bulk_upload',
  BULK_SUBMIT: 'bulk_submit',
});

// ─── 3. List Row Actions (SmartTableSection Table Rows) ───────────────────────
export const LIST_ACTIONS = Object.freeze({
  VIEW: 'view',
  EDIT: 'edit',
  DELETE: 'delete',
  HISTORY: 'history',
  CLONE: 'clone',
});

// ─── 4. Details Page Actions (CrudDetailsPage Header & Menus) ────────────────
export const DETAILS_ACTIONS = Object.freeze({
  // Dropdown / Standard CRUD
  EDIT: 'edit',
  DELETE: 'delete',
  HISTORY: 'history',

  // Primary Workflow
  SUBMIT: 'submit',
  APPROVE: 'approve',
  REJECT: 'reject',
  MARK_AS_PAID: 'mark_as_paid',
  DISBURSE: 'disburse',
  PUBLISH: 'publish',
  FINALIZE: 'finalize',
  POST: 'post',
  RELEASE: 'release',
  RESUBMIT: 'resubmit',

  // Secondary Workflow
  CANCEL: 'cancel',
  REVERSE: 'reverse',
  REOPEN: 'reopen',
  REVISE: 'revise',
  ARCHIVE: 'archive',

  // Exports ('export' for PDF export, 'excel_export' for Excel export)
  EXPORT: 'export',
  EXCEL_EXPORT: 'excel_export',
  EXPORT_PDF: 'export',
});

// ─── Unified Namespace ───────────────────────────────────────────────────────
export const ACTIONS = Object.freeze({
  PERMISSIONS,
  HEADER: HEADER_ACTIONS,
  LIST: LIST_ACTIONS,
  DETAILS: DETAILS_ACTIONS,
});

export default ACTIONS;
