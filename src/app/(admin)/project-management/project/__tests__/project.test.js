import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PROJECT_CONFIG } from '../config/module.config';
import { PROJECT_DETAIL_CONFIG } from '../config/detail.config';
import {
  projectCreateSchema,
  projectEditSchema,
  normalizeProjectPayload,
} from '../config/form.config';
import {
  projectApi,
  projectBulkApi,
  projectMasterBulkApi,
  PROJECT_BASE_PATH,
  PROJECT_UTILS_URL,
  PROJECT_EMPLOYEES_URL,
} from '../utils/projectApi';

describe('Project Module (PR 2C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PROJECT_CONFIG);

  testCrudApi(projectApi, {
    basePath: PROJECT_BASE_PATH,
    utilsBasePath: PROJECT_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(projectCreateSchema, {
    validPayload: {
      company: 'comp-1',
      project_type: '4',
      project_name: 'Dhaka Ring Road Phase 2',
      short_name: 'DRR-P2',
      project_value: '5000000.50',
      customer: '12',
      project_location: 'loc-uuid-1',
      manager: 'EMP-201',
    },
    invalidCases: [
      {
        description: 'project name shorter than 3 characters',
        payload: {
          project_type: '4',
          project_name: 'AB',
          project_location: 'loc-1',
        },
        expectedPath: 'project_name',
      },
      {
        description: 'missing project type',
        payload: {
          project_type: '',
          project_name: 'Valid Project Name',
          project_location: 'loc-1',
        },
        expectedPath: 'project_type',
      },
      {
        description: 'missing location',
        payload: {
          project_type: '4',
          project_name: 'Valid Project Name',
          project_location: '',
        },
        expectedPath: 'project_location',
      },
      {
        description: 'non-positive project value',
        payload: {
          project_type: '4',
          project_name: 'Valid Project Name',
          project_location: 'loc-1',
          project_value: '-100',
        },
        expectedPath: 'project_value',
      },
    ],
  });

  it('calls ERP statistics, employee search, history, and maps location/manager/projectType params', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await projectApi.get({
      companyId: 'comp-1',
      location_id: 'loc-1',
      manager_id: 'EMP-9',
      projectType: '3',
    });
    expect(getSpy).toHaveBeenCalledWith(`${PROJECT_BASE_PATH}/fetch-projects/`, {
      params: {
        company_id: 'comp-1',
        location: 'loc-1',
        manager: 'EMP-9',
        project_type: '3',
        page_size: 20,
      },
    });

    await projectApi.getStatistics('PRJ-001');
    expect(getSpy).toHaveBeenCalledWith(`${PROJECT_BASE_PATH}/PRJ-001/get-project-statistics/`);

    await projectApi.searchEmployees('comp-1', 'Rahim');
    expect(getSpy).toHaveBeenCalledWith(PROJECT_EMPLOYEES_URL, {
      params: { company_id: 'comp-1', search: 'Rahim' },
    });

    await projectApi.getHistory('PRJ-001');
    expect(getSpy).toHaveBeenCalledWith(`${PROJECT_BASE_PATH}/PRJ-001/get-project-history/`);

    await projectApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(`${PROJECT_BASE_PATH}/get-project-model-history/`, {
      params: { company_id: 'comp-1' },
    });

    expect(isErpPath(`${PROJECT_BASE_PATH}/bulk`)).toBe(true);
    expect(isErpPath(`${PROJECT_BASE_PATH}/master-bulk`)).toBe(true);
    expect(typeof projectBulkApi.upload).toBe('function');
    expect(typeof projectMasterBulkApi.upload).toBe('function');
  });

  it('verifies idParam/rowKey, dependent manager dropdown, detail guide, and payload normalization', () => {
    expect(PROJECT_CONFIG.isHrm).toBe(false);
    expect(PROJECT_CONFIG.idParam).toBe('projectId');
    expect(PROJECT_CONFIG.rowKey).toBe('project_code');
    expect(PROJECT_CONFIG.filterKeys).toEqual([
      'erp_pm_location',
      'erp_pm_project_type',
      'erp_pm_manager',
    ]);
    expect(PROJECT_DETAIL_CONFIG.guideId).toBe('project/detail');

    const locationDropdown = getDropdownConfig('erp_pm_location');
    const managerDropdown = getDropdownConfig('erp_pm_manager');
    expect(locationDropdown?.queryParamKey).toBe('location');
    expect(managerDropdown?.queryParamKey).toBe('manager');
    expect(managerDropdown?.requiredDependencies).toContain('location_id');
    expect(managerDropdown?.optionalDependencies?.erp_pm_location).toBe('location_id');

    expect(
      normalizeProjectPayload({
        project_type: '4',
        project_name: ' Bridge Project ',
        short_name: '',
        project_value: '250000',
        project_location: 'loc-1',
        manager: '',
        customer: '',
      })
    ).toEqual({
      project_type: '4',
      project_name: 'Bridge Project',
      short_name: null,
      project_value: 250000,
      project_location: 'loc-1',
      manager: null,
      customer: null,
    });

    expect(
      normalizeProjectPayload(
        {
          project_type: '4',
          project_name: ' Bridge Project Updated ',
          short_name: 'BP-1',
          project_value: '',
          project_location: 'loc-2',
          manager: 'EMP-5',
          customer: '9',
        },
        { isEdit: true }
      )
    ).toEqual({
      project_name: 'Bridge Project Updated',
      short_name: 'BP-1',
      project_value: null,
      project_location: 'loc-2',
      manager: 'EMP-5',
      customer: '9',
    });

    expect(
      projectEditSchema.safeParse({
        project_name: 'Bridge Project Updated',
        project_location: 'loc-2',
      }).success
    ).toBe(true);
  });

  it('exports PROJECT_DETAIL_WORKS_TAB and PROJECT_FORM_META contracts', async () => {
    const { PROJECT_DETAIL_WORKS_TAB } = await import('../config/module.config');
    const { PROJECT_FORM_META, getDefaultProjectValues } = await import('../config/form.config');

    expect(PROJECT_DETAIL_WORKS_TAB.rowKey).toBe('project_work_id');
    expect(PROJECT_DETAIL_WORKS_TAB.parentKey).toBe('project_code');
    expect(PROJECT_DETAIL_WORKS_TAB.requiresParentEdit).toBe(false);
    expect(PROJECT_DETAIL_WORKS_TAB.bulkUpload).toBe(true);

    expect(PROJECT_FORM_META.fetchDetail).toBe(true);
    const defaults = getDefaultProjectValues({
      project_code: 'PRJ-22',
      project_name: 'Harbor Terminal',
      short_name: 'HT',
      project_type: { id: 3, company: { id: 'co-5' } },
      project_location: { id: 'loc-9' },
      manager: { employee_id: 'EMP-88' },
      customer: 14,
      project_value: 950000,
    });
    expect(defaults).toEqual({
      company: 'co-5',
      project_type: '3',
      project_name: 'Harbor Terminal',
      short_name: 'HT',
      project_value: '950000',
      customer: '14',
      project_location: 'loc-9',
      manager: 'EMP-88',
    });
  });
});
