import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { PRODUCTION_COSTING_BASE_PATH } from '@/components/production/productionApi';

export const PRODUCTION_COSTING_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PRODUCTION_COSTING,
  {
    title: 'Production Costing',
    subName: 'Production Management',
    modelName: 'Production Order',
    basePath: '/production-management/production-orders',
    apiBasePath: PRODUCTION_COSTING_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) => row?.order_no || 'Production Order',
    bulkUpload: false,
    filterKeys: ['erp_prod_costing_status'],
    headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search order no., item…',
    emptyText: 'No Completed Orders.',
    guideId: 'production-costing',
  }
);

export default PRODUCTION_COSTING_CONFIG;
