import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_METER_READING_BASE_PATH } from '../utils/assetMeterReadingApi';

export const ASSET_METER_READING_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ASSET_METER_READING,
  {
    title: 'Asset Meter Readings',
    subName: 'Asset Management',
    modelName: 'Asset Meter Reading',
    apiBasePath: ASSET_METER_READING_BASE_PATH,
    recordLabel: (row) =>
      row?.asset_code
        ? `Reading ${row?.reading_value ?? ''} (${row.asset_code})`
        : `Reading #${row?.id ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: ['erp_asset_item', 'erp_asset_meter_type', 'date_from', 'date_to'],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
    searchPlaceholder: 'Search by asset code, meter type…',
    emptyText: 'No Asset Meter Readings Found.',
    guideId: 'asset-meter-reading',
    detailGuideId: 'asset-meter-reading/detail',
  }
);

export default ASSET_METER_READING_CONFIG;
