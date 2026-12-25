import { erpHttp } from '@/core';

export const INVENTORY_DASHBOARD_BASE_PATH = '/api/inventory-management/inventory-dashboard';

export const warehouseDashboardApi = {
  getCompanySummary: (companyId) =>
    erpHttp.get(`${INVENTORY_DASHBOARD_BASE_PATH}/company-summary/`, {
      params: { company_id: companyId },
    }),

  getWarehouseSummary: (companyId, warehouseId) =>
    erpHttp.get(`${INVENTORY_DASHBOARD_BASE_PATH}/warehouse-summary/`, {
      params: { company_id: companyId, warehouse_id: warehouseId },
    }),
};

export default warehouseDashboardApi;
