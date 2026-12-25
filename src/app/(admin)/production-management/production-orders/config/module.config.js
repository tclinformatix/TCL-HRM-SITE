import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { PRODUCTION_ORDERS_BASE_PATH } from '@/components/production/productionApi';

export const PRODUCTION_ORDERS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PRODUCTION_ORDERS,
  {
    title: 'Production Orders',
    subName: 'Production Management',
    modelName: 'Production Order',
    signatoryModelName: 'productionorder',
    apiBasePath: PRODUCTION_ORDERS_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) => row?.order_no || 'Production Order',
    bulkUpload: false,
    filterKeys: ['erp_prod_order_status', 'erp_prod_order_source'],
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
      PERMISSIONS.RELEASE,
      PERMISSIONS.COMPLETE,
      PERMISSIONS.CANCEL,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search order no., item…',
    emptyText: 'No Production Orders Found.',
    guideId: 'production-orders',
    detailGuideId: 'production-orders/detail',
  }
);

export default PRODUCTION_ORDERS_CONFIG;
