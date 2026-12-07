import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DROPDOWN_REGISTRY,
  FEATURE_KEYS,
  PERMISSIONS,
  erpHttp,
} from '@/core';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import {
  BOM_BASE_PATH,
  ERP_PRODUCTION_UTILS_URL,
  OPERATION_LOGS_BASE_PATH,
  PRODUCTION_CONFIG_BASE_PATH,
  PRODUCTION_COSTING_BASE_PATH,
  PRODUCTION_ISSUES_BASE_PATH,
  PRODUCTION_MRP_BASE_PATH,
  PRODUCTION_ORDERS_BASE_PATH,
  PRODUCTION_OVERHEAD_BASE_PATH,
  PRODUCTION_RECEIPTS_BASE_PATH,
  ROUTINGS_BASE_PATH,
  WORK_CENTERS_BASE_PATH,
  bomApi,
  mrpApi,
  operationLogApi,
  overheadTrueUpApi,
  productionConfigApi,
  productionCostingApi,
  productionIssueApi,
  productionOrderApi,
  productionReceiptApi,
  routingApi,
  workCenterApi,
} from '@/components/production/productionApi';
import { PRODUCTION_CONFIGURATION_CONFIG } from '../../production-configuration/config/module.config';
import { WORK_CENTERS_CONFIG } from '../../work-centers/config/module.config';
import { ROUTINGS_CONFIG } from '../../routings/config/module.config';
import { BOM_CONFIG } from '../../bom/config/module.config';
import { PRODUCTION_ORDERS_CONFIG } from '../../production-orders/config/module.config';
import {
  EXECUTION_VIEW_CONFIGS,
  PRODUCTION_EXECUTION_CONFIG,
} from '../../production-execution/config/module.config';
import { PRODUCTION_COSTING_CONFIG } from '../../production-costing/config/module.config';
import { OVERHEAD_TRUE_UP_CONFIG } from '../../overhead-true-up/config/module.config';
import { MRP_CONFIG } from '../../mrp/config/module.config';

const ALL_CONFIGS = [
  PRODUCTION_CONFIGURATION_CONFIG,
  WORK_CENTERS_CONFIG,
  ROUTINGS_CONFIG,
  BOM_CONFIG,
  PRODUCTION_ORDERS_CONFIG,
  PRODUCTION_EXECUTION_CONFIG,
  PRODUCTION_COSTING_CONFIG,
  OVERHEAD_TRUE_UP_CONFIG,
  MRP_CONFIG,
];

