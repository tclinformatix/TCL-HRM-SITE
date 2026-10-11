import { http } from '@/utils/httpClient';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '../config/module.config';

const BASE = COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.apiBasePath;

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

export const companySalaryAppraisalSettingsApi = {
  /**
   * Fetch utils dataset.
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
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  /**
   * Fetch paginated company salary appraisal settings list.
   * GET /api/salary_appraisal/company-salary-appraisal-settings/fetch/
   */
  get: ({
    page = 1,
    pageSize = 20,
    page_size,
    search = '',
    companyId,
    company_id,
    company,
    filters = {},
    ...rest
  } = {}) => {
    const activeCompany = companyId || company_id || company || filters.company_id || filters.company;
    const activeSearch = search || filters.search || '';

    const params = {
      page,
      page_size: pageSize || page_size || 20,
      ...(activeCompany ? { company_id: activeCompany } : {}),
      ...(activeSearch ? { search: activeSearch } : {}),
      ...filters,
      ...rest,
    };

    return http.get(`${BASE}/fetch/`, { params });
  },

  /**
   * Fetch single setting details.
   * GET /api/salary_appraisal/company-salary-appraisal-settings/{id}/details/
   */
  getById: (id, options = {}) => {
    if (!id) throw new Error('Setting ID is required');
    return http.get(`${BASE}/${id}/details/`, options);
  },

  /**
   * Create company salary appraisal setting.
   * POST /api/salary_appraisal/company-salary-appraisal-settings/create/
   */
  create: (data) => {
    return http.post(`${BASE}/create/`, data);
  },

  /**
   * Update company salary appraisal setting.
   * PATCH /api/salary_appraisal/company-salary-appraisal-settings/{id}/update/
   */
  update: (id, data) => {
    if (!id) throw new Error('Setting ID is required');
    return http.patch(`${BASE}/${id}/update/`, data);
  },

  /**
   * Delete company salary appraisal setting.
   * DELETE /api/salary_appraisal/company-salary-appraisal-settings/{id}/delete/
   */
  delete: (id) => {
    if (!id) throw new Error('Setting ID is required');
    return http.delete(`${BASE}/${id}/delete/`);
  },

  /**
   * Fetch audit log history for a specific record.
   * GET /api/salary_appraisal/company-salary-appraisal-settings/{id}/history/
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch model-wide audit log history.
   * GET /api/salary_appraisal/company-salary-appraisal-settings/model-history/
   */
  getModelHistory: (params = {}) => {
    return http.get(`${BASE}/model-history/`, { params });
  },
};

export default companySalaryAppraisalSettingsApi;
