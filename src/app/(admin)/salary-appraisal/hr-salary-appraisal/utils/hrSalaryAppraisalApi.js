import { http } from '@/utils/httpClient';
import downloadBlobResponse from '@/utils/downloadBlob';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

export const hrSalaryAppraisalApi = {
  /**
   * Fetch utility datasets for cascading dropdowns & filters.
   * GET /api/salary_appraisal/hr-salary-appraisal/utils/
   */
  getUtils: (params = {}) =>
    http.get('/api/salary_appraisal/hr-salary-appraisal/utils/', { params }),

  /**
   * Fetch current salary & structure of an employee.
   * GET /api/salary_appraisal/hr-salary-appraisal/current-salary/
   */
  getCurrentSalary: (params = {}) => {
    const query =
      typeof params === 'object' && params !== null
        ? params
        : { employee_id: params };
    return http.get('/api/salary_appraisal/hr-salary-appraisal/current-salary/', {
      params: query,
    });
  },

  /**
   * Fetch paginated list of employee salary appraisal records.
   * GET /api/salary_appraisal/hr-salary-appraisal/fetch/
   */
  get: (params = {}) =>
    http.get('/api/salary_appraisal/hr-salary-appraisal/fetch/', { params }),

  /**
   * Fetch details of a single appraisal record.
   * GET /api/salary_appraisal/hr-salary-appraisal/{id}/details/
   */
  getById: (id, options = {}) =>
    http.get(`/api/salary_appraisal/hr-salary-appraisal/${id}/details/`, options),

  /**
   * Alias for getById
   */
  getDetails: (id, options = {}) =>
    http.get(`/api/salary_appraisal/hr-salary-appraisal/${id}/details/`, options),


  /**
   * Create a new employee salary appraisal record.
   * POST /api/salary_appraisal/hr-salary-appraisal/create/
   */
  create: (data) =>
    http.post('/api/salary_appraisal/hr-salary-appraisal/create/', data),

  /**
   * Update an existing salary appraisal record.
   * PATCH /api/salary_appraisal/hr-salary-appraisal/{id}/update/
   */
  update: (id, data) =>
    http.patch(`/api/salary_appraisal/hr-salary-appraisal/${id}/update/`, data),

  /**
   * Delete a salary appraisal record.
   * DELETE /api/salary_appraisal/hr-salary-appraisal/{id}/delete/
   */
  delete: (id) =>
    http.delete(`/api/salary_appraisal/hr-salary-appraisal/${id}/delete/`),

  /**
   * Approve a salary appraisal record.
   * POST /api/salary_appraisal/hr-salary-appraisal/{id}/approve/
   */
  approve: (id, data = {}) =>
    http.post(`/api/salary_appraisal/hr-salary-appraisal/${id}/approve/`, data),

  /**
   * Reject a salary appraisal record.
   * POST /api/salary_appraisal/hr-salary-appraisal/{id}/reject/
   */
  reject: (id, data = {}) =>
    http.post(`/api/salary_appraisal/hr-salary-appraisal/${id}/reject/`, data),

  /**
   * Fetch audit history for a record. Falls back to model-history when id is omitted.
   * GET /api/salary_appraisal/hr-salary-appraisal/{id}/history/
   */
  getHistory: (id) => {
    const url = id
      ? `/api/salary_appraisal/hr-salary-appraisal/${id}/history/`
      : '/api/salary_appraisal/hr-salary-appraisal/model-history/';
    return http.get(url);
  },

  /**
   * Fetch model-wide audit log history.
   * GET /api/salary_appraisal/hr-salary-appraisal/model-history/
   */
  getModelHistory: (params = {}) =>
    http.get('/api/salary_appraisal/hr-salary-appraisal/model-history/', { params }),

  /**
   * Export PDF report (List Page).
   * GET /api/salary_appraisal/generate-report/export-pdf/
   */
  exportPdf: async (params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        queryParams.append(key, String(val));
      }
    });

    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
    const response = await fetch(
      `${API_BASE_URL}/api/salary_appraisal/generate-report/export-pdf/${queryString}`,
      {
        headers: {
          Authorization: `Bearer ${secureTokenManager.getToken('access_token') || ''}`,
        },
      }
    );
    return downloadBlobResponse(response, 'employee_salary_appraisal_report.pdf');
  },

  /**
   * Export Excel report (List Page).
   * GET /api/salary_appraisal/generate-report/export-excel/
   */
  exportExcel: async (params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        queryParams.append(key, String(val));
      }
    });

    const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
    const response = await fetch(
      `${API_BASE_URL}/api/salary_appraisal/generate-report/export-excel/${queryString}`,
      {
        headers: {
          Authorization: `Bearer ${secureTokenManager.getToken('access_token') || ''}`,
        },
      }
    );
    return downloadBlobResponse(response, 'employee_salary_appraisal_report.xlsx');
  },
};

export default hrSalaryAppraisalApi;
