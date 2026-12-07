import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { BATCH_BASE_PATH } from '../utils/batchApi';

export const BATCH_CONFIG = defineModuleConfig(FEATURE_KEYS.BATCH, {
  title: 'Batch Management',
  subName: 'Inventory Management',
  modelName: 'Batch',
  apiBasePath: BATCH_BASE_PATH,
  hasDetailsPage: false,
  recordLabel: (row) => row?.batch_number || `Batch #${row?.id ?? ''}`,
  defaultPageSize: 20,
  filterKeys: ['erp_inv_item'],
  guideFilterAliases: {
    erp_inv_item: 'item_id',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by batch number, item name, or SKU…',
  emptyText: 'No Batch Records Found.',
  guideId: 'batch',
});

export default BATCH_CONFIG;
