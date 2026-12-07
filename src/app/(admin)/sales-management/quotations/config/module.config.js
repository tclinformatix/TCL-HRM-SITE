import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { QUOTATIONS_BASE_PATH } from '../../_shared/salesO2cApi';

export const QUOTATIONS_CONFIG = defineModuleConfig(FEATURE_KEYS.QUOTATIONS, {
  title: 'Quotations',
  subName: 'Sales Management',
  modelName: 'Quotation',
  signatoryModelName: 'quotation',
  apiBasePath: QUOTATIONS_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => row?.display_no || 'Quotation',
  bulkUpload: false,
  filterKeys: ['erp_sales_quotation_status'],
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
    PERMISSIONS.REVISE,
    PERMISSIONS.MARK_LOST,
    PERMISSIONS.CANCEL,
    PERMISSIONS.EXPORT,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search number, customer, reference…',
  emptyText: 'No Quotations Found.',
  guideId: 'quotations',
  detailGuideId: 'quotations/detail',
});

export default QUOTATIONS_CONFIG;
