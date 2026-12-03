import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { COMPANY_DESIGNATION_CONFIG } from '../config/module.config';
import {
  buildDesignationOverviewSections,
  buildDesignationBottomSections,
  DESIGNATION_DETAIL_CONFIG,
} from '../config/detail.config';
import { companyDesignationApi, designationBulkApi } from '../utils/companyDesignationApi';
import {
  designationSchema,
  buildDesignationPayload,
} from '../schemas/designationSchema';

describe('Company Designation Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPANY_DESIGNATION_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys, bulk upload, and assignment permissions', () => {
      expect(COMPANY_DESIGNATION_CONFIG.filterKeys).toEqual([
        'department',
        'is_management',
        'is_executive',
      ]);
      expect(COMPANY_DESIGNATION_CONFIG.listPermissions).toEqual(
        expect.arrayContaining([
          'view',
          'create',
          'assign',
          'bulk-upload-excel',
          'bulk-upload-csv',
          'bulk-upload-json',
        ])
      );
      expect(COMPANY_DESIGNATION_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'assign', 'audit-view'])
      );
    });
  });

  testCrudApi(companyDesignationApi, {
    basePath: COMPANY_DESIGNATION_CONFIG.apiBasePath,
    methods: ['getById', 'create', 'update', 'delete'],
  });

  describe('Designation Specific Endpoints & Bulk Integration', () => {
    it('appends paginated=true when fetching list records', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      await companyDesignationApi.get({ companyId: '1', page: 2, search: 'lead' });
      expect(getSpy).toHaveBeenCalledWith(
        `${COMPANY_DESIGNATION_CONFIG.apiBasePath}/fetch-all/`,
        {
          params: expect.objectContaining({
            company_id: '1',
            page: 2,
            search: 'lead',
            paginated: 'true',
          }),
        }
      );
    });

    it('exposes designationBulkApi on bulk property and calls assign/remove endpoints', async () => {
      expect(companyDesignationApi.bulk).toBe(designationBulkApi);
      expect(companyDesignationApi.bulk.basePath).toBe(COMPANY_DESIGNATION_CONFIG.apiBasePath);
      expect(typeof companyDesignationApi.bulk.upload).toBe('function');
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ ok: true });
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);

      await companyDesignationApi.bulkCreate([{ title: 'Engineer' }]);
      await companyDesignationApi.assignEmployee({ designation_id: 2, employee_id: 'E1' });
      await companyDesignationApi.bulkAssignEmployees({ designation_id: 2, employee_ids: ['E1'] });
      await companyDesignationApi.removeEmployee({ designation_id: 2, employee_id: 'E1' });
      await companyDesignationApi.getEmployees(2);
      await companyDesignationApi.getByDepartment(5);

      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DESIGNATION_CONFIG.apiBasePath}/bulk-create/`,
        { designations: [{ title: 'Engineer' }] }
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DESIGNATION_CONFIG.apiBasePath}/assign-employee/`,
        { designation_id: 2, employee_id: 'E1' }
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DESIGNATION_CONFIG.apiBasePath}/bulk-assign/`,
        { designation_id: 2, employee_ids: ['E1'] }
      );
      expect(postSpy).toHaveBeenCalledWith(
        `${COMPANY_DESIGNATION_CONFIG.apiBasePath}/remove-employee-designation/`,
        { designation_id: 2, employee_id: 'E1' }
      );
      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_DESIGNATION_CONFIG.apiBasePath}/2/employees/`);
      expect(getSpy).toHaveBeenCalledWith(`${COMPANY_DESIGNATION_CONFIG.apiBasePath}/by-department/5/`);
    });
  });

  testZodSchema(designationSchema, {
    validPayload: {
      company: '1',
      title: 'Senior Software Engineer',
      designation_weight: 8,
      is_management: false,
      is_executive: false,
    },
    invalidCases: [
      {
        description: 'short title',
        payload: { company: '1', title: 'A', designation_weight: 0 },
        expectedPath: 'title',
        expectedError: 'at least 2',
      },
      {
        description: 'negative weight',
        payload: { company: '1', title: 'Engineer', designation_weight: -5 },
        expectedPath: 'designation_weight',
        expectedError: 'non-negative',
      },
    ],
  });

  describe('Payload & Detail Sections', () => {
    it('omits company on edit payload', () => {
      const createPayload = buildDesignationPayload({ company: '1', title: '  CTO  ', designation_weight: '10', is_executive: true });
      const editPayload = buildDesignationPayload({ company: '1', title: '  CTO  ', designation_weight: '10', is_executive: true }, { isEdit: true });
      expect(createPayload.company).toBe(1);
      expect(editPayload).not.toHaveProperty('company');
      expect(editPayload.title).toBe('CTO');
    });

    it('builds designation overview & bottom sections', () => {
      const top = buildDesignationOverviewSections({ title: 'CTO', is_executive: true });
      const bottom = buildDesignationBottomSections({ description: 'Leads technology' });
      expect(top[0].guideAnchor).toBe('designation/detail.overview');
      expect(bottom[0].guideAnchor).toBe('designation/detail.description');
      expect(DESIGNATION_DETAIL_CONFIG.title({ title: 'CTO' })).toBe('CTO');
    });
  });
});
