import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { PRODUCTION_OVERHEAD_BASE_PATH } from '@/components/production/productionApi';

export const OVERHEAD_TRUE_UP_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PRODUCTION_OVERHEAD,
  {
    title: 'Overhead True-up',
    subName: 'Production Management',
    modelName: 'Overhead True-up',
    signatoryModelName: 'overheadtrueuprun',
    apiBasePath: PRODUCTION_OVERHEAD_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) => row?.run_no || 'Overhead True-up',
    bulkUpload: false,
    filterKeys: ['erp_prod_true_up_status'],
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
      PERMISSIONS.UPDATE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.CANCEL,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search run no., period…',
    emptyText: 'No True-up Runs.',
    guideId: 'production-overhead',
    detailGuideId: 'production-overhead/detail',
  }
);

export default OVERHEAD_TRUE_UP_CONFIG;
