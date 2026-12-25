import {
  FEATURE_KEYS,
  defineModuleConfig,
  HEADER_ACTIONS,
  LIST_ACTIONS,
  DETAILS_ACTIONS,
} from '@/core';
import { ASSET_ASSIGNMENT_BASE_PATH } from '../utils/assetAssignmentApi';

export const ASSET_ASSIGNMENT_CONFIG = defineModuleConfig(FEATURE_KEYS.ASSET_ASSIGNMENT, {
  title: 'Asset Assignments',
  subName: 'Asset Management',
  modelName: 'Asset Assignment',
  apiBasePath: ASSET_ASSIGNMENT_BASE_PATH,
  rowKey: 'pk',
  recordLabel: (row) =>
    row?.asset_name || row?.asset_code || `Assignment #${row?.pk ?? row?.id ?? ''}`,
  bulkUpload: false,
  defaultPageSize: 10,
  filterKeys: [
    'erp_asset_assignment_status',
    'erp_asset_item',
    'erp_asset_assignment_operator',
    'erp_asset_assignment_location',
    'erp_asset_project',
    'assigned_from',
    'assigned_to',
  ],
  headerActions: [HEADER_ACTIONS.CREATE, HEADER_ACTIONS.MODEL_HISTORY],
  listActions: [LIST_ACTIONS.VIEW, LIST_ACTIONS.HISTORY, LIST_ACTIONS.DELETE],
  detailsActions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  searchPlaceholder:
    'Search by asset code, asset name, requester, operator, location, project…',
  emptyText: 'No Asset Assignments Found.',
  guideId: 'asset-assignment',
  detailGuideId: 'asset-assignment/detail',
});

export default ASSET_ASSIGNMENT_CONFIG;
