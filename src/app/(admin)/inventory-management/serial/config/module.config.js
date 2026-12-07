import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { SERIAL_BASE_PATH } from '../utils/serialApi';

export const SERIAL_CONFIG = defineModuleConfig(FEATURE_KEYS.SERIAL, {
  title: 'Serial Number Management',
  subName: 'Inventory Management',
  modelName: 'Serial Number',
  apiBasePath: SERIAL_BASE_PATH,
  hasDetailsPage: false,
  recordLabel: (row) => row?.serial_no || `Serial #${row?.id ?? ''}`,
  defaultPageSize: 20,
  filterKeys: ['erp_inv_item', 'erp_inv_serial_status'],
  guideFilterAliases: {
    erp_inv_item: 'item_id',
    erp_inv_serial_status: 'status',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by serial number, status, item name, or SKU…',
  emptyText: 'No Serial Numbers Found.',
  guideId: 'serial',
});

export default SERIAL_CONFIG;
