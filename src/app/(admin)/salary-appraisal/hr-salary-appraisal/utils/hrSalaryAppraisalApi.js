import { http } from '@/utils/httpClient';
import { saveBlob } from '@/utils/downloadBlob';
import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';

const BASE = HR_SALARY_APPRAISAL_CONFIG.apiBasePath;

export const hrSalaryAppraisalApi = {
  /**
   * Fetch utility datasets for cascading dropdowns & filters.
   * GET /api/salary_appraisal/hr-salary-appraisal/utils/
   */
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) {
      resolvedParams.company_id = params.companyId;
      delete resolvedParams.companyId;
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  /**
   * Fetch current salary & structure of an employee.
   * GET /api/salary_appraisal/hr-salary-appraisal/current-salary/
   */
  getCurrentSalary: (params = {}) => {
    const query =
      typeof params === 'object' && params !== null
        ? params
        : { employee_id: params };
    return http.get(`${BASE}/current-salary/`, {
      params: query,
    });
  },

  /**
   * Fetch paginated list of employee promotion and appraisal records.
   * GET /api/salary_appraisal/hr-salary-appraisal/fetch/
   *
   * Filters:
   * - employee_id
   * - action_type (promotion | demotion | salary_change)
   * - appraisal_type (increment | decrement | no_change)
   * - is_applied (true = applied, false = scheduled)
   * - search (name or employee id)
   */
  get: (params = {}) =>
    http.get(`${BASE}/fetch/`, { params }),

  /**
   * Fetch details of a single appraisal record.
   * GET /api/salary_appraisal/hr-salary-appraisal/{id}/details/
   */
  getById: (id, options = {}) =>
    http.get(`${BASE}/${id}/details/`, options),

  /**
   * Alias for getById
   */
  getDetails: (id, options = {}) =>
    http.get(`${BASE}/${id}/details/`, options),

  /**
   * Create a new employee promotion / salary appraisal record.
   * POST /api/salary_appraisal/hr-salary-appraisal/create/
   */
  create: (data) =>
    http.post(`${BASE}/create/`, data),

  /**
   * Update an existing promotion / salary appraisal record.
   * PATCH /api/salary_appraisal/hr-salary-appraisal/{id}/update/
   */
  update: (id, data) =>
    http.patch(`${BASE}/${id}/update/`, data),

  /**
   * Delete a promotion / salary appraisal record.
   * DELETE /api/salary_appraisal/hr-salary-appraisal/{id}/delete/
   */
  delete: (id) =>
    http.delete(`${BASE}/${id}/delete/`),

  /**
   * Approve a salary appraisal record.
   * POST /api/salary_appraisal/hr-salary-appraisal/{id}/approve/
   */
  approve: (id, data = {}) =>
    http.post(`${BASE}/${id}/approve/`, data),

  /**
   * Reject a salary appraisal record.
   * POST /api/salary_appraisal/hr-salary-appraisal/{id}/reject/
   */
  reject: (id, data = {}) =>
    http.post(`${BASE}/${id}/reject/`, data),

  /**
   * Fetch audit history for a record. Falls back to model-history when id is omitted.
   * GET /api/salary_appraisal/hr-salary-appraisal/{id}/history/
   */
  getHistory: (id) => {
    const url = id
      ? `${BASE}/${id}/history/`
      : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch model-wide audit log history.
   * GET /api/salary_appraisal/hr-salary-appraisal/model-history/
   */
  getModelHistory: (params = {}) =>
    http.get(`${BASE}/model-history/`, { params }),

  /**
   * Export PDF report (List Page).
   * GET /api/salary_appraisal/generate-report/export-pdf/
   */
  exportPdf: async (params = {}) => {
    const blob = await http.blob('/api/salary_appraisal/generate-report/export-pdf/', { params });
    saveBlob(blob, 'employee_salary_appraisal_report.pdf');
    return 'employee_salary_appraisal_report.pdf';
  },

  /**
   * Export Excel report (List Page).
   * GET /api/salary_appraisal/generate-report/export-excel/
   */
  exportExcel: async (params = {}) => {
    const blob = await http.blob('/api/salary_appraisal/generate-report/export-excel/', { params });
    saveBlob(blob, 'employee_salary_appraisal_report.xlsx');
    return 'employee_salary_appraisal_report.xlsx';
  },
};

export default hrSalaryAppraisalApi;
