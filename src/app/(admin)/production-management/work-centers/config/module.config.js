import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { WORK_CENTERS_BASE_PATH } from '@/components/production/productionApi';

export const WORK_CENTERS_CONFIG = defineModuleConfig(FEATURE_KEYS.WORK_CENTERS, {
  title: 'Work Centers',
  subName: 'Production Management',
  modelName: 'Work Center',
  apiBasePath: WORK_CENTERS_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => (row?.code ? `${row.code} — ${row.name}` : row?.name || 'Work Center'),
  bulkUpload: false,
  filterKeys: ['erp_prod_wc_kind', 'erp_prod_is_active'],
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
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search code, name…',
  emptyText: 'No Work Centers Found.',
  guideId: 'work-centers',
  detailGuideId: 'work-centers/detail',
});

export default WORK_CENTERS_CONFIG;
