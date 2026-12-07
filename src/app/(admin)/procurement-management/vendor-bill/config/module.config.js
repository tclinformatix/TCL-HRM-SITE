import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { VENDOR_BILL_BASE_PATH, vendorBillApi } from '../utils/vendorBillApi';
import { isEditable } from '../utils/helper';

export const VENDOR_BILL_CONFIG = defineModuleConfig(FEATURE_KEYS.VENDOR_BILL, {
  title: 'Vendor Bills',
  subName: 'Procurement Management',
  modelName: 'Vendor Bill',
  idParam: 'billId',
  companyParamKey: 'company_id',
  apiBasePath: VENDOR_BILL_BASE_PATH,
  recordLabel: (row) => row?.bill_no || 'Vendor Bill',
  defaultPageSize: 10,
  filterKeys: [
    'erp_proc_vb_status',
    'erp_proc_vb_match_status',
    'erp_proc_vb_supplier',
    'date_from',
    'date_to',
  ],
  filterLookups: {
    erp_proc_vb_supplier: (params) => vendorBillApi.lookups.suppliers(params),
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [
    LIST_ACTIONS.VIEW,
    { key: LIST_ACTIONS.EDIT, visibleWhen: isEditable },
    LIST_ACTIONS.HISTORY,
  ],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.SUBMIT,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  detailsPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.UPDATE,
    PERMISSIONS.SUBMIT,
    PERMISSIONS.REJECT,
    PERMISSIONS.REVERSE,
    PERMISSIONS.HOLD,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ],
  searchPlaceholder: 'Search by Bill No, Invoice No, PO No…',
  emptyText: 'No Vendor Bills found.',
  guideId: 'vendor-bill',
  detailGuideId: 'vendor-bill/detail',
});

export default VENDOR_BILL_CONFIG;
