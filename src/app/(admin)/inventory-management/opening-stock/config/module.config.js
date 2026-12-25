import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { OPENING_STOCK_BASE_PATH } from '../utils/opening-stockApi';

export const OPENING_STOCK_CONFIG = defineModuleConfig(FEATURE_KEYS.OPENING_STOCK, {
  title: 'Opening Stock',
  subName: 'Inventory Management',
  modelName: 'Opening Stock',
  apiBasePath: OPENING_STOCK_BASE_PATH,
  recordLabel: (row) =>
    row?.opening_no ? `Opening ${row.opening_no}` : `Opening Stock #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_inv_opening_project',
    'erp_inv_opening_warehouse',
    'erp_inv_opening_status',
    'erp_inv_reversed',
  ],
  guideFilterAliases: {
    erp_inv_opening_project: 'project',
    erp_inv_opening_warehouse: 'warehouse',
    erp_inv_opening_status: 'status',
    erp_inv_reversed: 'is_reversed',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [
    DETAILS_ACTIONS.SUBMIT,
    DETAILS_ACTIONS.EDIT,
    DETAILS_ACTIONS.DELETE,
    DETAILS_ACTIONS.REVERSE,
    DETAILS_ACTIONS.HISTORY,
  ],
  extraPermissions: ['submit', 'protected', 'reverse'],
  detailsExtraPermissions: ['submit', 'protected', 'reverse'],
  searchPlaceholder: 'Search by opening no…',
  emptyText: 'No Opening Stock Records Found.',
  guideId: 'opening-stock',
  detailGuideId: 'opening-stock/detail',
});

export default OPENING_STOCK_CONFIG;
