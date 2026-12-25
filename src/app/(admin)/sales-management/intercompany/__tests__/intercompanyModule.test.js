import { describe, it, expect } from 'vitest';
import { erpHttp, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { ERP_SALES_UTILS_URL } from '../../_shared/salesO2cApi';
import { INTERCOMPANY_CONFIG } from '../config/module.config';
import {
  INTERCOMPANY_RELATION_SCHEMA,
  getIntercompanyDefaults,
  toIntercompanyPayload,
} from '../config/form.config';
import {
  INTERCOMPANY_DETAIL_CONFIG,
  buildIntercompanySections,
  buildIntercompanyStats,
} from '../config/detail.config';
import { INTERCOMPANY_BASE_PATH, intercompanyApi } from '../utils/intercompanyApi';

const validRelation = {
  company: '1',
  buyer_company: '2',
  seller_customer: '10',
  due_from_account: '101',
  buyer_vendor: '20',
  due_to_account: '201',
  receiving_warehouse: '30',
  buyer_agent: 'EMP-1',
  is_active: true,
};

describe('Inter-company Relations Module (Phase 2.6)', () => {
  testModuleConfig(INTERCOMPANY_CONFIG);

  testCrudApi(intercompanyApi, {
    basePath: INTERCOMPANY_BASE_PATH,
    utilsBasePath: ERP_SALES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'put',
    methods: ['get', 'getById', 'create', 'update', 'getUtils'],
  });

  testZodSchema(INTERCOMPANY_RELATION_SCHEMA, {
    validPayload: validRelation,
    invalidCases: [
      {
        description: 'identical selling and buying companies',
        payload: { ...validRelation, buyer_company: '1' },
        expectedPath: 'buyer_company',
      },
      {
        description: 'missing receiving warehouse',
        payload: { ...validRelation, receiving_warehouse: '' },
        expectedPath: 'receiving_warehouse',
      },
    ],
  });

  it('builds defaults, payloads, detail sections, and KPI stats', () => {
    expect(INTERCOMPANY_CONFIG.featureKey).toBe(FEATURE_KEYS.INTERCOMPANY);
    expect(INTERCOMPANY_CONFIG.isHrm).toBe(false);
    expect(INTERCOMPANY_DETAIL_CONFIG.guideId).toBe('intercompany/detail');
    expect(getIntercompanyDefaults(null, '7').company).toBe('7');
    expect(toIntercompanyPayload(validRelation).company).toBeTruthy();

    expect(buildIntercompanySections(null)).toEqual([]);
    expect(
      buildIntercompanySections({
        seller_name: 'Comp A',
        buyer_name: 'Comp B',
        notes: 'Mirror SO->PO',
      })
    ).toHaveLength(2);

    const stats = buildIntercompanyStats([])();
    expect(stats).toHaveLength(4);
  });
});
