import { describe, it, expect } from 'vitest';
import { erpHttp, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import {
  ERP_PRODUCTION_UTILS_URL,
  PRODUCTION_COSTING_BASE_PATH,
  productionCostingApi,
} from '@/components/production/productionApi';
import { PRODUCTION_COSTING_CONFIG } from '../config/module.config';

describe('Production Costing Module (Phase 2.6)', () => {
  testModuleConfig(PRODUCTION_COSTING_CONFIG);

  testCrudApi(productionCostingApi, {
    basePath: PRODUCTION_COSTING_BASE_PATH,
    utilsBasePath: ERP_PRODUCTION_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'getUtils'],
  });

  it('targets production-orders detail basePath and ERP feature key', () => {
    expect(PRODUCTION_COSTING_CONFIG.featureKey).toBe(FEATURE_KEYS.PRODUCTION_COSTING);
    expect(PRODUCTION_COSTING_CONFIG.isHrm).toBe(false);
    expect(PRODUCTION_COSTING_CONFIG.basePath).toBe('/production-management/production-orders');
  });
});
