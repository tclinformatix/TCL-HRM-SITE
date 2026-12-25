import {
  FEATURE_KEYS,
  defineModuleConfig,
  defineTabConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_BASE_PATH } from '../utils/assetApi';

export const ASSET_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET, {
  title: 'Assets',
  subName: 'Asset Management',
  modelName: 'Asset',
  apiBasePath: ASSET_BASE_PATH,
  recordLabel: (row) =>
    row?.name && row?.asset_code
      ? `${row.name} (${row.asset_code})`
      : row?.name || row?.asset_code || `Asset #${row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_asset_status',
    'erp_asset_list_category',
    'erp_asset_list_sub_category',
    'erp_asset_location',
    'erp_asset_project',
    'erp_asset_custodian',
    'purchase_start_date',
    'purchase_end_date',
  ],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder:
    'Search by code, name, category, sub-category, custodian, location, project, status…',
  emptyText: 'No Assets Found.',
  guideId: 'asset',
  detailGuideId: 'asset/detail',
});

export const ASSET_WORK_LOGS_TAB = defineTabConfig(FEATURE_KEYS.ASSET_WORK_LOG, {
  key: 'asset_detail_work_logs',
  label: 'Asset Work Logs',
  modelName: 'Asset Work Log',
  icon: 'solar:clipboard-list-broken',
  parentKey: 'asset_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  defaultPageSize: 10,
  searchPlaceholder: 'Search project, operator…',
  emptyText: 'No Work Logs Found.',
  headerActions: ['create'],
  listActions: ['history', 'delete'],
});

export const ASSET_METER_READINGS_TAB = defineTabConfig(FEATURE_KEYS.ASSET_METER_READING, {
  key: 'asset_detail_meter_readings',
  label: 'Meter Readings',
  modelName: 'Asset Meter Reading',
  icon: 'solar:settings-broken',
  parentKey: 'asset_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  defaultPageSize: 10,
  searchPlaceholder: 'Search meter type…',
  emptyText: 'No Meter Readings Found.',
  headerActions: ['create'],
  listActions: ['history', 'delete'],
});

export const ASSET_FUEL_LOGS_TAB = defineTabConfig(FEATURE_KEYS.ASSET_FUEL_LOG, {
  key: 'asset_detail_fuel_logs',
  label: 'Fuel Logs',
  modelName: 'Asset Fuel Log',
  icon: 'solar:gas-station-broken',
  parentKey: 'asset_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  defaultPageSize: 10,
  searchPlaceholder: 'Search slip no, fuel type…',
  emptyText: 'No Fuel Logs Found.',
  headerActions: ['create'],
  listActions: ['history', 'delete'],
});

export const ASSET_MAINTENANCE_PLANS_TAB = defineTabConfig(FEATURE_KEYS.ASSET_MAINTENANCE_PLAN, {
  key: 'asset_detail_maintenance_plans',
  label: 'Maintenance Plans',
  modelName: 'Asset Maintenance Plan',
  icon: 'solar:calendar-date-broken',
  parentKey: 'asset_id',
  companyParamKey: 'company_id',
  requiresParentEdit: false,
  bulkUpload: false,
  defaultPageSize: 10,
  searchPlaceholder: 'Search plan name…',
  emptyText: 'No Maintenance Plans Found.',
  headerActions: ['create'],
  listActions: ['history', 'delete'],
});

export default ASSET_CONFIG;
