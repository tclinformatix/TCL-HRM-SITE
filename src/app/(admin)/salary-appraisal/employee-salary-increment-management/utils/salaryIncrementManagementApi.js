import { createCrudApi } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  defaultPageSize: 20,
  // Only the list filter uses `employee_id`; `/utils/` needs the `employee=true` flag as is.
  transformListParams: ({ employee, ...params }) => ({
    page: 1,
    ...params,
    ...(employee ? { employee_id: employee } : {}),
  }),
  custom: ({ base, http, normalizeParams }) => ({
    /**
     * Fetch employee current salary and structure details.
     * GET /api/salary_appraisal/salary-increment-management/current-salary/
     */
    getCurrentSalary: (params = {}) => {
      const resolvedParams =
        typeof params === 'string' || typeof params === 'number'
          ? { employee_id: String(params) }
          : normalizeParams(params);
      return http.get(`${base}/current-salary/`, { params: resolvedParams });
    },

    /**
     * Cancel salary increment record.
     * PATCH /api/salary_appraisal/salary-increment-management/{id}/cancel/
     */
    cancel: (id, data = {}) => {
      if (!id) throw new Error('Record ID is required');
      return http.patch(`${base}/${id}/cancel/`, data);
    },

    /**
     * Submit salary increment record for approval.
     * POST /api/salary_appraisal/salary-increment-management/{id}/submit/
     */
    submit: (id) => {
      if (!id) throw new Error('Record ID is required');
      return http.post(`${base}/${id}/submit/`);
    },
  }),
});

export const salaryIncrementManagementApi = {
  ...baseApi,
  getById: (id, options = {}) => {
    if (!id) throw new Error('Record ID is required');
    return baseApi.getById(id, options);
  },
  update: (id, data) => {
    if (!id) throw new Error('Record ID is required');
    return baseApi.update(id, data);
  },
};

export default salaryIncrementManagementApi;
