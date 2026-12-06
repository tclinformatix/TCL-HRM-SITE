import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { UOM_BASE_PATH } from '../utils/uomApi';

export const UOM_CONFIG = defineModuleConfig(FEATURE_KEYS.UNIT_OF_MEASUREMENT, {
  title: 'Unit of Measurement',
  subName: 'Inventory Management',
  modelName: 'UOM',
  apiBasePath: UOM_BASE_PATH,
  recordLabel: (row) => (row?.symbol ? `${row.name} (${row.symbol})` : row?.name || `UOM #${row?.id ?? ''}`),
  bulkUpload: true,
  defaultPageSize: 20,
  filterKeys: [],
  headerActions: [
    HEADER_ACTIONS.CREATE,
    HEADER_ACTIONS.BULK_UPLOAD,
    HEADER_ACTIONS.MODEL_HISTORY,
  ],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by name, symbol…',
  emptyText: 'No Unit of Measurement Records Found.',
  guideId: 'unit-of-measurement',
  detailGuideId: 'unit-of-measurement/detail',
});

export default UOM_CONFIG;
