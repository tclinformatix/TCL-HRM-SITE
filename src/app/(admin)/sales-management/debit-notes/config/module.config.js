import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { DEBIT_NOTES_BASE_PATH } from '../../_shared/salesO2cApi';

export const DEBIT_NOTES_CONFIG = defineModuleConfig(FEATURE_KEYS.DEBIT_NOTES, {
  title: 'Debit Notes',
  subName: 'Sales Management',
  modelName: 'Debit Note',
  signatoryModelName: 'debitnote',
  apiBasePath: DEBIT_NOTES_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => row?.note_no || 'Debit Note',
  bulkUpload: false,
  filterKeys: ['erp_sales_debit_note_reason', 'erp_sales_note_status'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.HISTORY],
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  detailsPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.SUBMIT,
    PERMISSIONS.REVERSE,
    PERMISSIONS.CANCEL,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search number, customer, reference…',
  emptyText: 'No Debit Notes Found.',
  guideId: 'debit-notes',
  detailGuideId: 'debit-notes/detail',
});

export default DEBIT_NOTES_CONFIG;
