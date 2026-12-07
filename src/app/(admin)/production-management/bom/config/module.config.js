import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { BOM_BASE_PATH } from '@/components/production/productionApi';

export const BOM_CONFIG = defineModuleConfig(FEATURE_KEYS.BOM, {
  title: 'Bills of Material',
  subName: 'Production Management',
  modelName: 'Bill of Material',
  signatoryModelName: 'billofmaterial',
  apiBasePath: BOM_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) =>
    row?.code ? `${row.code} v${row.version} — ${row.name}` : row?.name || 'BOM',
  bulkUpload: false,
  filterKeys: ['erp_prod_bom_status', 'erp_prod_bom_latest'],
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
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search code, name, item…',
  emptyText: 'No BOMs Found.',
  guideId: 'bom',
  detailGuideId: 'bom/detail',
});

export default BOM_CONFIG;
