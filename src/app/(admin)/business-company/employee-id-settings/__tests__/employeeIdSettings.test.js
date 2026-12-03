import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_ID_SETTINGS_CONFIG } from '../config/module.config';
import {
  buildEmployeeIdSettingsDetailsSections,
  EMPLOYEE_ID_SETTINGS_DETAIL_CONFIG,
} from '../config/detail.config';
import {
  employeeIdSettingsApi,
  simulateEmployeeIdPreview,
  extractUtilsDropdownOptions,
} from '../utils/employeeIdSettingsApi';
import {
  employeeIdSettingsSchema,
  buildEmployeeIdSettingsPayload,
} from '../schemas/employeeIdSettingsSchema';

describe('Employee ID Settings Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_ID_SETTINGS_CONFIG);

  describe('Module Configuration Spec', () => {
    it('exposes filterKeys, listPermissions, and detailsPermissions including diagnostics', () => {
      expect(EMPLOYEE_ID_SETTINGS_CONFIG.filterKeys).toEqual(['id_format', 'is_active']);
      expect(EMPLOYEE_ID_SETTINGS_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'preview', 'generate', 'analysis'])
      );
      expect(EMPLOYEE_ID_SETTINGS_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'preview', 'generate', 'analysis'])
      );
    });
  });

  testCrudApi(employeeIdSettingsApi, {
    basePath: EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  describe('Diagnostic & Generator Endpoints + Helpers', () => {
    it('calls preview, generate, analyze, validate, and syncWithData endpoints', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ ok: true });
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });

      await employeeIdSettingsApi.preview({ location_id: '1' });
      await employeeIdSettingsApi.generate({ location_id: '1' });
      await employeeIdSettingsApi.analyze(5);
      await employeeIdSettingsApi.analyzeSpecific({ location_id: '1' });
      await employeeIdSettingsApi.validate(5);
      await employeeIdSettingsApi.syncWithData(5);
      await employeeIdSettingsApi.validateEmployeeId({ employee_id: 'TCL001' });

      expect(postSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/preview/`, { location_id: '1' });
      expect(postSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/generate-employee-id/`, { location_id: '1' });
      expect(getSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/5/analyze-existing-ids/`);
      expect(postSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/analyze-specific-combination/`, { location_id: '1' });
      expect(postSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/5/validate-settings/`);
      expect(postSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/5/sync-with-existing-data/`);
      expect(postSpy).toHaveBeenCalledWith(`${EMPLOYEE_ID_SETTINGS_CONFIG.apiBasePath}/validate-employee-id/`, { employee_id: 'TCL001' });
    });

    it('provides fallback id_format tuples when static utils omits them', async () => {
      vi.spyOn(http, 'get').mockResolvedValue({});
      const res = await employeeIdSettingsApi.getUtils({ static: 'true' });
      expect(Array.isArray(res.id_format)).toBe(true);
      expect(res.id_format.length).toBeGreaterThan(5);
    });

    it('simulates ID previews accurately across padding and casing', () => {
      expect(
        simulateEmployeeIdPreview(
          {
            use_company_prefix: true,
            use_location_prefix: true,
            use_department_prefix: false,
            id_format: '{company_prefix}-{location_prefix}-{id_number}',
            id_length: 4,
            padding_type: '0',
            starting_number: 7,
            case_format: 'upper',
          },
          { companyPrefix: 'tcl', locationPrefix: 'dhk' }
        )
      ).toBe('TCL-DHK-0007');
    });

    it('extractUtilsDropdownOptions normalizes paginated & array locations/departments', () => {
      const { locations, departments } = extractUtilsDropdownOptions({
        locations: { results: [{ id: 1, name: 'HQ', location_id_prefix: 'HQ' }] },
        departments: [{ id: 2, name: 'IT', department_code: 'DEP-IT' }],
      });
      expect(locations[0]).toMatchObject({ value: '1', prefix: 'HQ' });
      expect(departments[0]).toMatchObject({ value: '2', prefix: 'DEP-IT' });
    });
  });

  testZodSchema(employeeIdSettingsSchema, {
    validPayload: {
      company: '1',
      use_company_prefix: true,
      use_location_prefix: true,
      use_department_prefix: false,
      id_format: '{company_prefix}{location_prefix}{id_number}',
      id_length: 4,
      padding_type: '0',
      starting_number: 1,
      separator: '-',
      case_format: 'upper',
    },
    invalidCases: [
      {
        description: 'template missing {id_number}',
        payload: { company: '1', use_company_prefix: true, use_location_prefix: false, use_department_prefix: false, id_format: '{company_prefix}', id_length: 4, starting_number: 1 },
        expectedPath: 'id_format',
        expectedError: '{id_number}',
      },
      {
        description: 'template references disabled prefix',
        payload: { company: '1', use_company_prefix: false, use_location_prefix: true, use_department_prefix: false, id_format: '{company_prefix}{id_number}', id_length: 4, starting_number: 1 },
        expectedPath: 'id_format',
        expectedError: 'Use Company Prefix',
      },
      {
        description: 'id_length exceeds max 10',
        payload: { company: '1', use_company_prefix: false, use_location_prefix: false, use_department_prefix: false, id_format: '{id_number}', id_length: 12, starting_number: 1 },
        expectedPath: 'id_length',
        expectedError: 'exceed 10',
      },
    ],
  });

  it('builds create/edit payloads and detail sections cleanly', () => {
    const editPayload = buildEmployeeIdSettingsPayload(
      { company: '1', id_format: '{id_number}', id_length: 5, starting_number: 10 },
      { isEdit: true }
    );
    expect(editPayload).not.toHaveProperty('company');
    expect(editPayload.id_length).toBe(5);

    const sections = buildEmployeeIdSettingsDetailsSections({
      company_name: 'TCL',
      id_format: '{company_prefix}{id_number}',
      is_active: true,
    });
    expect(sections[0].guideAnchor).toBe('employee-id-settings/detail.config');
    expect(EMPLOYEE_ID_SETTINGS_DETAIL_CONFIG.status({ is_active: true })).toBe('ACTIVE');
  });
});
