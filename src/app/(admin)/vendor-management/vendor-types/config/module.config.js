import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
} from '@/core';
import { VENDOR_TYPES_BASE_PATH } from '../../vendors/utils/vendorApi';

export const VENDOR_TYPES_CONFIG = defineModuleConfig(FEATURE_KEYS.VENDOR_TYPES, {
  title: 'Vendor Types',
  subName: 'Vendor Management',
  modelName: 'Vendor Type',
  apiBasePath: VENDOR_TYPES_BASE_PATH,
  recordLabel: 'name',
  bulkUpload: false,
  defaultPageSize: 20,
  filterKeys: ['is_active'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.EDIT, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  searchPlaceholder: 'Search by Code or Name…',
  emptyText: 'No Vendor Types Found.',
  guideId: 'vendor-types',
});

export default VENDOR_TYPES_CONFIG;
