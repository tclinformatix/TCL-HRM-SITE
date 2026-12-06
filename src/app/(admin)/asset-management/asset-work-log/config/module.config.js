import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_WORK_LOG_BASE_PATH } from '../utils/assetWorkLogApi';

export const ASSET_WORK_LOG_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET_WORK_LOG, {
  title: 'Asset Work Logs',
  subName: 'Asset Management',
  modelName: 'Asset Work Log',
  apiBasePath: ASSET_WORK_LOG_BASE_PATH,
  recordLabel: (row) =>
    row?.asset_code
      ? `Work log (${row.asset_code}${row?.work_date ? ` · ${row.work_date}` : ''})`
      : `Work log #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_asset_item',
    'erp_asset_work_project',
    'erp_asset_work_operator',
    'date_from',
    'date_to',
  ],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder: 'Search by asset name, asset code, project name, operator name…',
  emptyText: 'No Asset Work Logs Found.',
  guideId: 'asset-work-log',
  detailGuideId: 'asset-work-log/detail',
});

export default ASSET_WORK_LOG_CONFIG;
