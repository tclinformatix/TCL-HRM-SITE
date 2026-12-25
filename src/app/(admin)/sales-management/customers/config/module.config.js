import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import {
  CUSTOMERS_BASE_PATH,
  customerGroupsCrudApi,
} from '../utils/customerApi';

export const CUSTOMERS_CONFIG = defineModuleConfig(FEATURE_KEYS.CUSTOMERS, {
  title: 'Customers',
  subName: 'Sales Management',
  modelName: 'Customer',
  apiBasePath: CUSTOMERS_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) => row?.customer_name || 'Customer',
  bulkUpload: true,
  filterKeys: [
    'erp_sales_customer_type',
    'erp_sales_customer_group',
    'erp_sales_credit_hold',
    'erp_sales_is_active',
  ],
  filterLookups: {
    erp_sales_customer_group: (params) =>
      customerGroupsCrudApi.getDropdown(params),
  },
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
    'bulk-upload-excel',
    'bulk-upload-csv',
    'bulk-upload-json',
  ],
  detailsPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.UPDATE,
    PERMISSIONS.CREDIT_HOLD,
    PERMISSIONS.AUDIT_VIEW,
  ],
  searchPlaceholder: 'Search name, code, phone, BIN…',
  emptyText: 'No Customers Found.',
  guideId: 'customers',
  detailGuideId: 'customers/detail',
});

export default CUSTOMERS_CONFIG;
