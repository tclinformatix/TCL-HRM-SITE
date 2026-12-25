import { createCrudApi } from '@/core';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';

export const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export const getMonthName = (monthNum) => {
  if (!monthNum) return '—';
  const num = Number(monthNum);
  const found = MONTH_OPTIONS.find((m) => m.value === num);
  return found ? found.label : `Month ${monthNum}`;
};

export const formatEmployeeFullName = (emp) => {
  if (!emp) return '';
  const parts = [
    emp.employee_first_name || emp.first_name,
    emp.employee_middle_name || emp.middle_name,
    emp.employee_last_name || emp.last_name,
  ].filter(Boolean);
  const joined = parts.join(' ').trim();
  return joined || emp.employee_full_name || emp.full_name || emp.name || emp.employee_id || '';
};

const baseApi = createCrudApi(COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.apiBasePath, {
  listPath: '/fetch/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => ({ page: 1, ...params }),
  custom: ({ base, http }) => ({
    /**
     * Fetch utils dataset with employee pagination/search param aliases.
     * GET /api/salary_appraisal/company-salary-appraisal-settings/utils/
     */
    getUtils: (params = {}) => {
      const resolvedParams = {};
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          if (key === 'companyId' || key === 'company') {
            resolvedParams.company_id = val;
          } else if (key === 'page') {
            resolvedParams.employees_page = val;
          } else if (key === 'search' || key === 'query') {
            resolvedParams.employee_search = val;
          } else {
            resolvedParams[key] = val;
          }
        }
      });
      return http.get(`${base}/utils/`, { params: resolvedParams });
    },
  }),
});

export const companySalaryAppraisalSettingsApi = {
  ...baseApi,
  getById: (id, options = {}) => {
    if (!id) throw new Error('Setting ID is required');
    return baseApi.getById(id, options);
  },
  update: (id, data) => {
    if (!id) throw new Error('Setting ID is required');
    return baseApi.update(id, data);
  },
  delete: (id) => {
    if (!id) throw new Error('Setting ID is required');
    return baseApi.delete(id);
  },
};

export default companySalaryAppraisalSettingsApi;
