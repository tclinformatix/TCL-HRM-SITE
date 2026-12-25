import { createCrudApi } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  includeDelete: false,
  includeHistory: false,
  defaultPageSize: 20,
  transformListParams: (params) => ({ page: 1, ...params }),
  custom: ({ base, http }) => ({
    /**
     * Fetch current employee's current salary and assignment details.
     * GET /api/salary_appraisal/salary-appraisal/current-salary/
     */
    getCurrentSalary: () => http.get(`${base}/current-salary/`),

    /**
     * Submit salary increment request for approval.
     * POST /api/salary_appraisal/salary-appraisal/{id}/submit/
     */
    submit: (id) => {
      if (!id) throw new Error('Request ID is required');
      return http.post(`${base}/${id}/submit/`);
    },

    /**
     * Cancel salary increment request.
     * PATCH /api/salary_appraisal/salary-appraisal/{id}/cancel/
     */
    cancel: (id, data = {}) => {
      if (!id) throw new Error('Request ID is required');
      return http.patch(`${base}/${id}/cancel/`, data);
    },
  }),
});

export const employeeSalaryIncrementRequestApi = {
  ...baseApi,
  getById: (id, options = {}) => {
    if (!id) throw new Error('Request ID is required');
    return baseApi.getById(id, options);
  },
  update: (id, data) => {
    if (!id) throw new Error('Request ID is required');
    return baseApi.update(id, data);
  },
};

export default employeeSalaryIncrementRequestApi;
