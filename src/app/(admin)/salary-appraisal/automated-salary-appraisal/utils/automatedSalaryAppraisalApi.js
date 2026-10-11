import { http } from '@/utils/httpClient';
import downloadBlobResponse from '@/utils/downloadBlob';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = BaseURL;

export const automatedSalaryAppraisalApi = {
  /**
   * Fetch utility datasets for cascading dropdowns & filters.
   * GET /api/salary_appraisal/company-salary-appraisal/utils/
   */
  getUtils: (params = {}) =>
    http.get('/api/salary_appraisal/company-salary-appraisal/utils/', { params }),

  /**
   * Fetch paginated list of automated salary appraisal records.
   * GET /api/salary_appraisal/company-salary-appraisal/fetch/
   */
  get: (params = {}) =>
    http.get('/api/salary_appraisal/company-salary-appraisal/fetch/', { params }),

  /**
   * Fetch details of a single automated appraisal record.
   * GET /api/salary_appraisal/company-salary-appraisal/{id}/details/
   */
  getById: (id, options = {}) =>
    http.get(`/api/salary_appraisal/company-salary-appraisal/${id}/details/`, options),

  /**
   * Alias for getById
   */
  getDetails: (id, options = {}) =>
    http.get(`/api/salary_appraisal/company-salary-appraisal/${id}/details/`, options),

  /**
   * Approve automated salary appraisal with custom transition payload.
   * PATCH /api/salary_appraisal/company-salary-appraisal/{id}/approve/
   */
  approve: (id, data = {}) =>
    http.patch(`/api/salary_appraisal/company-salary-appraisal/${id}/approve/`, data),

  /**
   * Reject automated salary appraisal.
   * PATCH /api/salary_appraisal/company-salary-appraisal/{id}/reject/
   */
  reject: (id, data = {}) =>
    http.patch(`/api/salary_appraisal/company-salary-appraisal/${id}/reject/`, data),

  /**
   * Delete an automated salary appraisal record.
   * DELETE /api/salary_appraisal/company-salary-appraisal/{id}/delete/
   */
  delete: (id) =>
    http.delete(`/api/salary_appraisal/company-salary-appraisal/${id}/delete/`),

  /**
   * Fetch audit history for a record. Falls back to model-history when id is omitted.
   * GET /api/salary_appraisal/company-salary-appraisal/{id}/history/
   */
  getHistory: (id) => {
    const url = id
      ? `/api/salary_appraisal/company-salary-appraisal/${id}/history/`
      : '/api/salary_appraisal/company-salary-appraisal/model-history/';
    return http.get(url);
  },

  /**
   * Fetch model-wide audit log history.
   * GET /api/salary_appraisal/company-salary-appraisal/model-history/
   */
  getModelHistory: (params = {}) =>
    http.get('/api/salary_appraisal/company-salary-appraisal/model-history/', { params }),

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
    return downloadBlobResponse(response, 'automated_salary_appraisal_report.pdf');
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
    return downloadBlobResponse(response, 'automated_salary_appraisal_report.xlsx');
  },
};

export default automatedSalaryAppraisalApi;
