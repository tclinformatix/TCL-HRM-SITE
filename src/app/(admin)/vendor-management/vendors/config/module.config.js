import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { VENDORS_BASE_PATH, vendorTypeApi } from '../utils/vendorApi';

export const VENDORS_CONFIG = defineModuleConfig(FEATURE_KEYS.VENDORS, {
  title: 'Vendors',
  subName: 'Vendor Management',
  modelName: 'Vendor',
  apiBasePath: VENDORS_BASE_PATH,
  recordLabel: 'vendor_name',
  bulkUpload: false,
  defaultPageSize: 20,
  filterKeys: [
    'erp_vendor_type',
    'erp_vendor_local_shop',
    'erp_vendor_origin',
    'is_active',
  ],
  filterLookups: {
    erp_vendor_type: vendorTypeApi.dropdown,
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [
    LIST_ACTIONS.VIEW,
    LIST_ACTIONS.EDIT,
    LIST_ACTIONS.HISTORY,
    LIST_ACTIONS.DELETE,
  ],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search name, code, contact, email…',
  emptyText: 'No Vendors Found.',
  guideId: 'vendors',
  detailGuideId: 'vendors/detail',
});

export const VENDOR_TYPES_TAB_CONFIG = defineTabConfig(FEATURE_KEYS.VENDORS, {
  key: 'types',
  label: 'Types',
  icon: 'solar:tag-broken',
  modelName: 'Vendor Type Assignment',
  recordLabel: 'vendor_type_name',
  searchable: true,
  searchPlaceholder: 'Search assigned types…',
  searchKeys: ['vendor_type_code', 'vendor_type_name'],
  defaultPageSize: 10,
  emptyText: 'No vendor types assigned.',
});

export const VENDOR_CAPABILITIES_TAB_CONFIG = defineTabConfig(FEATURE_KEYS.VENDORS, {
  key: 'capabilities',
  label: 'Capabilities',
  icon: 'solar:box-broken',
  modelName: 'Vendor Capability',
  recordLabel: 'target_label',
  searchable: true,
  searchPlaceholder: 'Search items, categories, SKU…',
  searchKeys: ['target_label', 'custom_label', 'item_sku', 'capability_type', 'notes'],
  defaultPageSize: 10,
  emptyText: 'Nothing tagged yet — tag items from Edit Vendor.',
});

export default VENDORS_CONFIG;
