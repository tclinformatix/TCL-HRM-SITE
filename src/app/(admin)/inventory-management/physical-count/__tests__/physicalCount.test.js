import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PHYSICAL_COUNT_CONFIG } from '../config/module.config';
import { PHYSICAL_COUNT_DETAIL_CONFIG } from '../config/detail.config';
import {
  PHYSICAL_COUNT_CREATE_SCHEMA,
  GENERATE_ADJUSTMENT_SCHEMA,
} from '../config/form.config';
import {
  physicalCountApi,
  PHYSICAL_COUNT_BASE_PATH,
  PHYSICAL_COUNT_UTILS_URL,
} from '../../stock-adjustment/utils/physicalCountApi';

describe('Physical Count Module (PR 3C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PHYSICAL_COUNT_CONFIG);

  testCrudApi(physicalCountApi, {
    basePath: PHYSICAL_COUNT_BASE_PATH,
    utilsBasePath: PHYSICAL_COUNT_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  testZodSchema(PHYSICAL_COUNT_CREATE_SCHEMA, {
    validPayload: {
      warehouse_id: '3',
      count_date: '2026-12-01',
      remarks: 'Month-end cycle count',
      lines: [
        { item_id: '10', counted_quantity: 25, remarks: '' },
        { item_id: '11', counted_quantity: 0, remarks: 'Empty bin' },
      ],
    },
    invalidCases: [
      {
        description: 'missing warehouse_id',
        payload: {
          warehouse_id: '',
          count_date: '2026-12-01',
          lines: [{ item_id: '10', counted_quantity: 5 }],
        },
        expectedPath: 'warehouse_id',
      },
      {
        description: 'empty lines array',
        payload: { warehouse_id: '3', count_date: '2026-12-01', lines: [] },
        expectedPath: 'lines',
      },
      {
        description: 'duplicate items in lines',
        payload: {
          warehouse_id: '3',
          count_date: '2026-12-01',
          lines: [
            { item_id: '10', counted_quantity: 5 },
            { item_id: '10', counted_quantity: 7 },
          ],
        },
        expectedPath: 'lines.1.item_id',
      },
    ],
  });

  testZodSchema(GENERATE_ADJUSTMENT_SCHEMA, {
    validPayload: { cost_center_id: '4', adjustment_date: '2026-12-05' },
    invalidCases: [
      {
        description: 'missing adjustment_date',
        payload: { cost_center_id: '4', adjustment_date: '' },
        expectedPath: 'adjustment_date',
      },
    ],
  });

  it('calls snapshot, generate-adjustment, and history endpoints via erpHttp', async () => {
    expect(isErpPath(PHYSICAL_COUNT_BASE_PATH)).toBe(true);
    expect(PHYSICAL_COUNT_CONFIG.featureKey).toBe(FEATURE_KEYS.PHYSICAL_COUNT);
    expect(PHYSICAL_COUNT_DETAIL_CONFIG.guideId).toBe('physical-count/detail');

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});

    await physicalCountApi.getUtils(1, '3');
    expect(getSpy).toHaveBeenCalledWith(PHYSICAL_COUNT_UTILS_URL, {
      params: {
        company_id: 1,
        static: 'true',
        warehouses: 'true',
        cost_center: 'true',
        warehouse_id: '3',
        available_items: 'true',
      },
    });

    await physicalCountApi.takeSnapshot(14);
    expect(postSpy).toHaveBeenCalledWith(`${PHYSICAL_COUNT_BASE_PATH}/14/snapshot/`, {});

    await physicalCountApi.generateAdjustment(14, {
      cost_center_id: '4',
      adjustment_date: '2026-12-05',
    });
    expect(postSpy).toHaveBeenCalledWith(`${PHYSICAL_COUNT_BASE_PATH}/14/generate-adjustment/`, {
      cost_center_id: '4',
      adjustment_date: '2026-12-05',
    });

    await physicalCountApi.getHistory(14);
    await physicalCountApi.getModelHistory({ company_id: 1 });
    await physicalCountApi.getLineHistory(5);
    await physicalCountApi.getLineModelHistory({ company_id: 1 });
    expect(getSpy).toHaveBeenCalledWith(`${PHYSICAL_COUNT_BASE_PATH}/14/get-history/`);
    expect(getSpy).toHaveBeenCalledWith(`${PHYSICAL_COUNT_BASE_PATH}/get-model-history/`, {
      params: { company_id: 1 },
    });
  });

  it('uses singular cost_center key in DROPDOWN_REGISTRY matching backend MetadataBuilder', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_pc_cost_center).toMatchObject({
      apiKey: 'cost_center',
      responseKey: 'cost_center',
      searchParam: 'cost_center_search',
      pageParam: 'cost_center_page',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_pc_status).toMatchObject({
      isStatic: true,
      responseKey: 'physical_count_status',
      queryParamKey: 'status',
    });
  });
});
