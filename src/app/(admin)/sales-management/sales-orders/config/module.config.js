import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { SALES_ORDERS_BASE_PATH } from '../../_shared/salesO2cApi';

export const SALES_ORDERS_CONFIG = defineModuleConfig(FEATURE_KEYS.SALES_ORDERS, {
  title: 'Sales Orders',
  subName: 'Sales Management',
  modelName: 'Sales Order',
  signatoryModelName: 'salesorder',
  apiBasePath: SALES_ORDERS_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => row?.order_no || 'Sales Order',
  bulkUpload: false,
  filterKeys: ['erp_sales_order_type', 'erp_sales_order_status'],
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
    PERMISSIONS.OVERRIDE_CREDIT,
    PERMISSIONS.HOLD,
    PERMISSIONS.CLOSE,
    PERMISSIONS.CANCEL,
    PERMISSIONS.EXPORT,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search number, customer, reference…',
  emptyText: 'No Sales Orders Found.',
  guideId: 'sales-orders',
  detailGuideId: 'sales-orders/detail',
});

export default SALES_ORDERS_CONFIG;
