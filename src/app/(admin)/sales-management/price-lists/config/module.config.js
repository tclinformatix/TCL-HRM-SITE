import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
  PERMISSIONS,
} from '@/core';
import { PRICE_LISTS_BASE_PATH } from '../utils/priceListApi';
import { isPriceListDraft, isPriceListEditable } from '../utils/helper';

export const PRICE_LISTS_CONFIG = defineModuleConfig(FEATURE_KEYS.PRICE_LISTS, {
  title: 'Price Lists',
  subName: 'Sales Management',
  modelName: 'Price List',
  signatoryModelName: 'pricelist',
  apiBasePath: PRICE_LISTS_BASE_PATH,
  companyParamKey: 'company',
  defaultPageSize: 20,
  recordLabel: (row) =>
    row?.code ? `${row.code} v${row.version ?? 1}` : row?.name || 'Price List',
  bulkUpload: false,
  filterKeys: ['erp_sales_price_list_kind', 'erp_sales_price_list_status'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [
    LIST_ACTIONS.VIEW,
    {
      key: LIST_ACTIONS.EDIT,
      visibleWhen: isPriceListEditable,
    },
    {
      key: LIST_ACTIONS.DELETE,
      visibleWhen: isPriceListDraft,
    },
    LIST_ACTIONS.HISTORY,
  ],
  detailsActions: [
    DETAILS_ACTIONS.EDIT,
    DETAILS_ACTIONS.DELETE,
    DETAILS_ACTIONS.HISTORY,
  ],
  listPermissions: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
    PERMISSIONS.SUBMIT,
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
  searchPlaceholder: 'Search code or price list name…',
  emptyText: 'No Price Lists Found.',
  guideId: 'price-lists',
  detailGuideId: 'price-lists/detail',
});

export default PRICE_LISTS_CONFIG;
