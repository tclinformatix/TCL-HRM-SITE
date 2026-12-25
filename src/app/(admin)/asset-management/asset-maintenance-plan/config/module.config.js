import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_MAINTENANCE_PLAN_BASE_PATH } from '../utils/assetMaintenancePlanApi';

export const ASSET_MAINTENANCE_PLAN_CONFIG = defineModuleConfig(
  FEATURE_KEYS.ASSET_MAINTENANCE_PLAN,
  {
    title: 'Asset Maintenance Plans',
    subName: 'Asset Management',
    modelName: 'Asset Maintenance Plan',
    apiBasePath: ASSET_MAINTENANCE_PLAN_BASE_PATH,
    recordLabel: (row) => row?.name || `Plan #${row?.id ?? ''}`,
    bulkUpload: false,
    defaultPageSize: 10,
    filterKeys: [
      'erp_asset_item',
      'erp_asset_maintenance_active',
      'erp_asset_maintenance_status',
    ],
    headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
    listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
    detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
    searchPlaceholder: 'Search by plan name, asset name, asset code, status…',
    emptyText: 'No Asset Maintenance Plans Found.',
    guideId: 'asset-maintenance-plan',
    detailGuideId: 'asset-maintenance-plan/detail',
  }
);

export default ASSET_MAINTENANCE_PLAN_CONFIG;
