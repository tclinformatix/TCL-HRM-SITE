import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { WAREHOUSE_BASE_PATH } from '../utils/warehouseApi';
import { BIN_LOCATION_BASE_PATH } from '../utils/binLocationApi';

export const WAREHOUSE_CONFIG = defineModuleConfig(FEATURE_KEYS.WAREHOUSE_MANAGEMENT, {
  title: 'Warehouse Management',
  subName: 'Inventory Management',
  modelName: 'Warehouse',
  apiBasePath: WAREHOUSE_BASE_PATH,
  recordLabel: (row) =>
    row?.code ? `${row.name} (${row.code})` : row?.name || `Warehouse #${row?.id ?? ''}`,
  defaultPageSize: 20,
  filterKeys: [
    'erp_inv_warehouse_type',
    'erp_inv_warehouse_project',
    'erp_inv_warehouse_cost_center',
    'is_active',
  ],
  guideFilterAliases: {
    erp_inv_warehouse_type: 'warehouse_type',
    erp_inv_warehouse_project: 'project_id',
    erp_inv_warehouse_cost_center: 'cost_center_id',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by warehouse name or code…',
  emptyText: 'No Warehouses Found.',
  guideId: 'warehouse-management',
  detailGuideId: 'warehouse-management/detail',
});

export const BIN_LOCATION_CONFIG = defineModuleConfig(FEATURE_KEYS.BIN_LOCATION, {
  title: 'Bin Locations',
  subName: 'Inventory Management',
  modelName: 'Bin Location',
  apiBasePath: BIN_LOCATION_BASE_PATH,
  recordLabel: (row) =>
    row?.code ? `${row.name} (${row.code})` : row?.name || `Bin #${row?.id ?? ''}`,
  defaultPageSize: 10,
  filterKeys: ['erp_inv_warehouse', 'is_active'],
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
});

export default WAREHOUSE_CONFIG;
