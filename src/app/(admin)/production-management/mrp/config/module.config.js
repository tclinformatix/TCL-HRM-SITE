import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { PRODUCTION_MRP_BASE_PATH } from '@/components/production/productionApi';

export const MRP_CONFIG = defineModuleConfig(FEATURE_KEYS.PRODUCTION_MRP, {
  title: 'Material Requirements Planning',
  subName: 'Production Management',
  modelName: 'MRP Run',
  basePath: '/production-management/mrp',
  apiBasePath: PRODUCTION_MRP_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => row?.run_no || 'MRP Run',
  bulkUpload: false,
  filterKeys: ['erp_prod_mrp_status'],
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
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  createLabel: 'Run MRP',
  searchPlaceholder: 'Search run no.…',
  emptyText: 'No MRP Runs Yet.',
  guideId: 'production-mrp',
  detailGuideId: 'production-mrp/detail',
});

export default MRP_CONFIG;
