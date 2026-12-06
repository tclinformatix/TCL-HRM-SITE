import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_FUEL_LOG_BASE_PATH } from '../utils/assetFuelLogApi';

export const ASSET_FUEL_LOG_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET_FUEL_LOG, {
  title: 'Asset Fuel Logs',
  subName: 'Asset Management',
  modelName: 'Asset Fuel Log',
  apiBasePath: ASSET_FUEL_LOG_BASE_PATH,
  recordLabel: (row) =>
    row?.asset_code
      ? `Fuel log (${row.asset_code}${row?.slip_no ? ` · ${row.slip_no}` : ''})`
      : `Fuel log #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: ['erp_asset_item', 'erp_asset_fuel_type', 'date_from', 'date_to'],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by asset name, fuel type, slip no…',
  emptyText: 'No Asset Fuel Logs Found.',
  guideId: 'asset-fuel-log',
  detailGuideId: 'asset-fuel-log/detail',
});

export default ASSET_FUEL_LOG_CONFIG;
