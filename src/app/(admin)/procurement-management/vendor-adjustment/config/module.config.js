import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import {
  VENDOR_ADJUSTMENT_BASE_PATH,
  vendorAdjustmentApi,
} from '../utils/vendorAdjustmentApi';

export const VENDOR_ADJUSTMENT_CONFIG = defineModuleConfig(
  FEATURE_KEYS.VENDOR_ADJUSTMENT,
  {
    title: 'Vendor Adjustments',
    subName: 'Procurement Management',
    modelName: 'Vendor Adjustment',
    idParam: 'adjustmentId',
    companyParamKey: 'company',
    apiBasePath: VENDOR_ADJUSTMENT_BASE_PATH,
    recordLabel: (row) => row?.adjustment_no || 'Vendor Adjustment',
    defaultPageSize: 20,
    filterKeys: [
      'erp_proc_va_status',
      'erp_proc_va_supplier',
      'date_from',
      'date_to',
    ],
    filterLookups: {
      erp_proc_va_supplier: (params) =>
        vendorAdjustmentApi.lookups.suppliers(params),
    },
    headerActions: [HEADER_ACTIONS.CREATE],
    listActions: [
      LIST_ACTIONS.VIEW,
      {
        key: LIST_ACTIONS.EDIT,
        label: 'Edit Draft',
        permission: PERMISSIONS.CREATE,
        visibleWhen: (row) => String(row?.status || '').toUpperCase() === 'DRAFT',
      },
      LIST_ACTIONS.HISTORY,
    ],
    detailsActions: [
      {
        key: DETAILS_ACTIONS.EDIT,
        permission: PERMISSIONS.CREATE,
        placement: 'dropdown',
        variant: 'warning',
        icon: 'solar:pen-broken',
        label: 'Edit',
        statusFallback: (s) => String(s || '').toUpperCase() === 'DRAFT',
      },
      {
        key: DETAILS_ACTIONS.POST,
        permission: PERMISSIONS.POST,
        apiMethod: 'post',
        placement: 'primary',
        variant: 'success',
        icon: 'solar:check-circle-broken',
        label: 'Post',
        statusFallback: (s) => String(s || '').toUpperCase() === 'APPROVED',
        confirm: {
          title: 'Post Vendor Adjustment',
          message:
            'Post this adjustment to the general ledger? It settles the bills from the advances and cannot be edited afterwards.',
          confirmLabel: 'Post',
          variant: 'success',
          icon: 'solar:check-circle-broken',
          irreversible: true,
        },
      },
      DETAILS_ACTIONS.HISTORY,
    ],
    listPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.AUDIT_VIEW,
    ],
    detailsPermissions: [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.SUBMIT,
      PERMISSIONS.APPROVE,
      PERMISSIONS.REJECT,
      PERMISSIONS.CANCEL,
      PERMISSIONS.POST,
      PERMISSIONS.REVERSE,
      PERMISSIONS.AUDIT_VIEW,
    ],
    searchPlaceholder: 'Search by Adjustment No, Supplier…',
    emptyText: 'No Vendor Adjustments found.',
    guideId: 'vendor-adjustment',
    detailGuideId: 'vendor-adjustment/detail',
  }
);

export default VENDOR_ADJUSTMENT_CONFIG;
