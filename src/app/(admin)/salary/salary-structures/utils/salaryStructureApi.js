import { createCrudApi } from '@/core';
import { SALARY_STRUCTURE_CONFIG } from '../config/module.config';

const buildEmployeeAssignmentBody = (payload = {}) => ({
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
});

const baseApi = createCrudApi(SALARY_STRUCTURE_CONFIG.apiBasePath, {
  listPath: '/fetch-all/',
  detailPath: '/details/',
  defaultPageSize: 20,
  transformListParams: (params) => ({ page: 1, ...params }),
  custom: ({ base, http }) => ({
    /**
     * Clone an existing salary structure.
     * POST /api/service_payroll/salary-structures/{pk}/clone/
     */
    clone: (pk, payload = {}) => http.post(`${base}/${pk}/clone/`, payload),

    /**
     * Fetch salary structure financial breakdown simulation.
     * GET /api/service_payroll/salary-structures/{pk}/breakdown/
     */
    getBreakdown: (pk, params = {}) => http.get(`${base}/${pk}/breakdown/`, { params }),

    /**
     * Validate a salary structure.
     * GET /api/service_payroll/salary-structures/{pk}/validate/
     */
    validate: (pk) => http.get(`${base}/${pk}/validate/`),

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
      return http.post(`${base}/compare/`, body);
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
      return http.get(`${base}/summary/`, { params: query });
    },

    /**
     * Fetch paginated list of employees assigned to a salary structure.
     * GET /api/service_payroll/salary-structures/{pk}/employees/
     */
    getEmployees: (pk, params = {}) => http.get(`${base}/${pk}/employees/`, { params }),

    /**
     * Assign employees to a salary structure.
     * POST /api/service_payroll/salary-structures/{pk}/assign-employees/
     */
    assignEmployees: (pk, payload = {}) =>
      http.post(`${base}/${pk}/assign-employees/`, buildEmployeeAssignmentBody(payload)),

    /**
     * Remove employees from a salary structure.
     * POST /api/service_payroll/salary-structures/{pk}/remove-employees/
     */
    removeEmployees: (pk, payload = {}) =>
      http.post(`${base}/${pk}/remove-employees/`, buildEmployeeAssignmentBody(payload)),
  }),
});

export const salaryStructureApi = {
  ...baseApi,
  /**
   * Fetch utility datasets and normalize legacy backend keys (`deduction_type`, `employees`).
   */
  getUtils: async (params = {}) => {
    const data = await baseApi.getUtils(params);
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
};

export default salaryStructureApi;
