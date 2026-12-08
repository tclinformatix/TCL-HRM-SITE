import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { WORK_TYPE_CONFIG } from '../config/module.config';
import { WORK_TYPE_DETAIL_CONFIG } from '../config/detail.config';
import {
  workTypeCreateSchema,
  workTypeEditSchema,
  normalizeWorkTypePayload,
} from '../config/form.config';
import {
  workTypeApi,
  workTypeBulkApi,
  WORK_TYPE_BASE_PATH,
  WORK_TYPE_UTILS_URL,
} from '../utils/workTypeApi';

describe('Work Type Module (PR 2C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(WORK_TYPE_CONFIG);

  testCrudApi(workTypeApi, {
    basePath: WORK_TYPE_BASE_PATH,
    utilsBasePath: WORK_TYPE_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(workTypeCreateSchema, {
    validPayload: {
      company: 'comp-uuid-1',
      project: 'PRJ-001',
      work_type: 'Civil Works',
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', project: 'PRJ-001', work_type: 'Civil Works' },
        expectedPath: 'company',
      },
      {
        description: 'missing project',
        payload: { company: 'comp-uuid-1', project: '', work_type: 'Civil Works' },
        expectedPath: 'project',
      },
      {
        description: 'work type shorter than 2 characters',
        payload: { company: 'comp-uuid-1', project: 'PRJ-001', work_type: 'X' },
        expectedPath: 'work_type',
      },
    ],
  });

  it('calls ERP stats, history, model-history, and maps projectCode -> project_code', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await workTypeApi.getStats({ companyId: 'comp-1', projectCode: 'PRJ-1' });
    expect(getSpy).toHaveBeenCalledWith(`${WORK_TYPE_BASE_PATH}/get-work-type-statistics/`, {
      params: { company_id: 'comp-1', project_code: 'PRJ-1' },
    });

    await workTypeApi.get({ companyId: 'comp-1', projectCode: 'PRJ-1', page: 1 });
    expect(getSpy).toHaveBeenCalledWith(`${WORK_TYPE_BASE_PATH}/fetch-work-types/`, {
      params: { company_id: 'comp-1', project_code: 'PRJ-1', page: 1, page_size: 10 },
    });

    await workTypeApi.getHistory(5);
    expect(getSpy).toHaveBeenCalledWith(`${WORK_TYPE_BASE_PATH}/5/get-work-type-history/`);

    await workTypeApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(`${WORK_TYPE_BASE_PATH}/get-work-type-model-history/`, {
      params: { company_id: 'comp-1' },
    });

    expect(isErpPath(`${WORK_TYPE_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof workTypeBulkApi.upload).toBe('function');
  });

  it('normalizes create vs edit payloads and exposes dropdown/detail contracts', () => {
    expect(WORK_TYPE_CONFIG.isHrm).toBe(false);
    expect(WORK_TYPE_CONFIG.filterKeys).toEqual(['erp_pm_project']);
    expect(WORK_TYPE_DETAIL_CONFIG.guideId).toBe('work-type/detail');
    expect(getDropdownConfig('erp_pm_project')?.pageParam).toBe('projects_page');

    expect(
      normalizeWorkTypePayload({
        company: 'comp-1',
        project: 'PRJ-01',
        work_type: ' Mechanical ',
      })
    ).toEqual({
      company: 'comp-1',
      project: 'PRJ-01',
      work_type: 'Mechanical',
    });

    expect(
      normalizeWorkTypePayload(
        { company: 'comp-1', project: 'PRJ-01', work_type: ' Electrical ' },
        { isEdit: true }
      )
    ).toEqual({
      work_type: 'Electrical',
    });

    expect(workTypeEditSchema.safeParse({ work_type: 'Electrical' }).success).toBe(true);
  });

  it('exports declarative WORK_TYPE_FORM_CONFIG and WORK_TYPE_BREAKDOWNS_TAB contracts', async () => {
    const { WORK_TYPE_FORM_CONFIG } = await import('../config/form.config');
    const { WORK_TYPE_BREAKDOWNS_TAB } = await import('../config/module.config');

    expect(WORK_TYPE_FORM_CONFIG.fetchDetail).toBe(true);
    expect(WORK_TYPE_FORM_CONFIG.fields.find((f) => f.name === 'company')?.editDisabled).toBe(true);
    expect(
      WORK_TYPE_FORM_CONFIG.fields.find((f) => f.name === 'project_display')?.when({}, { isEdit: true })
    ).toBe(true);
    expect(
      WORK_TYPE_FORM_CONFIG.fields.find((f) => f.name === 'project')?.when({}, { isEdit: true })
    ).toBe(false);

    const hydrated = WORK_TYPE_FORM_CONFIG.initialValues({
      id: 7,
      company: { id: 'co-2', company_name: 'Nexora' },
      project: { project_code: 'PRJ-09', project_name: 'Metro Rail' },
      work_type: 'Piling',
    });
    expect(hydrated.company).toBe('co-2');
    expect(hydrated.project).toBe('PRJ-09');
    expect(hydrated.project_display).toBe('Metro Rail (PRJ-09)');

    expect(WORK_TYPE_BREAKDOWNS_TAB.parentKey).toBe('work_type_id');
    expect(WORK_TYPE_BREAKDOWNS_TAB.requiresParentEdit).toBe(false);
  });
});
