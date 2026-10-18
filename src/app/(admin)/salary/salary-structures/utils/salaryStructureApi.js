import { http } from '@/utils/httpClient';
import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';

const BASE = SALARY_STRUCTURE_CONFIG.apiBasePath;

export const salaryStructureApi = {
  /**
   * Fetch utility datasets for cascading dropdowns, lookup tables, and dependency selectors.
   * Supports: static=true, company_id, salary_grade, allowance_type, deduction_type, employee
   * GET /api/service_payroll/salary-structures/utils/
   */
  getUtils: async (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.company) resolvedParams.company_id = params.company;

    const data = await http.get(`${BASE}/utils/`, { params: resolvedParams });

    // Normalize potential backend response keys
    if (data && typeof data === 'object') {
      if (params.deduction_type && !data.deduction_type && data.allowance_type) {
        data.deduction_type = data.allowance_type;
      }
      if (data.employee && !data.employees) {
        data.employees = data.employee;
      }
    }
    return data;
  },

  /**
   * Fetch paginated salary structures list with active company and criteria filters.
   * GET /api/service_payroll/salary-structures/fetch-all/
   */
  get: ({
    companyId,
    company_id,
    filters = {},
    page = 1,
    pageSize = 20,
    page_size,
    is_active,
    salary_grade_id,
    salary_type,
    search,
    ...rest
  } = {}) => {
    const resolvedCompanyId = companyId || company_id || filters?.company_id || filters?.company;
    const resolvedSalaryGradeId = salary_grade_id || filters?.salary_grade_id;
    const resolvedSalaryType = salary_type || filters?.salary_type;
    const resolvedActive = is_active !== undefined ? is_active : filters?.is_active;
    const resolvedPageSize = pageSize || page_size || filters?.page_size;
    const resolvedSearch = search !== undefined ? search : filters?.search;

    const params = {
      ...(resolvedCompanyId ? { company_id: resolvedCompanyId } : {}),
      ...(resolvedSalaryGradeId ? { salary_grade_id: resolvedSalaryGradeId } : {}),
      ...(resolvedSalaryType ? { salary_type: resolvedSalaryType } : {}),
      ...(resolvedActive !== undefined && resolvedActive !== null && resolvedActive !== ''
        ? { is_active: resolvedActive }
        : {}),
      ...(resolvedSearch ? { search: resolvedSearch } : {}),
      page,
      page_size: resolvedPageSize,
    };

    // Merge any other criteria
    const extra = { ...rest, ...filters };
    delete extra.company_id;
    delete extra.companyId;
    delete extra.company;
    delete extra.search;
    delete extra.salary_grade_id;
    delete extra.salary_type;
    delete extra.is_active;
    delete extra.page;
    delete extra.page_size;
    delete extra.pageSize;

    Object.assign(params, extra);

    return http.get(`${BASE}/fetch-all/`, { params });
  },

  /**
   * Fetch single salary structure details by PK.
   * GET /api/service_payroll/salary-structures/{pk}/details/
   */
  getById: async (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.company) resolvedParams.company_id = params.company;

    try {
      return await http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
    } catch (err) {
      // Graceful fallback endpoints if details endpoint responds 404
      try {
        return await http.get(`${BASE}/${id}/`, { params: resolvedParams });
      } catch {
        const queryWithId = { ...resolvedParams, id };
        const listRes = await http.get(`${BASE}/fetch-all/`, { params: queryWithId });
        const item =
          listRes?.results?.find((r) => String(r.id) === String(id)) || listRes?.results?.[0];
        if (item) return item;
        throw err;
      }
    }
  },

  /**
   * Create a new salary structure.
   * POST /api/service_payroll/salary-structures/create/
   */
  create: (payload) => http.post(`${BASE}/create/`, payload),

  /**
   * Update an existing salary structure.
   * PATCH /api/service_payroll/salary-structures/{pk}/update/
   */
  update: async (pk, payload) => {
    try {
      return await http.patch(`${BASE}/${pk}/update/`, payload);
    } catch (err) {
      return await http.put(`${BASE}/${pk}/update/`, payload);
    }
  },

  /**
   * Clone an existing salary structure.
   * POST /api/service_payroll/salary-structures/{pk}/clone/
   */
  clone: (pk, payload = {}) => {
    return http.post(`${BASE}/${pk}/clone/`, payload);
  },

  /**
   * Fetch salary structure financial breakdown simulation.
   * GET /api/service_payroll/salary-structures/{pk}/breakdown/
   */
  getBreakdown: (pk, params = {}) => {
    return http.get(`${BASE}/${pk}/breakdown/`, { params });
  },

  /**
   * Validate a salary structure.
   * GET /api/service_payroll/salary-structures/{pk}/validate/
   */
  validate: (pk) => {
    return http.get(`${BASE}/${pk}/validate/`);
  },

  /**
   * Compare multiple salary structures.
   * POST /api/service_payroll/salary-structures/compare/
   */
  compare: (payload = {}) => {
    const body = {
      structures: Array.isArray(payload.structures)
        ? payload.structures.map(Number)
        : [],
    };
    if (payload.base_salary && !isNaN(Number(payload.base_salary))) {
      body.base_salary = String(Number(payload.base_salary));
    }
    return http.post(`${BASE}/compare/`, body);
  },

  /**
   * Fetch salary structures financial summary and statistics.
   * GET /api/service_payroll/salary-structures/summary/
   */
  getSummary: (params = {}) => {
    const resolvedParams =
      typeof params === 'object' && params !== null ? { ...params } : { company_id: params };
    const companyId =
      resolvedParams.company_id || resolvedParams.companyId || resolvedParams.company;
    const query = {};
    if (companyId) query.company_id = companyId;
    if (
      resolvedParams.include_inactive !== undefined &&
      resolvedParams.include_inactive !== null
    ) {
      query.include_inactive = String(resolvedParams.include_inactive);
    }
    return http.get(`${BASE}/summary/`, { params: query });
  },

  /**
   * Fetch paginated list of employees assigned to a salary structure.
   * GET /api/service_payroll/salary-structures/{pk}/employees/
   */
  getEmployees: (pk, params = {}) => {
    return http.get(`${BASE}/${pk}/employees/`, { params });
  },

  /**
   * Assign employees to a salary structure.
   * POST /api/service_payroll/salary-structures/{pk}/assign-employees/
   */
  assignEmployees: (pk, payload = {}) => {
    const body = {
      employees: Array.isArray(payload.employees)
        ? payload.employees
        : payload.employee
        ? [payload.employee]
        : [],
      effective_from: payload.effective_from || null,
      effective_to: payload.effective_to ?? null,
      custom_base_salary: payload.custom_base_salary ?? null,
      custom_hourly_rate: payload.custom_hourly_rate ?? null,
      remarks: payload.remarks || '',
    };
    return http.post(`${BASE}/${pk}/assign-employees/`, body);
  },

  /**
   * Remove employees from a salary structure.
   * POST /api/service_payroll/salary-structures/{pk}/remove-employees/
   */
  removeEmployees: (pk, payload = {}) => {
    const body = {
      employees: Array.isArray(payload.employees)
        ? payload.employees
        : payload.employee
        ? [payload.employee]
        : [],
      effective_from: payload.effective_from || null,
      effective_to: payload.effective_to ?? null,
      custom_base_salary: payload.custom_base_salary ?? null,
      custom_hourly_rate: payload.custom_hourly_rate ?? null,
      remarks: payload.remarks || '',
    };
    return http.post(`${BASE}/${pk}/remove-employees/`, body);
  },

  /**
   * Delete a salary structure.
   * DELETE /api/service_payroll/salary-structures/{pk}/delete/
   */
  delete: (pk) => {
    return http.delete(`${BASE}/${pk}/delete/`);
  },

  /**
   * Fetch audit log history for a single structure record or entire model.
   * GET /api/service_payroll/salary-structures/{pk}/history/ or /model-history/
   */
  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  /**
   * Fetch model-level audit history.
   * GET /api/service_payroll/salary-structures/model-history/
   */
  getModelHistory: (params = {}) => {
    return http.get(`${BASE}/model-history/`, { params });
  },
};

export default salaryStructureApi;
