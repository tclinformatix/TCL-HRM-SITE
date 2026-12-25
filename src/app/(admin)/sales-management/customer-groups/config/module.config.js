import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { CUSTOMER_GROUPS_BASE_PATH } from '../../customers/utils/customerApi';

export const CUSTOMER_GROUPS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.CUSTOMER_GROUPS,
  {
    title: 'Customer Groups',
    subName: 'Sales Management',
    modelName: 'Customer Group',
    apiBasePath: CUSTOMER_GROUPS_BASE_PATH,
    companyParamKey: 'company',
    hasDetailsPage: false,
    defaultPageSize: 20,
    recordLabel: (row) => row?.name || 'Customer Group',
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search by group code or name…',
    emptyText: 'No Customer Groups Found.',
    guideId: 'customer-groups',
  }
);

export default CUSTOMER_GROUPS_CONFIG;
