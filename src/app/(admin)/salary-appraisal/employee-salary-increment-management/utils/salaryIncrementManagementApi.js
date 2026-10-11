import { http } from '@/utils/httpClient';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.apiBasePath;

export const salaryIncrementManagementApi = {
  /**
   * Fetch utils dataset (companies, status, dropdown options).
   * GET /api/salary_appraisal/salary-increment-management/utils/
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
   * Fetch employee current salary and structure details.
   * GET /api/salary_appraisal/salary-increment-management/current-salary/
   */
  getCurrentSalary: (params = {}) => {
    let resolvedParams = {};
    if (typeof params === 'string' || typeof params === 'number') {
      resolvedParams = { employee_id: String(params) };
    } else if (params && typeof params === 'object') {
      resolvedParams = { ...params };
      if (params.companyId) {
        resolvedParams.company_id = params.companyId;
        delete resolvedParams.companyId;
      }
      if (params.company) {
        resolvedParams.company_id = params.company;
        delete resolvedParams.company;
      }
      if (params.employee && !params.employee_id) {
        resolvedParams.employee_id = params.employee;
      }
    }
    return http.get(`${BASE}/current-salary/`, { params: resolvedParams });
  },

  /**
   * Fetch paginated list of salary increment records.
   * GET /api/salary_appraisal/salary-increment-management/fetch/?company_id
   */
  get: ({
    page = 1,
    pageSize,
    page_size,
    status,
    employee_id,
    employee,
    search,
    companyId,
    company_id,
    company,
    filters = {},
    ...rest
  } = {}) => {
    const activeCompany = companyId || company_id || company || filters.company_id || filters.company;
    const activeStatus = status || filters.status;
    const activeEmployee = employee_id || employee || filters.employee_id || filters.employee;
    const activeSearch = search || filters.search;

    const params = {
      page,
      page_size: pageSize || page_size || 20,
      ...(activeCompany ? { company_id: activeCompany } : {}),
      ...(activeStatus ? { status: activeStatus } : {}),
      ...(activeEmployee ? { employee_id: activeEmployee } : {}),
      ...(activeSearch ? { search: activeSearch } : {}),
      ...filters,
      ...rest,
    };

    return http.get(`${BASE}/fetch/`, { params });
  },

  /**
   * Fetch details for a specific salary increment record.
   * GET /api/salary_appraisal/salary-increment-management/{id}/details/
   */
  getById: (id, options = {}) => {
    if (!id) throw new Error('Record ID is required');
    return http.get(`${BASE}/${id}/details/`, options);
  },

  /**
   * Create a new salary increment record.
   * POST /api/salary_appraisal/salary-increment-management/create/
   */
  create: (data) => {
    return http.post(`${BASE}/create/`, data);
  },

  /**
   * Update an existing salary increment record.
   * PATCH /api/salary_appraisal/salary-increment-management/{id}/update/
   */
  update: (id, data) => {
    if (!id) throw new Error('Record ID is required');
    return http.patch(`${BASE}/${id}/update/`, data);
  },

  /**
   * Cancel salary increment record.
   * PATCH /api/salary_appraisal/salary-increment-management/{id}/cancel/
   */
  cancel: (id, data = {}) => {
    if (!id) throw new Error('Record ID is required');
    return http.patch(`${BASE}/${id}/cancel/`, data);
  },

  /**
   * Submit salary increment record for approval.
   * POST /api/salary_appraisal/salary-increment-management/{id}/submit/
   */
  submit: (id) => {
    if (!id) throw new Error('Record ID is required');
    return http.post(`${BASE}/${id}/submit/`);
  },

  /**
   * Fetch record audit history.
   * GET /api/salary_appraisal/salary-increment-management/{id}/history/
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch module-level model audit history.
   * GET /api/salary_appraisal/salary-increment-management/model-history/
   */
  getModelHistory: (params = {}) => {
    return http.get(`${BASE}/model-history/`, { params });
  },
};

export default salaryIncrementManagementApi;
