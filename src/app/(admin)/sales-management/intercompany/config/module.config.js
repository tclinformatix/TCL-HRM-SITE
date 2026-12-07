import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { INTERCOMPANY_BASE_PATH } from '../utils/intercompanyApi';

export const INTERCOMPANY_CONFIG = defineModuleConfig(
  FEATURE_KEYS.INTERCOMPANY,
  {
    title: 'Inter-company',
    subName: 'Sales Management',
    modelName: 'Inter-company Relation',
    apiBasePath: INTERCOMPANY_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) =>
      row?.seller_name && row?.buyer_name
        ? `${row.seller_name} → ${row.buyer_name}`
        : 'Inter-company Relation',
    bulkUpload: false,
    filterKeys: [],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [
      LIST_ACTIONS.VIEW,
      LIST_ACTIONS.EDIT,
      LIST_ACTIONS.HISTORY,
    ],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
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
    searchPlaceholder: 'Search selling or buying company…',
    emptyText: 'No Inter-company Relations Found.',
    guideId: 'intercompany',
    detailGuideId: 'intercompany/detail',
  }
);

export default INTERCOMPANY_CONFIG;
