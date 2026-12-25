import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { COMPARATIVE_STATEMENT_BASE_PATH } from '../utils/comparativeStatementApi';

export const COMPARATIVE_STATEMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.COMPARATIVE_STATEMENT,
  {
    title: 'Comparative Statement',
    subName: 'Procurement Management',
    modelName: 'Comparative Statement',
    apiBasePath: COMPARATIVE_STATEMENT_BASE_PATH,
    recordLabel: (row) => row?.comparison_no || 'Comparative Statement',
    defaultPageSize: 10,
    filterKeys: ['erp_proc_cs_rfq', 'erp_proc_cs_status', 'date_from', 'date_to'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [
      DETAILS_ACTIONS.SUBMIT,
      're_draft',
      DETAILS_ACTIONS.CANCEL,
      DETAILS_ACTIONS.EXPORT,
      DETAILS_ACTIONS.HISTORY,
    ],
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
      PERMISSIONS.SUBMIT,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REJECT,
      PERMISSIONS.CANCEL,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search by Comparison No, RFQ No, Status…',
    emptyText: 'No Comparative Statements found.',
    guideId: 'comparative-statement',
  }
);

export default COMPARATIVE_STATEMENT_CONFIG;
