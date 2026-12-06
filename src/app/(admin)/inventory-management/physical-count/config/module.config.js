import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { PHYSICAL_COUNT_BASE_PATH } from '../../stock-adjustment/utils/physicalCountApi';

export const PHYSICAL_COUNT_CONFIG = defineModuleConfig(FEATURE_KEYS.PHYSICAL_COUNT, {
  title: 'Physical Count',
  subName: 'Inventory Management',
  modelName: 'Physical Count',
  basePath: '/inventory-management/physical-count',
  apiBasePath: PHYSICAL_COUNT_BASE_PATH,
  recordLabel: (row) =>
    row?.count_no ? `Count ${row.count_no}` : `Physical Count #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: ['erp_inv_adj_warehouse', 'erp_inv_pc_status'],
  guideFilterAliases: {
    erp_inv_adj_warehouse: 'warehouse',
    erp_inv_pc_status: 'status',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY],
  detailsActions: [],
  searchPlaceholder: 'Search by count no…',
  emptyText: 'No Physical Count Records Found.',
  guideId: 'physical-count',
  detailGuideId: 'physical-count/detail',
});

export default PHYSICAL_COUNT_CONFIG;
