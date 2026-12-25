import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { COMPANY_DEPARTMENT_TYPE_CONFIG } from '../config/module.config';
import { companyDepartmentTypeApi } from '../utils/companyDepartmentTypeApi';
import {
  departmentTypeSchema,
  buildDepartmentTypePayload,
} from '../schemas/departmentTypeSchema';

describe('Company Department Type Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPANY_DEPARTMENT_TYPE_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares modal-only CRUD permissions scoped to company', () => {
      expect(COMPANY_DEPARTMENT_TYPE_CONFIG.requireCompany).toBe(true);
      expect(COMPANY_DEPARTMENT_TYPE_CONFIG.hasDetailsPage).toBe(false);
      expect(COMPANY_DEPARTMENT_TYPE_CONFIG.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'update',
        'audit-view',
        'delete',
      ]);
    });
  });

  testCrudApi(companyDepartmentTypeApi, {
    basePath: COMPANY_DEPARTMENT_TYPE_CONFIG.apiBasePath,
    methods: ['get', 'create', 'update', 'delete'],
  });

  describe('getById fallback resolution', () => {
    it('falls back to list endpoint if direct detail endpoint fails', async () => {
      vi.spyOn(http, 'get').mockImplementation((url) => {
        if (url.includes('/fetch-all/')) {
          return Promise.resolve({ results: [{ id: 15, department_type: 'Technical' }] });
        }
        return Promise.reject(new Error('Not found'));
      });
      const rec = await companyDepartmentTypeApi.getById(15);
      expect(rec).toEqual({ id: 15, department_type: 'Technical' });
    });
  });

  testZodSchema(departmentTypeSchema, {
    validPayload: {
      company: '1',
      department_type: 'Operations',
      description: 'Core operational units',
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', department_type: 'Operations' },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'department type too short',
        payload: { company: '1', department_type: 'A' },
        expectedPath: 'department_type',
        expectedError: 'at least 2',
      },
    ],
  });

  it('builds trimmed payload cleanly', () => {
    expect(
      buildDepartmentTypePayload({
        company: '3',
        department_type: '  Engineering  ',
        description: '  R&D  ',
      })
    ).toEqual({
      company: 3,
      department_type: 'Engineering',
      description: 'R&D',
    });
  });
});
