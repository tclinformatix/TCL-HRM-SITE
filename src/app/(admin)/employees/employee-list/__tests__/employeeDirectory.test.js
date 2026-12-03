import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { http } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';

vi.mock('@/utils/secureTokenManager', () => ({
  authenticatedFetch: vi.fn(),
}));

import { EMPLOYEE_DIRECTORY_CONFIG } from '../config/module.config';
import { employeeApi, employeeBulkApi } from '../utils/employeeApi';
import { employeeDetailAPI } from '../../[employeeId]/utils/employeeDetailApi';

describe('Employee Directory & Profile Module (Refactored Core Architecture)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(EMPLOYEE_DIRECTORY_CONFIG);

  describe('Module Configuration Spec', () => {
    it('declares filterKeys, detailGuideId, and scoped RBAC permissions', () => {
      expect(EMPLOYEE_DIRECTORY_CONFIG.filterKeys).toEqual([
        'location',
        'department',
        'designation_id',
        'status',
      ]);
      expect(EMPLOYEE_DIRECTORY_CONFIG.basePath).toBe('/employees');
      expect(EMPLOYEE_DIRECTORY_CONFIG.detailGuideId).toBe('employee/detail');
      expect(EMPLOYEE_DIRECTORY_CONFIG.listPermissions).toEqual(
        expect.arrayContaining([
          'view',
          'create',
          'export',
          'excel_export',
          'bulk-upload-excel',
          'bulk-upload-csv',
          'bulk-upload-json',
        ])
      );
      expect(EMPLOYEE_DIRECTORY_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view'])
      );
    });
  });

  testCrudApi(employeeApi, {
    basePath: EMPLOYEE_DIRECTORY_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'delete'],
  });

  describe('Directory & Export API Contracts', () => {
    const base = EMPLOYEE_DIRECTORY_CONFIG.apiBasePath;

    it('normalizes employee rows with id = employee_id on list fetch', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({
        count: 1,
        results: [{ employee_id: 'EMP-101', employee_full_name: 'Jane Doe' }],
      });

      const res = await employeeApi.get({
        company_id: '1',
        location: '3',
        department: '4',
        designation_id: '5',
        status: 'Active',
        page: 1,
      });

      expect(getSpy).toHaveBeenCalledWith(`${base}/fetch-employees/`, {
        params: {
          company_id: '1',
          location_id: '3',
          department_id: '4',
          designation_id: '5',
          status: 'Active',
          page: 1,
          page_size: 20,
        },
      });
      expect(res.results[0].id).toBe('EMP-101');
    });

    it('exposes bulk upload API and section histories', async () => {
      expect(employeeApi.bulk).toBe(employeeBulkApi);
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);

      await employeeApi.getStatusChangeHistory('EMP-101');
      expect(getSpy).toHaveBeenCalledWith(`${base}/EMP-101/status-change-history/`);

      await employeeApi.getPersonalInfoHistory('EMP-101');
      expect(getSpy).toHaveBeenCalledWith(`${base}/personal-information/EMP-101/history/`);

      await employeeApi.getNationalityInfoHistory();
      expect(getSpy).toHaveBeenCalledWith(`${base}/nationality-information/model-history/`);
    });

    it('calls authenticatedFetch for report exports', async () => {
      authenticatedFetch.mockResolvedValueOnce({ ok: true });
      await employeeApi.exportReport({ company_id: '1', report_type: 'employee_summary' });
      expect(authenticatedFetch).toHaveBeenCalledWith(
        expect.stringContaining(`${base}/export-report/?company_id=1&report_type=employee_summary`)
      );
    });
  });

  describe('Employee Detail Section APIs', () => {
    const root = '/api/employee/employee';

    it('handles basic details updates as JSON or FormData when photo included', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ ok: true });

      await employeeDetailAPI.updateBasicDetails('EMP-101', { employee_status: 'Active' });
      expect(patchSpy).toHaveBeenCalledWith(`${root}/EMP-101/update/`, {
        employee_status: 'Active',
      });

      const fakeFile = new Blob(['img'], { type: 'image/png' });
      await employeeDetailAPI.updateBasicDetails('EMP-101', { employee_status: 'Active' }, fakeFile);
      expect(patchSpy).toHaveBeenLastCalledWith(
        `${root}/EMP-101/update/`,
        expect.any(FormData)
      );
    });

    it('targets CRUD and history endpoints cleanly across profile sections', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({});
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({});
      const delSpy = vi.spyOn(http, 'delete').mockResolvedValue(null);

      await employeeDetailAPI.getPersonalDetails('EMP-101');
      expect(getSpy).toHaveBeenCalledWith(`${root}/personal-information/EMP-101/detail/`);

      await employeeDetailAPI.createPoliceCase({ employee: 'EMP-101', police_case_history: false });
      expect(postSpy).toHaveBeenCalledWith(`${root}/police-case-information/create/`, {
        employee: 'EMP-101',
        police_case_history: false,
      });

      await employeeDetailAPI.updateBankInfo('EMP-101', { bank_name: 'DBBL' });
      expect(patchSpy).toHaveBeenCalledWith(`${root}/bank-information/EMP-101/update/`, {
        bank_name: 'DBBL',
      });

      const delRes = await employeeDetailAPI.deleteContactDetails('EMP-101');
      expect(delSpy).toHaveBeenCalledWith(`${root}/contact-information/EMP-101/delete/`);
      expect(delRes).toBe(true);

      await employeeDetailAPI.getWorkShifts();
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/workshifts/get-workshifts/');
    });
  });
});
