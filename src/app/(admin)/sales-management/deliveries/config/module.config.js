import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { DELIVERIES_BASE_PATH } from '../../_shared/salesO2cApi';

export const DELIVERIES_CONFIG = defineModuleConfig(FEATURE_KEYS.DELIVERIES, {
  title: 'Deliveries',
  subName: 'Sales Management',
  modelName: 'Delivery',
  apiBasePath: DELIVERIES_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => row?.delivery_no || 'Delivery',
  bulkUpload: false,
  filterKeys: ['erp_sales_delivery_status'],
  headerActions: [HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.HISTORY],
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  detailsPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DISPATCH,
    PERMISSIONS.REVERSE,
    PERMISSIONS.CANCEL,
    PERMISSIONS.EXPORT,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search number, customer, order, vehicle, ticket…',
  emptyText: 'No Deliveries Found.',
  guideId: 'deliveries',
  detailGuideId: 'deliveries/detail',
});

export default DELIVERIES_CONFIG;
