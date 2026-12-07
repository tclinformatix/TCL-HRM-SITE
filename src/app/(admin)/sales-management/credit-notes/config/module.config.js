import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { CREDIT_NOTES_BASE_PATH } from '../../_shared/salesO2cApi';

export const CREDIT_NOTES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CREDIT_NOTES,
  {
    title: 'Credit Notes',
    subName: 'Sales Management',
    modelName: 'Credit Note',
    signatoryModelName: 'creditnote',
    apiBasePath: CREDIT_NOTES_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) => row?.note_no || 'Credit Note',
    bulkUpload: false,
    filterKeys: ['erp_sales_credit_note_reason', 'erp_sales_note_status'],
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
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search number, customer, reference…',
    emptyText: 'No Credit Notes Found.',
    guideId: 'credit-notes',
    detailGuideId: 'credit-notes/detail',
  }
);

export default CREDIT_NOTES_CONFIG;
