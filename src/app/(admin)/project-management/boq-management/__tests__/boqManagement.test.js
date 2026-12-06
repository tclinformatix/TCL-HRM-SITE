import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { BOQ_MANAGEMENT_CONFIG } from '../config/module.config';
import {
  boqCreateSchema,
  boqEditSchema,
  normalizeBoqPayload,
} from '../config/form.config';
import {
  boqApi,
  boqHeaderBulkApi,
  BOQ_BASE_PATH,
  BOQ_UTILS_URL,
} from '../utils/boqApi';

describe('BOQ Management Module (PR 2D)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(BOQ_MANAGEMENT_CONFIG);

  testCrudApi(boqApi, {
    basePath: BOQ_BASE_PATH,
    utilsBasePath: BOQ_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  const validBoqCreate = {
    project: 'PRJ-001',
    project_work: 'PW-001',
    title: 'Phase 1 Civil Works BOQ',
  };

  testZodSchema(boqCreateSchema, {
    validPayload: validBoqCreate,
    invalidCases: [
      {
        description: 'missing project',
        payload: { ...validBoqCreate, project: '' },
        expectedPath: 'project',
      },
      {
        description: 'missing project work',
        payload: { ...validBoqCreate, project_work: '' },
        expectedPath: 'project_work',
      },
      {
        description: 'title shorter than 3 chars',
        payload: { ...validBoqCreate, title: 'AB' },
        expectedPath: 'title',
      },
    ],
  });

  const validBoqEdit = {
    title: 'Updated BOQ Header',
    status: 'approved',
  };

  testZodSchema(boqEditSchema, {
    validPayload: validBoqEdit,
    invalidCases: [
      {
        description: 'blank title',
        payload: { ...validBoqEdit, title: '   ' },
        expectedPath: 'title',
      },
      {
        description: 'unknown status',
        payload: { ...validBoqEdit, status: 'invalid' },
        expectedPath: 'status',
      },
    ],
  });

  it('configures ERP service flags, idParam, and MetadataBuilder filter keys', () => {
    expect(BOQ_MANAGEMENT_CONFIG.isHrm).toBe(false);
    expect(BOQ_MANAGEMENT_CONFIG.idParam).toBe('boqHeaderId');
    expect(BOQ_MANAGEMENT_CONFIG.filterKeys).toEqual([
      'erp_pm_projects_paged',
      'erp_boq_header_status',
    ]);
    expect(isErpPath(BOQ_BASE_PATH)).toBe(true);

    const projectCfg = getDropdownConfig('erp_pm_projects_paged');
    expect(projectCfg?.apiKey).toBe('projects');
    expect(projectCfg?.searchParam).toBe('projects_search');
    expect(projectCfg?.pageParam).toBe('projects_page');
    expect(projectCfg?.valueKey).toBe('project_code');

    const statusCfg = getDropdownConfig('erp_boq_header_status');
    expect(statusCfg?.isStatic).toBe(true);
    expect(statusCfg?.responseKey).toBe('boq_header_statuses');

    const workCfg = getDropdownConfig('erp_boq_project_work');
    expect(workCfg?.apiKey).toBe('project_works');
    expect(workCfg?.requiredDependencies).toEqual(['project_code']);
  });

  it('normalizes create and edit payloads cleanly', () => {
    expect(
      normalizeBoqPayload(
        { project: ' PRJ-1 ', project_work: ' PW-1 ', title: '  Civil BOQ  ', status: 'draft' },
        'create'
      )
    ).toEqual({
      project: 'PRJ-1',
      project_work: 'PW-1',
      title: 'Civil BOQ',
    });

    expect(
      normalizeBoqPayload({ title: '  Updated BOQ  ', status: 'pending' }, 'edit')
    ).toEqual({
      title: 'Updated BOQ',
      status: 'pending',
    });
  });

  it('calls custom previewCode, changeStatus, history, and ERP bulk endpoints', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ code: 'BOQ-001' });
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [] });

    await boqApi.previewCode({ project: 'PRJ-001', project_work: 'PW-001' });
    expect(postSpy).toHaveBeenCalledWith(`${BOQ_BASE_PATH}/preview-boq-header-code/`, {
      project: 'PRJ-001',
      project_work: 'PW-001',
    });

    await boqApi.changeStatus(15, 'approved');
    expect(postSpy).toHaveBeenCalledWith(`${BOQ_BASE_PATH}/15/change-status/`, {
      status: 'approved',
    });

    await boqApi.getHistory(15);
    expect(getSpy).toHaveBeenCalledWith(`${BOQ_BASE_PATH}/15/get-boq-header-history/`);

    await boqApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(`${BOQ_BASE_PATH}/get-boq-header-model-history/`, {
      params: {},
    });

    expect(boqHeaderBulkApi).toBeDefined();
    expect(typeof boqHeaderBulkApi.upload).toBe('function');
    expect(typeof boqHeaderBulkApi.options).toBe('function');
  });
});
