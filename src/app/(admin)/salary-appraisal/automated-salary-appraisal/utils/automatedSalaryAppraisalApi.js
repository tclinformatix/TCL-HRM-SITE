import { createCrudApi } from '@/core';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';

const baseApi = createCrudApi(AUTOMATED_SALARY_APPRAISAL_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  custom: ({ base, http }) => ({
    /**
     * Approve automated salary appraisal with custom transition payload.
     * PATCH /api/salary_appraisal/company-salary-appraisal/{id}/approve/
     */
    approve: (id, data = {}) => http.patch(`${base}/${id}/approve/`, data),

    /**
     * Reject automated salary appraisal.
     * PATCH /api/salary_appraisal/company-salary-appraisal/{id}/reject/
     */
    reject: (id, data = {}) => http.patch(`${base}/${id}/reject/`, data),
  }),
});

const { create: _unusedCreate, update: _unusedUpdate, ...apiWithoutWrite } = baseApi;

export const automatedSalaryAppraisalApi = {
  ...apiWithoutWrite,
  getDetails: baseApi.getById,
};

export default automatedSalaryAppraisalApi;
