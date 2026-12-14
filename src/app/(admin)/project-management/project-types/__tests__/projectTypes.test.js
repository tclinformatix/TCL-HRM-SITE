import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { PROJECT_TYPES_CONFIG } from '../config/module.config';
import { PROJECT_TYPES_DETAIL_CONFIG } from '../config/detail.config';
import {
  projectTypeCreateSchema,
  projectTypeEditSchema,
  normalizeProjectTypePayload,
} from '../config/form.config';
import {
  projectTypeApi,
  projectTypeBulkApi,
  PROJECT_TYPE_BASE_PATH,
  PROJECT_TYPE_UTILS_URL,
} from '../utils/projectTypeApi';

describe('Project Types Module (PR 2C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(PROJECT_TYPES_CONFIG);

  testCrudApi(projectTypeApi, {
    basePath: PROJECT_TYPE_BASE_PATH,
    utilsBasePath: PROJECT_TYPE_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(projectTypeCreateSchema, {
    validPayload: {
      company: 'comp-uuid-1',
      type_name: 'Infrastructure',
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', type_name: 'Infrastructure' },
        expectedPath: 'company',
      },
      {
        description: 'type name shorter than 2 characters',
        payload: { company: 'comp-uuid-1', type_name: 'A' },
        expectedPath: 'type_name',
      },
    ],
  });

  it('calls ERP history and model-history endpoints and registers bulk API on ERP path', async () => {
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});

    await projectTypeApi.getHistory(12);
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_TYPE_BASE_PATH}/12/get-project-type-history/`
    );

    await projectTypeApi.getModelHistory({ company_id: 'comp-1' });
    expect(getSpy).toHaveBeenCalledWith(
      `${PROJECT_TYPE_BASE_PATH}/get-project-type-model-history/`,
      { params: { company_id: 'comp-1' } }
    );

    expect(isErpPath(`${PROJECT_TYPE_BASE_PATH}/bulk`)).toBe(true);
    expect(typeof projectTypeBulkApi.upload).toBe('function');
    expect(typeof projectTypeBulkApi.history).toBe('function');
  });

  it('normalizes create and edit payloads and exposes detail guide contract', () => {
    expect(PROJECT_TYPES_CONFIG.isHrm).toBe(false);
    expect(PROJECT_TYPES_CONFIG.bulkUpload).toBe(true);
    expect(PROJECT_TYPES_DETAIL_CONFIG.guideId).toBe('project-types/detail');

    expect(
      normalizeProjectTypePayload({ company: ' comp-1 ', type_name: ' Residential ' })
    ).toEqual({
      company: 'comp-1',
      type_name: 'Residential',
    });

    expect(
      normalizeProjectTypePayload(
        { company: 'comp-1', type_name: ' Commercial ' },
        { isEdit: true }
      )
    ).toEqual({
      type_name: 'Commercial',
    });

    expect(projectTypeEditSchema.safeParse({ type_name: 'Commercial' }).success).toBe(true);
  });

  it('exports declarative PROJECT_TYPES_FORM_CONFIG and PROJECT_TYPE_PROJECTS_TAB contracts', async () => {
    const { PROJECT_TYPES_FORM_CONFIG } = await import('../config/form.config');
    const { PROJECT_TYPE_PROJECTS_TAB } = await import('../config/module.config');

    expect(PROJECT_TYPES_FORM_CONFIG.fetchDetail).toBe(true);
    expect(PROJECT_TYPES_FORM_CONFIG.fields.find((f) => f.name === 'company')?.editDisabled).toBe(
      true
    );
    const hydrated = PROJECT_TYPES_FORM_CONFIG.initialValues({
      id: 4,
      company: { id: 'co-1', company_name: 'TCL' },
      type_name: 'Marine',
    });
    expect(hydrated).toEqual({ company: 'co-1', type_name: 'Marine' });

    expect(PROJECT_TYPE_PROJECTS_TAB.parentKey).toBe('project_type');
    expect(PROJECT_TYPE_PROJECTS_TAB.rowKey).toBe('project_code');
    expect(PROJECT_TYPE_PROJECTS_TAB.requiresParentEdit).toBe(false);
  });
});