describe('PR 5C Production Modules — Configs, APIs & Global Registries', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  ALL_CONFIGS.forEach((cfg) => {
    testModuleConfig(cfg);
  });

  testCrudApi(workCenterApi, {
    basePath: WORK_CENTERS_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(routingApi, {
    basePath: ROUTINGS_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(bomApi, {
    basePath: BOM_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(productionOrderApi, {
    basePath: PRODUCTION_ORDERS_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(productionIssueApi, {
    basePath: PRODUCTION_ISSUES_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(operationLogApi, {
    basePath: OPERATION_LOGS_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'create', 'getUtils'],
  });

  testCrudApi(productionReceiptApi, {
    basePath: PRODUCTION_RECEIPTS_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testCrudApi(productionCostingApi, {
    basePath: PRODUCTION_COSTING_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'getUtils'],
  });

  testCrudApi(overheadTrueUpApi, {
    basePath: PRODUCTION_OVERHEAD_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  testCrudApi(mrpApi, {
    basePath: PRODUCTION_MRP_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  it('registers all PR 5C PERMISSIONS tokens and FEATURE_KEYS with isHrm === false', () => {
    expect(PERMISSIONS.COMPLETE).toBe('complete');
    expect(PERMISSIONS.QC).toBe('qc');

    const keys = [
      FEATURE_KEYS.PRODUCTION_CONFIGURATION,
      FEATURE_KEYS.WORK_CENTERS,
      FEATURE_KEYS.ROUTINGS,
      FEATURE_KEYS.BOM,
      FEATURE_KEYS.PRODUCTION_ORDERS,
      FEATURE_KEYS.PRODUCTION_EXECUTION,
      FEATURE_KEYS.PRODUCTION_COSTING,
      FEATURE_KEYS.PRODUCTION_OVERHEAD,
      FEATURE_KEYS.PRODUCTION_MRP,
    ];
    keys.forEach((k) => {
      expect(FEATURES_REGISTRY[k]).toBeDefined();
      expect(FEATURES_REGISTRY[k].isHrm).toBe(false);
    });
  });

  it('registers all 13 PR 5C filter keys in DROPDOWN_REGISTRY', () => {
    const keys = [
      'erp_prod_wc_kind',
      'erp_prod_is_active',
      'erp_prod_bom_status',
      'erp_prod_bom_latest',
      'erp_prod_order_status',
      'erp_prod_order_source',
      'erp_prod_issue_kind',
      'erp_prod_issue_status',
      'erp_prod_log_status',
      'erp_prod_receipt_status',
      'erp_prod_costing_status',
      'erp_prod_true_up_status',
      'erp_prod_mrp_status',
    ];
    keys.forEach((k) => {
      expect(DROPDOWN_REGISTRY[k]).toBeDefined();
      expect(DROPDOWN_REGISTRY[k].isStatic).toBe(true);
      expect(Array.isArray(DROPDOWN_REGISTRY[k].options)).toBe(true);
    });
  });

  it('routes production config, execution view configs, and domain actions over erpHttp', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ data: {} });
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ data: {} });
    const putSpy = vi.spyOn(erpHttp, 'put').mockResolvedValue({ data: {} });
    const delSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValue({ data: {} });

    await productionConfigApi.fetch('c1');
    expect(getSpy).toHaveBeenCalledWith(
      `${PRODUCTION_CONFIG_BASE_PATH}/fetch/`,
      { params: { company: 'c1' } }
    );

    await workCenterApi.addRate('wc-1', { valid_from: '2026-12-01' });
    await workCenterApi.updateRate('wc-1', 'r-1', { labour_rate: '10' });
    await workCenterApi.removeRate('wc-1', 'r-1');
    expect(postSpy).toHaveBeenCalledWith(
      `${WORK_CENTERS_BASE_PATH}/wc-1/rates/`,
      { valid_from: '2026-12-01' }
    );
    expect(putSpy).toHaveBeenCalledWith(
      `${WORK_CENTERS_BASE_PATH}/wc-1/rates/r-1/`,
      { labour_rate: '10' }
    );
    expect(delSpy).toHaveBeenCalledWith(
      `${WORK_CENTERS_BASE_PATH}/wc-1/rates/r-1/delete/`
    );

    await bomApi.explode('b1', { quantity: '5' });
    await bomApi.costRollup('b1', { quantity: '5', date: '2026-12-07' });
    expect(getSpy).toHaveBeenCalledWith(`${BOM_BASE_PATH}/b1/explode/`, {
      params: { quantity: '5' },
    });
    expect(getSpy).toHaveBeenCalledWith(`${BOM_BASE_PATH}/b1/cost-rollup/`, {
      params: { quantity: '5', date: '2026-12-07' },
    });

    await productionOrderApi.fromSalesLine({ sales_order_line: 'sol-1' });
    expect(postSpy).toHaveBeenCalledWith(
      `${PRODUCTION_ORDERS_BASE_PATH}/from-sales-line/`,
      { sales_order_line: 'sol-1' }
    );

    await productionCostingApi.close('po-1');
    await productionCostingApi.reopen('po-1', 'missed issue');
    expect(postSpy).toHaveBeenCalledWith(
      `${PRODUCTION_COSTING_BASE_PATH}/po-1/close/`,
      {}
    );
    expect(postSpy).toHaveBeenCalledWith(
      `${PRODUCTION_COSTING_BASE_PATH}/po-1/reopen/`,
      { reason: 'missed issue' }
    );

    await mrpApi.createOrder('mrp-1', 'line-1');
    await mrpApi.createRequisition('mrp-1', { lines: ['line-2'] });
    expect(postSpy).toHaveBeenCalledWith(
      `${PRODUCTION_MRP_BASE_PATH}/mrp-1/create-production-order/`,
      { line: 'line-1' }
    );
    expect(postSpy).toHaveBeenCalledWith(
      `${PRODUCTION_MRP_BASE_PATH}/mrp-1/create-requisition/`,
      { lines: ['line-2'] }
    );

    expect(EXECUTION_VIEW_CONFIGS.issues.apiBasePath).toBe(
      PRODUCTION_ISSUES_BASE_PATH
    );
    expect(EXECUTION_VIEW_CONFIGS.logs.apiBasePath).toBe(
      OPERATION_LOGS_BASE_PATH
    );
    expect(EXECUTION_VIEW_CONFIGS.receipts.apiBasePath).toBe(
      PRODUCTION_RECEIPTS_BASE_PATH
    );
  });
});
