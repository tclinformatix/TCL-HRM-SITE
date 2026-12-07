import {
  FEATURE_KEYS,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
  defineModuleConfig,
} from '@/core';
import { SALES_INVOICES_BASE_PATH } from '../../_shared/salesO2cApi';

export const SALES_INVOICES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALES_INVOICES,
  {
    title: 'Sales Invoices',
    subName: 'Sales Management',
    modelName: 'Sales Invoice',
    signatoryModelName: 'salesinvoice',
    apiBasePath: SALES_INVOICES_BASE_PATH,
    companyParamKey: 'company',
    defaultPageSize: 20,
    recordLabel: (row) => row?.invoice_no || 'Sales Invoice',
    bulkUpload: false,
    filterKeys: [
      'erp_sales_invoice_source',
      'erp_sales_invoice_status',
      'erp_sales_payment_status',
    ],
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
      PERMISSIONS.REVERSE,
      PERMISSIONS.CANCEL,
      PERMISSIONS.EXPORT,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ],
    searchPlaceholder: 'Search number, customer, reference…',
    emptyText: 'No Sales Invoices Found.',
    guideId: 'sales-invoices',
    detailGuideId: 'sales-invoices/detail',
  }
);

export default SALES_INVOICES_CONFIG;
