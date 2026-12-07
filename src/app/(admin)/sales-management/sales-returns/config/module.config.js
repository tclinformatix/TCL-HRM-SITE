import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { SALES_RETURNS_BASE_PATH } from '../../_shared/salesO2cApi';

export const SALES_RETURNS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALES_RETURNS,
  {
    title: 'Sales Returns',
    subName: 'Sales Management',
    modelName: 'Sales Return',
    apiBasePath: SALES_RETURNS_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) => row?.return_no || 'Sales Return',
    bulkUpload: false,
    filterKeys: ['erp_sales_return_status'],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    detailsActions: [DETAILS_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.DELETE,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REVERSE,
      PERMISSIONS.CANCEL,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search return, customer, delivery, invoice…',
    emptyText: 'No Sales Returns Found.',
    guideId: 'sales-returns',
    detailGuideId: 'sales-returns/detail',
  }
);

export default SALES_RETURNS_CONFIG;
