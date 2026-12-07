import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { PAYMENT_TERMS_BASE_PATH } from '../../customers/utils/customerApi';

export const PAYMENT_TERMS_CONFIG = defineModuleConfig(
  FEATURE_KEYS.PAYMENT_TERMS,
  {
    title: 'Payment Terms',
    subName: 'Sales Management',
    modelName: 'Payment Term',
    apiBasePath: PAYMENT_TERMS_BASE_PATH,
    companyParamKey: 'company',
    hasDetailsPage: false,
    defaultPageSize: 20,
    recordLabel: (row) => row?.name || 'Payment Term',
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
    searchPlaceholder: 'Search by term code or name…',
    emptyText: 'No Payment Terms Found.',
    guideId: 'payment-terms',
  }
);

export default PAYMENT_TERMS_CONFIG;
