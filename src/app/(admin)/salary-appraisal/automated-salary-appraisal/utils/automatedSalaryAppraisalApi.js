import { http } from '@/utils/httpClient';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';

const BASE = AUTOMATED_SALARY_APPRAISAL_CONFIG.apiBasePath;

export const automatedSalaryAppraisalApi = {
  /**
   * Fetch utility datasets for cascading dropdowns & filters.
   * GET /api/salary_appraisal/company-salary-appraisal/utils/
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
   * Fetch paginated list of automated salary appraisal records.
   * GET /api/salary_appraisal/company-salary-appraisal/fetch/
   */
  get: (params = {}) =>
    http.get(`${BASE}/fetch/`, { params }),

  /**
   * Fetch details of a single automated appraisal record.
   * GET /api/salary_appraisal/company-salary-appraisal/{id}/details/
   */
  getById: (id, options = {}) =>
    http.get(`${BASE}/${id}/details/`, options),

  /**
   * Alias for getById
   */
  getDetails: (id, options = {}) =>
    http.get(`${BASE}/${id}/details/`, options),

  /**
   * Approve automated salary appraisal with custom transition payload.
   * PATCH /api/salary_appraisal/company-salary-appraisal/{id}/approve/
   */
  approve: (id, data = {}) =>
    http.patch(`${BASE}/${id}/approve/`, data),

  /**
   * Reject automated salary appraisal.
   * PATCH /api/salary_appraisal/company-salary-appraisal/{id}/reject/
   */
  reject: (id, data = {}) =>
    http.patch(`${BASE}/${id}/reject/`, data),

  /**
   * Delete an automated salary appraisal record.
   * DELETE /api/salary_appraisal/company-salary-appraisal/{id}/delete/
   */
  delete: (id) =>
    http.delete(`${BASE}/${id}/delete/`),

  /**
   * Fetch audit history for a record. Falls back to model-history when id is omitted.
   * GET /api/salary_appraisal/company-salary-appraisal/{id}/history/
   */
  getHistory: (id) => {
    const url = id
      ? `${BASE}/${id}/history/`
      : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch model-wide audit log history.
   * GET /api/salary_appraisal/company-salary-appraisal/model-history/
   */
  getModelHistory: (params = {}) =>
    http.get(`${BASE}/model-history/`, { params }),
};

export default automatedSalaryAppraisalApi;
