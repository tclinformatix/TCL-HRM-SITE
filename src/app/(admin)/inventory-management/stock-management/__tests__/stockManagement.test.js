import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import {
  STOCK_MANAGEMENT_CONFIG,
  STOCK_BALANCE_CONFIG,
  STOCK_LEDGER_CONFIG,
  STOCK_ANALYTICS_CONFIG,
} from '../config/module.config';
import {
  stockBalanceApi,
  stockLedgerApi,
  stockAnalyticsApi,
  stockManagementApi,
  STOCK_BALANCE_BASE_PATH,
  STOCK_BALANCE_UTILS_URL,
  STOCK_LEDGER_BASE_PATH,
  STOCK_LEDGER_UTILS_URL,
  STOCK_ANALYTICS_BASE_PATH,
  STOCK_ANALYTICS_UTILS_URL,
} from '../utils/stock-managementApi';

describe('Stock Management Hub (PR 3C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(STOCK_MANAGEMENT_CONFIG);
  testModuleConfig(STOCK_BALANCE_CONFIG);
  testModuleConfig(STOCK_LEDGER_CONFIG);
  testModuleConfig(STOCK_ANALYTICS_CONFIG);

  testCrudApi(stockBalanceApi, {
    basePath: STOCK_BALANCE_BASE_PATH,
    utilsBasePath: STOCK_BALANCE_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getUtils'],
  });

  testCrudApi(stockLedgerApi, {
    basePath: STOCK_LEDGER_BASE_PATH,
    utilsBasePath: STOCK_LEDGER_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getUtils'],
  });

  it('preserves stockManagementApi contracts for inventoryReportApi and StockAnalyticsTab over erpHttp', async () => {
    expect(isErpPath(STOCK_BALANCE_BASE_PATH)).toBe(true);
    expect(isErpPath(STOCK_LEDGER_BASE_PATH)).toBe(true);
    expect(isErpPath(STOCK_ANALYTICS_BASE_PATH)).toBe(true);

    expect(STOCK_MANAGEMENT_CONFIG.featureKey).toBe(FEATURE_KEYS.STOCK_MANAGEMENT);
    expect(STOCK_BALANCE_CONFIG.featureKey).toBe(FEATURE_KEYS.WAREHOUSE_STOCK_BALANCE);
    expect(STOCK_LEDGER_CONFIG.featureKey).toBe(FEATURE_KEYS.INVENTORY_STOCK_LEDGER);
    expect(STOCK_ANALYTICS_CONFIG.featureKey).toBe(FEATURE_KEYS.STOCK_ANALYTICS);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });

    await stockManagementApi.getBalanceUtils(1);
    expect(getSpy).toHaveBeenCalledWith(STOCK_BALANCE_UTILS_URL, {
      params: { company_id: 1, static: 'true', warehouses: 'true', items: 'true' },
    });

    await stockManagementApi.fetchBalance(1, 20, 2, { warehouse: '5', has_stock: 'true' });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_BALANCE_BASE_PATH}/fetch/`, {
      params: { company_id: 1, page_size: 20, page: 2, warehouse: '5', has_stock: 'true' },
    });

    await stockManagementApi.getLedgerUtils(1);
    expect(getSpy).toHaveBeenCalledWith(STOCK_LEDGER_UTILS_URL, {
      params: {
        company_id: 1,
        static: 'true',
        warehouses: 'true',
        items: 'true',
        grns: 'true',
      },
    });

    await stockManagementApi.fetchLedger(1, 10, 1, { item: '99', movement_type: 'ADJUSTMENT_IN' });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_LEDGER_BASE_PATH}/fetch/`, {
      params: {
        company_id: 1,
        page_size: 10,
        page: 1,
        item: '99',
        movement_type: 'ADJUSTMENT_IN',
      },
    });

    // 2-argument call (inventoryReportApi pattern)
    await stockManagementApi.fetchValuation(1, { warehouse: '5', search: 'cement' });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ANALYTICS_BASE_PATH}/valuation/`, {
      params: { company_id: 1, warehouse: '5', search: 'cement' },
    });

    // 4-argument paginated call (StockAnalyticsTab pattern)
    await stockManagementApi.fetchValuation(1, 10, 3, { warehouse: '5' });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ANALYTICS_BASE_PATH}/valuation/`, {
      params: { company_id: 1, page_size: 10, page: 3, warehouse: '5' },
    });

    await stockManagementApi.fetchAging(1, { warehouse: '5' });
    await stockManagementApi.fetchABC(1, { date_from: '2026-01-01', date_to: '2026-12-01' });
    await stockManagementApi.fetchGLRecon(1);
    await stockAnalyticsApi.getUtils(1);

    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ANALYTICS_BASE_PATH}/aging/`, {
      params: { company_id: 1, warehouse: '5' },
    });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ANALYTICS_BASE_PATH}/abc/`, {
      params: { company_id: 1, date_from: '2026-01-01', date_to: '2026-12-01' },
    });
    expect(getSpy).toHaveBeenCalledWith(`${STOCK_ANALYTICS_BASE_PATH}/gl-reconciliation/`, {
      params: { company_id: 1 },
    });
    expect(getSpy).toHaveBeenCalledWith(STOCK_ANALYTICS_UTILS_URL, {
      params: { company_id: 1, static: 'true', warehouses: 'true' },
    });
  });

  it('verifies Stock Management dropdown registry contracts', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_stock_status).toMatchObject({
      isStatic: true,
      responseKey: 'stock_statuses',
      queryParamKey: 'stock_status',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_movement_type).toMatchObject({
      isStatic: true,
      responseKey: 'movement_types',
      queryParamKey: 'movement_type',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_stock_grn).toMatchObject({
      apiKey: 'grns',
      searchParam: 'grns_search',
      pageParam: 'grns_page',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_has_stock.queryParamKey).toBe('has_stock');
    expect(DROPDOWN_REGISTRY.erp_inv_is_reversal.queryParamKey).toBe('is_reversal');
  });
});
