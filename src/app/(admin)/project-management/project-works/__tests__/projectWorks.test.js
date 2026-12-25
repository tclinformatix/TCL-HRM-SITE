import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PROJECT_WORKS_CONFIG } from '../config/module.config';
import {
  projectWorkCreateSchema,
  projectWorkEditSchema,
  normalizeProjectWorkPayload,
} from '../config/form.config';
import {
  projectWorkApi,
  projectWorkBulkApi,
  PROJECT_WORK_BASE_PATH,
  PROJECT_WORK_UTILS_URL,
} from '../utils/projectWorkApi';

describe('Project Works Module (PR 2C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PROJECT_WORKS_CONFIG);

  testCrudApi(projectWorkApi, {
    basePath: PROJECT_WORK_BASE_PATH,
    utilsBasePath: PROJECT_WORK_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(projectWorkCreateSchema, {
    validPayload: {
      company: 'comp-1',
      project: 'PRJ-001',
      project_work_name: 'Foundation Phase 1',
      expected_delivery_date: '2099-12-31',
      parent_work: '',
    },
    invalidCases: [
      {
        description: 'missing project',
        payload: { project: '', project_work_name: 'Foundation Phase 1' },
        expectedPath: 'project',
      },
      {
        description: 'work name shorter than 2 characters',
        payload: { project: 'PRJ-001', project_work_name: 'A' },
        expectedPath: 'project_work_name',
      },
      {
        description: 'past expected delivery date on create',
        payload: {
          project: 'PRJ-001',
          project_work_name: 'Foundation Phase 1',
          expected_delivery_date: '2000-01-01',
        },
        expectedPath: 'expected_delivery_date',
      },
    ],
  });

  it('calls ERP change-status, history, model-history, and maps paramKeyMap', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await projectWorkApi.updateStatus('PW-001', 'in_progress');
    expect(postSpy).toHaveBeenCalledWith(`${PROJECT_WORK_BASE_PATH}/PW-001/change-status/`, {
      status: 'in_progress',
    });

    await projectWorkApi.get({
      companyId: 'comp-1',
      projectCode: 'PRJ-001',
      parentWork: 'PW-000',
      status: 'pending',
    });
    expect(getSpy).toHaveBeenCalledWith(`${PROJECT_WORK_BASE_PATH}/fetch-project-works/`, {
      params: {
        company_id: 'comp-1',
        project_code: 'PRJ-001',
        parent_work: 'PW-000',
        status: 'pending',
        page_size: 10,
      },
    });

    await projectWorkApi.getHistory('PW-001');
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_WORK_BASE_PATH}/PW-001/get-project-works-history/`
    );

    await projectWorkApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_WORK_BASE_PATH}/get-project-works-model-history/`,
      { params: { company_id: 'comp-1' } }
    );

    expect(isErpPath(`${PROJECT_WORK_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof projectWorkBulkApi.upload).toBe('function');
  });

  it('normalizes create and edit payloads and exposes rowKey/dropdown contracts', () => {
    expect(PROJECT_WORKS_CONFIG.isHrm).toBe(false);
    expect(PROJECT_WORKS_CONFIG.rowKey).toBe('project_work_id');
    expect(PROJECT_WORKS_CONFIG.hasDetailsPage).toBe(false);
    expect(PROJECT_WORKS_CONFIG.filterKeys).toEqual([
      'erp_pm_project',
      'erp_pm_project_work',
      'erp_pm_project_work_status',
    ]);

    const pwDropdown = getDropdownConfig('erp_pm_project_work');
    expect(pwDropdown?.searchParam).toBe('project_work_search');
    expect(pwDropdown?.pageParam).toBe('project_works_page');
    expect(pwDropdown?.valueKey).toBe('project_work_id');

    expect(
      normalizeProjectWorkPayload({
        project: 'PRJ-01',
        project_work_name: ' Superstructure ',
        expected_delivery_date: '',
        parent_work: 'PW-01',
      })
    ).toEqual({
      project: 'PRJ-01',
      project_work_name: 'Superstructure',
      expected_delivery_date: null,
      parent_work: 'PW-01',
    });

    expect(
      normalizeProjectWorkPayload(
        {
          project: 'PRJ-01',
          project_work_name: ' Superstructure Updated ',
          project_work_status: 'in_progress',
          expected_delivery_date: '2026-12-31',
          parent_work: '',
        },
        { isEdit: true }
      )
    ).toEqual({
      project_work_name: 'Superstructure Updated',
      project_work_status: 'in_progress',
      expected_delivery_date: '2026-12-31',
      parent_work: null,
    });

    expect(
      projectWorkEditSchema.safeParse({
        project_work_name: 'Updated Work',
        project_work_status: 'completed',
      }).success
    ).toBe(true);
  });
});
