import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { COMPANY_DEPARTMENT_CONFIG } from '../config/module.config';
import {
  buildCompanyDepartmentOverviewSections,
  buildCompanyDepartmentBottomSections,
  COMPANY_DEPARTMENT_DETAIL_CONFIG,
} from '../config/detail.config';
import { companyDepartmentApi, departmentBulkApi } from '../utils/companyDepartmentApi';
import {
  companyDepartmentSchema,
  buildCompanyDepartmentPayload,
} from '../schemas/departmentSchema';

describe('Company Department Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPANY_DEPARTMENT_CONFIG);

  describe('Module Configuration & Permissions Spec', () => {
    it('exposes bulk upload + assign permissions on list and assign on details', () => {
      expect(COMPANY_DEPARTMENT_CONFIG.listPermissions).toEqual(
        expect.arrayContaining([
          'view',
          'create',
          'assign',
          'bulk-upload-excel',
          'bulk-upload-csv',
          'bulk-upload-json',
        ])
      );
      expect(COMPANY_DEPARTMENT_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'assign', 'audit-view'])
      );
      expect(COMPANY_DEPARTMENT_CONFIG.filterKeys).toEqual(['location', 'department_type']);
    });
  });

  testCrudApi(companyDepartmentApi, {
    basePath: COMPANY_DEPARTMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('Department Action & Bulk Endpoints', () => {
    it('wires departmentBulkApi directly onto basePath without extra /bulk suffix', () => {
      expect(companyDepartmentApi.bulk).toBe(departmentBulkApi);
      expect(companyDepartmentApi.bulk.basePath).toBe(COMPANY_DEPARTMENT_CONFIG.apiBasePath);
      expect(typeof companyDepartmentApi.bulk.upload).toBe('function');
      expect(typeof companyDepartmentApi.bulk.downloadTemplate).toBe('function');
      expect(typeof companyDepartmentApi.bulk.history).toBe('function');
    });

    it('calls bulkCreate, assignEmployee, bulkAssignEmployees, and removeEmployees', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ ok: true });
      await companyDepartmentApi.bulkCreate([{ name: 'QA' }]);
      await companyDepartmentApi.assignEmployee({ department_id: 1, employee_id: 'E1' });
      await companyDepartmentApi.bulkAssignEmployees({ department_id: 1, employee_ids: ['E1', 'E2'] });
      await companyDepartmentApi.removeEmployees({ department_id: 1, employee_ids: ['E1'] });

      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DEPARTMENT_CONFIG.apiBasePath}/bulk-create/`,
        { departments: [{ name: 'QA' }] }
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DEPARTMENT_CONFIG.apiBasePath}/assign-employee/`,
        { department_id: 1, employee_id: 'E1' }
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DEPARTMENT_CONFIG.apiBasePath}/bulk-assign/`,
        { department_id: 1, employee_ids: ['E1', 'E2'] }
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DEPARTMENT_CONFIG.apiBasePath}/remove-employees/`,
        { department_id: 1, employee_ids: ['E1'] }
      );
    });
  });

  testZodSchema(companyDepartmentSchema, {
    validPayload: {
      company: '1',
      name: 'Software Engineering',
      department_id_prefix: '101',
      department_type: [1],
    },
    invalidCases: [
      {
        description: 'empty department_type array',
        payload: { company: '1', name: 'Engineering', department_id_prefix: '101', department_type: [] },
        expectedPath: 'department_type',
        expectedError: 'At least one Department Type',
      },
      {
        description: 'non-numeric prefix',
        payload: { company: '1', name: 'Engineering', department_id_prefix: 'abc', department_type: [1] },
        expectedPath: 'department_id_prefix',
        expectedError: 'non-negative integer',
      },
    ],
  });

  describe('Payload & Detail Section Builders', () => {
    it('coerces IDs properly', () => {
      const payload = buildCompanyDepartmentPayload({
        company: '2',
        name: '  Product  ',
        department_id_prefix: '5',
        location: '4',
        parent_department: '',
        department_type: ['1', '3'],
      });
      expect(payload).toMatchObject({
        company: 2,
        name: 'Product',
        department_id_prefix: 5,
        location: 4,
        parent_department: null,
        department_type: [1, 3],
      });
    });

    it('builds detail sections cleanly', () => {
      const top = buildCompanyDepartmentOverviewSections({ name: 'Eng', department_code: 'DEP-1' });
      const bottom = buildCompanyDepartmentBottomSections({ description: 'Builds apps' });
      expect(top[0].guideAnchor).toBe('company-department/detail.overview');
      expect(bottom[0].guideAnchor).toBe('company-department/detail.description');
      expect(COMPANY_DEPARTMENT_DETAIL_CONFIG.title({ name: 'Eng' })).toBe('Eng');
    });
  });
});
