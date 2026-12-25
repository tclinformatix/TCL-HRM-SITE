import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { http } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/utils/secureTokenManager', () => ({
  authenticatedFetch: vi.fn(),
}));

import { EMPLOYEE_DIRECTORY_CONFIG } from '../config/module.config';
import { employeeApi, employeeBulkApi } from '../utils/employeeApi';
import { employeeDetailAPI } from '../../[employeeId]/utils/employeeDetailApi';
import { useEmployeeProfileData } from '../../[employeeId]/hooks/useEmployeeProfileData';

const createDeferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const flushPromises = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
};

const waitUntil = async (predicate, { timeoutMs = 1000 } = {}) => {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() >= deadline) break;
    await flushPromises();
  }
};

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

      authenticatedFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ employee_id: 'EMP-101' }), { status: 200 })
      );
      const personalRes = await employeeDetailAPI.getPersonalDetails('EMP-101');
      expect(personalRes).toEqual({ employee_id: 'EMP-101' });
      expect(authenticatedFetch).toHaveBeenCalledWith(
        expect.stringContaining(`${root}/personal-information/EMP-101/detail/`),
        { method: 'GET' }
      );

      authenticatedFetch.mockResolvedValueOnce(new Response('Not found', { status: 404 }));
      expect(await employeeDetailAPI.getMedicalHistory('EMP-101')).toBeNull();

      authenticatedFetch.mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: 'No EmployeeSalaryStructure matches the given query.' }),
          { status: 400 }
        )
      );
      expect(await employeeDetailAPI.getSalaryStructureAssignment('EMP-101')).toBeNull();

      authenticatedFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Invalid query parameter' }), { status: 400 })
      );
      await expect(employeeDetailAPI.getSalaryStructureAssignment('EMP-101')).rejects.toMatchObject({
        status: 400,
      });

      authenticatedFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Database unavailable' }), { status: 500 })
      );
      await expect(employeeDetailAPI.getMedicalHistory('EMP-101')).rejects.toMatchObject({
        message: 'Database unavailable',
        status: 500,
      });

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

  describe('useEmployeeProfileData Loading & Subsection Error Semantics', () => {
    let root = null;
    let container = null;

    afterEach(async () => {
      if (root) {
        await act(async () => {
          root.unmount();
        });
      }
      container?.remove();
      root = null;
      container = null;
    });

    const mountProfileHook = async (employeeId, activeTab) => {
      const latest = { current: null };
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });

      function Probe() {
        latest.current = useEmployeeProfileData(employeeId, activeTab);
        return null;
      }

      container = document.createElement('div');
      document.body.appendChild(container);
      root = createRoot(container);

      await act(async () => {
        root.render(
          React.createElement(
            QueryClientProvider,
            { client: queryClient },
            React.createElement(Probe)
          )
        );
      });

      return latest;
    };

    it('keeps sectionLoading and loading true until active subsection settles, then allows confirmed 404 absence', async () => {
      vi.spyOn(employeeApi, 'getById').mockResolvedValue({
        employee_id: 'EMP-201',
        employee_full_name: 'Test Employee',
      });
      const medicalDeferred = createDeferred();
      vi.spyOn(employeeDetailAPI, 'getMedicalHistory').mockReturnValue(medicalDeferred.promise);
      vi.spyOn(employeeDetailAPI, 'getPoliceCase').mockResolvedValue(null);

      const latest = await mountProfileHook('EMP-201', 'compliance_health');
      await waitUntil(() => !latest.current?.baseLoading);

      // Base record loaded, medical history subsection is still in flight
      expect(latest.current.baseLoading).toBe(false);
      expect(latest.current.sectionLoading).toBe(true);
      expect(latest.current.loading).toBe(true);
      expect(latest.current.sectionError).toBeNull();

      await act(async () => {
        medicalDeferred.resolve(null);
      });
      await waitUntil(() => !latest.current?.sectionLoading);

      expect(latest.current.sectionLoading).toBe(false);
      expect(latest.current.loading).toBe(false);
      expect(latest.current.sectionError).toBeNull();
      expect(latest.current.employeeData.medical_history).toBeNull();
    });

    it('propagates non-404 subsection read failures to sectionError and supports retrySection', async () => {
      vi.spyOn(employeeApi, 'getById').mockResolvedValue({
        employee_id: 'EMP-202',
        employee_full_name: 'Retry Employee',
      });
      const medSpy = vi
        .spyOn(employeeDetailAPI, 'getMedicalHistory')
        .mockRejectedValueOnce(Object.assign(new Error('Upstream timeout'), { status: 503 }))
        .mockResolvedValueOnce({ asthma_history: true });
      vi.spyOn(employeeDetailAPI, 'getPoliceCase').mockResolvedValue(null);

      const latest = await mountProfileHook('EMP-202', 'compliance_health');
      await waitUntil(() => Boolean(latest.current?.sectionError));

      expect(latest.current.sectionLoading).toBe(false);
      expect(latest.current.sectionError).toBe('Upstream timeout');

      await act(async () => {
        await latest.current.retrySection();
      });
      await waitUntil(() => !latest.current?.sectionError && !latest.current?.sectionLoading);

      expect(medSpy).toHaveBeenCalledTimes(2);
      expect(latest.current.sectionError).toBeNull();
      expect(latest.current.employeeData.medical_history).toEqual({ asthma_history: true });
    });
  });
});
