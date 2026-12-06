import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { UOM_CONVERSION_BASE_PATH } from '../utils/uomConversionApi';

export const UOM_CONVERSION_CONFIG = defineModuleConfig(FEATURE_KEYS.UOM_CONVERSION, {
  title: 'UOM Conversions',
  subName: 'Inventory Management',
  modelName: 'UOM Conversion',
  apiBasePath: UOM_CONVERSION_BASE_PATH,
  recordLabel: (row) =>
    row?.from_uom_name && row?.to_uom_name
      ? `${row.from_uom_name} → ${row.to_uom_name}`
      : `Conversion #${row?.id ?? ''}`,
  defaultPageSize: 20,
  filterKeys: ['erp_inv_from_uom', 'erp_inv_to_uom'],
  guideFilterAliases: {
    erp_inv_from_uom: 'from_uom',
    erp_inv_to_uom: 'to_uom',
  },
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.DELETE, LIST_ACTIONS.HISTORY],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by UOM name…',
  emptyText: 'No UOM Conversion Records Found.',
  guideId: 'uom-conversion',
  detailGuideId: 'uom-conversion/detail',
});

export default UOM_CONVERSION_CONFIG;
