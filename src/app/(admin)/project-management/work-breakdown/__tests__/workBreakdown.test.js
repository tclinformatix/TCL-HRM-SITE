import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { WORK_BREAKDOWN_CONFIG } from '../config/module.config';
import { WORK_BREAKDOWN_DETAIL_CONFIG } from '../config/detail.config';
import {
  workBreakdownCreateSchema,
  workBreakdownEditSchema,
  normalizeWorkBreakdownPayload,
} from '../config/form.config';
import {
  workBreakdownApi,
  workBreakdownBulkApi,
  WORK_BREAKDOWN_BASE_PATH,
  WORK_BREAKDOWN_UTILS_URL,
} from '../utils/workBreakdownApi';

describe('Work Breakdown Module (PR 2C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(WORK_BREAKDOWN_CONFIG);

  testCrudApi(workBreakdownApi, {
    basePath: WORK_BREAKDOWN_BASE_PATH,
    utilsBasePath: WORK_BREAKDOWN_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(workBreakdownCreateSchema, {
    validPayload: {
      company: 'comp-1',
      project: 'PRJ-01',
      work_type: '7',
      parent: '3',
      name: 'Piling & Excavation',
    },
    invalidCases: [
      {
        description: 'missing work_type',
        payload: { work_type: '', name: 'Piling' },
        expectedPath: 'work_type',
      },
      {
        description: 'missing name',
        payload: { work_type: '7', name: '   ' },
        expectedPath: 'name',
      },
    ],
  });

  it('calls ERP stats, history, model-history, and maps projectCode & workTypeId params', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await workBreakdownApi.getStats({ companyId: 'comp-1', projectCode: 'PRJ-01' });
    expect(getSpy).toHaveBeenCalledWith(
      `${WORK_BREAKDOWN_BASE_PATH}/get-work-breakdown-statistics/`,
      { params: { company_id: 'comp-1', project_code: 'PRJ-01' } }
    );

    await workBreakdownApi.get({
      companyId: 'comp-1',
      projectCode: 'PRJ-01',
      workTypeId: '7',
      parent_id: 2,
    });
    expect(getSpy).toHaveBeenCalledWith(`${WORK_BREAKDOWN_BASE_PATH}/fetch-work-breakdowns/`, {
      params: {
        company_id: 'comp-1',
        project_code: 'PRJ-01',
        work_type_id: '7',
        parent_id: 2,
        page_size: 10,
      },
    });

    await workBreakdownApi.getHistory(9);
    expect(getSpy).toHaveBeenCalledWith(
      `${WORK_BREAKDOWN_BASE_PATH}/9/get-work-breakdown-history/`
    );

    await workBreakdownApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${WORK_BREAKDOWN_BASE_PATH}/get-work-breakdown-model-history/`,
      { params: { company_id: 'comp-1' } }
    );

    expect(isErpPath(`${WORK_BREAKDOWN_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof workBreakdownBulkApi.upload).toBe('function');
  });

  it('preserves parent/work_type on PATCH by sending only name on edit', () => {
    expect(WORK_BREAKDOWN_CONFIG.isHrm).toBe(false);
    expect(WORK_BREAKDOWN_CONFIG.filterKeys).toEqual([
      'erp_pm_project',
      'erp_pm_work_type',
      'erp_pm_work_breakdown',
    ]);
    expect(WORK_BREAKDOWN_DETAIL_CONFIG.guideId).toBe('work-breakdown/detail');

    const wbDropdown = getDropdownConfig('erp_pm_work_breakdown');
    expect(wbDropdown?.searchParam).toBe('work_breakdown_search');
    expect(wbDropdown?.pageParam).toBe('work_breakdown_page');

    // Create payload converts ids to numbers / null
    expect(
      normalizeWorkBreakdownPayload({
        work_type: '7',
        parent: '',
        name: ' Substructure ',
      })
    ).toEqual({
      name: 'Substructure',
      work_type: 7,
      parent: null,
    });

    expect(
      normalizeWorkBreakdownPayload({
        work_type: '7',
        parent: '15',
        name: ' Footing ',
      })
    ).toEqual({
      name: 'Footing',
      work_type: 7,
      parent: 15,
    });

    // Regression test: edit MUST NOT send parent: null or detach child nodes
    expect(
      normalizeWorkBreakdownPayload(
        { work_type: '7', parent: '', name: ' Renamed Node ' },
        { isEdit: true }
      )
    ).toEqual({
      name: 'Renamed Node',
    });

    expect(workBreakdownEditSchema.safeParse({ name: 'Renamed Node' }).success).toBe(true);
  });
});
