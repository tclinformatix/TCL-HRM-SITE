import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PROJECT_SIGNATORY_CONFIG } from '../config/module.config';
import {
  projectSignatoryCreateSchema,
  projectSignatoryEditSchema,
  extractSignatoryIds,
  normalizeProjectSignatoryPayload,
} from '../config/form.config';
import {
  projectSignatoryApi,
  PROJECT_SIGNATORY_BASE_PATH,
  PROJECT_SIGNATORY_UTILS_URL,
} from '../utils/projectSignatoryApi';

describe('Project Signatory Module (PR 2C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PROJECT_SIGNATORY_CONFIG);

  testCrudApi(projectSignatoryApi, {
    basePath: PROJECT_SIGNATORY_BASE_PATH,
    utilsBasePath: PROJECT_SIGNATORY_UTILS_URL,
    client: erpHttp,
    methods: ['getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(projectSignatoryCreateSchema, {
    validPayload: {
      project: 'PRJ-001',
      name: 'Project Manager Approval',
      signatories: ['EMP-101', 'EMP-102'],
    },
    invalidCases: [
      {
        description: 'missing project',
        payload: { project: '', name: 'Layer 1', signatories: ['EMP-101'] },
        expectedPath: 'project',
      },
      {
        description: 'missing layer name',
        payload: { project: 'PRJ-001', name: '  ', signatories: ['EMP-101'] },
        expectedPath: 'name',
      },
      {
        description: 'empty signatories list',
        payload: { project: 'PRJ-001', name: 'Layer 1', signatories: [] },
        expectedPath: 'signatories',
      },
    ],
  });

  it('short-circuits list fetch without project_pk and passes project_pk when selected', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [], count: 0 });

    const emptyRes = await projectSignatoryApi.get({ company_id: 'comp-1' });
    expect(getSpy).not.toHaveBeenCalled();
    expect(emptyRes).toMatchObject({ results: [], count: 0, current_page: 1, total_pages: 1 });

    await projectSignatoryApi.get({ project_pk: 'PRJ-001', page: 2, page_size: 10, search: 'PM' });
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_SIGNATORY_BASE_PATH}/fetch-project-signatory-layers/`,
      {
        params: {
          project_pk: 'PRJ-001',
          page: 2,
          page_size: 10,
          search: 'PM',
        },
      }
    );
  });

  it('calls ERP add-signatories, remove-signatories, history, and model-history endpoints', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await projectSignatoryApi.addSignatories(4, ['EMP-103']);
    expect(postSpy).toHaveBeenCalledWith(`${PROJECT_SIGNATORY_BASE_PATH}/4/add-signatories/`, {
      signatories: ['EMP-103'],
    });

    await projectSignatoryApi.removeSignatories(4, ['EMP-101']);
    expect(postSpy).toHaveBeenCalledWith(`${PROJECT_SIGNATORY_BASE_PATH}/4/remove-signatories/`, {
      signatories: ['EMP-101'],
    });

    await projectSignatoryApi.getHistory(4);
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_SIGNATORY_BASE_PATH}/4/get-project-signatory-layer-history/`
    );

    await projectSignatoryApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_SIGNATORY_BASE_PATH}/get-project-signatory-layer-model-history/`,
      { params: { company_id: 'comp-1' } }
    );
  });

  it('extracts signatory ids, normalizes payloads, and verifies registry contracts', () => {
    expect(PROJECT_SIGNATORY_CONFIG.isHrm).toBe(false);
    expect(PROJECT_SIGNATORY_CONFIG.filterKeys).toEqual(['erp_pm_signatory_project']);
    expect(getDropdownConfig('erp_pm_signatory_project')?.queryParamKey).toBe('project_pk');
    expect(getDropdownConfig('erp_pm_signatory_employee')?.valueKey).toBe('employee_id');
    expect(getDropdownConfig('erp_pm_signatory_employee')?.pageParam).toBe('employees_page');

    expect(
      extractSignatoryIds({
        signatories: [{ employee_id: 'EMP-1' }, { id: 'EMP-2' }, 'EMP-3'],
      })
    ).toEqual(['EMP-1', 'EMP-2', 'EMP-3']);

    expect(
      normalizeProjectSignatoryPayload({
        project: ' PRJ-1 ',
        name: ' Finance Review ',
        signatories: ['EMP-1', ' EMP-2 '],
      })
    ).toEqual({
      project: 'PRJ-1',
      name: 'Finance Review',
      signatories: ['EMP-1', 'EMP-2'],
    });

    expect(
      normalizeProjectSignatoryPayload(
        {
          project: 'PRJ-1',
          name: ' Finance Review ',
          signatories: ['EMP-1'],
        },
        { isEdit: true }
      )
    ).toEqual({
      name: 'Finance Review',
      signatories: ['EMP-1'],
    });

    expect(
      projectSignatoryEditSchema.safeParse({
        name: 'Layer 1',
        signatories: ['EMP-1'],
      }).success
    ).toBe(true);
  });
});
