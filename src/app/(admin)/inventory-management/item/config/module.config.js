import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ITEM_BASE_PATH } from '../utils/itemApi';

export const ITEM_CONFIG = defineModuleConfig(FEATURE_KEYS.ITEM, {
  title: 'Items',
  subName: 'Inventory Management',
  modelName: 'Item',
  apiBasePath: ITEM_BASE_PATH,
  recordLabel: (row) => (row?.sku ? `${row.name} (${row.sku})` : row?.name || `Item #${row?.id ?? ''}`),
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: [
    'erp_inv_item_category',
    'erp_inv_item_sub_category',
    'is_active',
    'erp_inv_is_stock_item',
    'erp_inv_is_service',
    'erp_inv_is_producible',
    'erp_inv_is_tool',
  ],
  guideFilterAliases: {
    erp_inv_item_category: 'category_id',
    erp_inv_item_sub_category: 'sub_category_id',
    erp_inv_is_stock_item: 'is_stock_item',
    erp_inv_is_service: 'is_service',
    erp_inv_is_producible: 'is_producible',
    erp_inv_is_tool: 'is_tool',
  },
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [
    LIST_ACTIONS.VIEW,
    LIST_ACTIONS.CLONE,
    LIST_ACTIONS.DELETE,
    LIST_ACTIONS.HISTORY,
  ],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  extraPermissions: ['update'],
  searchPlaceholder: 'Search by item name or SKU…',
  emptyText: 'No Items Found.',
  guideId: 'item',
  detailGuideId: 'item/detail',
});

export const ITEM_SUPPLIERS_TAB = defineTabConfig(FEATURE_KEYS.ITEM, {
  key: 'suppliers',
  label: 'Linked Suppliers',
  icon: 'solar:shop-broken',
  modelName: 'Supplier Link',
  hasDetailsPage: false,
  recordLabel: (row) => row?.supplier_name || `Link #${row?.id ?? ''}`,
  parentKey: 'item_id',
  requiresParentEdit: false,
  createLabel: 'Link Supplier',
  headerActions: [HEADER_ACTIONS.CREATE],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE],
  searchable: true,
  searchPlaceholder: 'Search by supplier name or SKU…',
  emptyText: 'No suppliers linked to this item.',
});

export const ITEM_UOMS_TAB = defineTabConfig(FEATURE_KEYS.UNIT_OF_MEASUREMENT, {
  key: 'uom',
  label: 'Units of Measurement',
  icon: 'solar:ruler-pen-broken',
  modelName: 'UOM',
  recordLabel: (row) => (row?.symbol ? `${row.name} (${row.symbol})` : row?.name || `UOM #${row?.id ?? ''}`),
  requiresParentEdit: false,
  defaultPageSize: 20,
  createLabel: 'Create UOM',
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchable: true,
  searchPlaceholder: 'Search by name or symbol…',
  emptyText: 'No UOMs Found.',
});

export const ITEM_UOM_CONVERSIONS_TAB = defineTabConfig(FEATURE_KEYS.UOM_CONVERSION, {
  key: 'uomConversion',
  label: 'UOM Conversions',
  icon: 'solar:refresh-circle-broken',
  modelName: 'UOM Conversion',
  recordLabel: (row) =>
    row?.from_uom_name && row?.to_uom_name
      ? `${row.from_uom_name} → ${row.to_uom_name}`
      : `Conversion #${row?.id ?? ''}`,
  requiresParentEdit: false,
  defaultPageSize: 20,
  createLabel: 'Create Conversion',
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchable: true,
  searchPlaceholder: 'Search by UOM name…',
  emptyText: 'No UOM Conversions Found.',
});

export const ITEM_SERIALS_TAB = defineTabConfig(FEATURE_KEYS.SERIAL, {
  key: 'serial',
  label: 'Serial Numbers',
  icon: 'solar:qr-code-broken',
  modelName: 'Serial Number',
  hasDetailsPage: false,
  recordLabel: (row) => row?.serial_no || `Serial #${row?.id ?? ''}`,
  parentKey: 'item_id',
  requiresParentEdit: false,
  defaultPageSize: 20,
  createLabel: 'Create Serial',
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchable: true,
  searchPlaceholder: 'Search by serial number…',
  emptyText: 'No serial numbers found for this item.',
});

export const ITEM_BATCHES_TAB = defineTabConfig(FEATURE_KEYS.BATCH, {
  key: 'batch',
  label: 'Batches',
  icon: 'solar:box-minimalistic-broken',
  modelName: 'Batch',
  hasDetailsPage: false,
  recordLabel: (row) => row?.batch_number || `Batch #${row?.id ?? ''}`,
  parentKey: 'item_id',
  requiresParentEdit: false,
  defaultPageSize: 20,
  createLabel: 'Create Batch',
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  searchable: true,
  searchPlaceholder: 'Search by batch number…',
  emptyText: 'No batches found for this item.',
});

export default ITEM_CONFIG;
