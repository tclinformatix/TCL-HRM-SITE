import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { ROUTINGS_BASE_PATH } from '@/components/production/productionApi';

export const ROUTINGS_CONFIG = defineModuleConfig(FEATURE_KEYS.ROUTINGS, {
  title: 'Routings',
  subName: 'Production Management',
  modelName: 'Routing',
  apiBasePath: ROUTINGS_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => (row?.code ? `${row.code} — ${row.name}` : row?.name || 'Routing'),
  bulkUpload: false,
  filterKeys: ['erp_prod_is_active'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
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
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search code, name, item…',
  emptyText: 'No Routings Found.',
  guideId: 'routings',
  detailGuideId: 'routings/detail',
});

export default ROUTINGS_CONFIG;
