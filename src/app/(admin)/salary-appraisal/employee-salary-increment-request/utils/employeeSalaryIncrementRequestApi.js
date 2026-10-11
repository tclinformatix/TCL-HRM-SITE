import { http } from '@/utils/httpClient';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';

const BASE = EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.apiBasePath;

export const employeeSalaryIncrementRequestApi = {
  /**
   * Fetch utils dataset (companies, status, dropdown options).
   * GET /api/salary_appraisal/salary-appraisal/utils/
   */
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) {
      resolvedParams.company_id = params.companyId;
      delete resolvedParams.companyId;
    }
    if (params.company) {
      resolvedParams.company_id = params.company;
      delete resolvedParams.company;
    }
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  /**
   * Fetch current employee's current salary and assignment details.
   * GET /api/salary_appraisal/salary-appraisal/current-salary/
   */
  getCurrentSalary: () => {
    return http.get(`${BASE}/current-salary/`);
  },

  /**
   * Fetch paginated list of employee's own salary increment requests.
   * GET /api/salary_appraisal/salary-appraisal/fetch/
   */
  get: ({
    page = 1,
    pageSize,
    page_size,
    status,
    companyId,
    company_id,
    company,
    search,
    filters = {},
    ...rest
  } = {}) => {
    const activeCompany = companyId || company_id || company || filters.company_id || filters.company;
    const activeStatus = status || filters.status;
    const activeSearch = search || filters.search;

    const params = {
      page,
      page_size: pageSize || page_size || 20,
      ...(activeCompany ? { company_id: activeCompany } : {}),
      ...(activeStatus ? { status: activeStatus } : {}),
      ...(activeSearch ? { search: activeSearch } : {}),
      ...filters,
      ...rest,
    };

    return http.get(`${BASE}/fetch/`, { params });
  },

  /**
   * Fetch details for a specific salary increment request.
   * GET /api/salary_appraisal/salary-appraisal/{id}/details/
   */
  getById: (id, options = {}) => {
    if (!id) throw new Error('Request ID is required');
    return http.get(`${BASE}/${id}/details/`, options);
  },

  /**
   * Create a new salary increment request.
   * POST /api/salary_appraisal/salary-appraisal/create/
   */
  create: (data) => {
    return http.post(`${BASE}/create/`, data);
  },

  /**
   * Update an existing draft salary increment request.
   * PATCH /api/salary_appraisal/salary-appraisal/{id}/update/
   */
  update: (id, data) => {
    if (!id) throw new Error('Request ID is required');
    return http.patch(`${BASE}/${id}/update/`, data);
  },

  /**
   * Submit salary increment request for approval.
   * POST /api/salary_appraisal/salary-appraisal/{id}/submit/
   */
  submit: (id) => {
    if (!id) throw new Error('Request ID is required');
    return http.post(`${BASE}/${id}/submit/`);
  },

  /**
   * Cancel salary increment request.
   * PATCH /api/salary_appraisal/salary-appraisal/{id}/cancel/
   */
  cancel: (id, data = {}) => {
    if (!id) throw new Error('Request ID is required');
    return http.patch(`${BASE}/${id}/cancel/`, data);
  },

  /**
   * Fetch audit history for a specific record.
   * GET /api/salary_appraisal/salary-appraisal/{id}/history/
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch module-level model audit history.
   * GET /api/salary_appraisal/salary-appraisal/model-history/
   */
  getModelHistory: (params = {}) => {
    return http.get(`${BASE}/model-history/`, { params });
  },
};

export default employeeSalaryIncrementRequestApi;
