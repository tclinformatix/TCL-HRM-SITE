import { createCrudApi } from '@/core';
import { SALARY_GRADE_CONFIG } from '../config/module.config';

export const salaryGradeApi = createCrudApi(SALARY_GRADE_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  custom: ({ base, http }) => ({
    clone: (id, payload = {}) => http.post(`${base}/${id}/clone/`, payload),
  }),
});

export default salaryGradeApi;
