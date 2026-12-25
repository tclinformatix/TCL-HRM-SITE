import { createCrudApi } from '@/core';

/** Intentional backend URL spelling (`maintainance`) preserved from asset_management/urls.py. */
export const ASSET_MAINTENANCE_PLAN_BASE_PATH =
  '/api/asset-management/asset-maintainance-plan';
export const ASSET_MAINTENANCE_PLAN_UTILS_URL =
  '/api/asset-management/utils/asset-maintainance-plan/utils/';

export const assetMaintenancePlanApi = createCrudApi(ASSET_MAINTENANCE_PLAN_BASE_PATH, {
  service: 'erp',
  listPath: '/list/',
  detailPath: '/details/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  updateMethod: 'patch',
  historyPath: '/get-maintenance-plan-history/',
  modelHistoryPath: '/get-maintenance-plan-model-history/',
  utilsUrl: ASSET_MAINTENANCE_PLAN_UTILS_URL,
  defaultPageSize: 10,
});

export default assetMaintenancePlanApi;
