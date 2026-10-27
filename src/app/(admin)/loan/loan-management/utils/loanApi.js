import { http } from '@/utils/httpClient';
import { LOAN_MANAGEMENT_CONFIG } from '../config/module.config';

const BASE = LOAN_MANAGEMENT_CONFIG.apiBasePath;

export const loanApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    if (params.employeeId) resolvedParams.employee_id = params.employeeId;
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  get: ({
    companyId,
    company_id,
    employeeId,
    employee_id,
    loan_type_id,
    pay_period_id,
    status,
    start_date,
    startDate,
    end_date,
    endDate,
    search,
    page = 1,
    pageSize = 10,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      company_id: companyId || company_id,
      employee_id: employeeId || employee_id,
      loan_type_id,
      pay_period_id,
      status,
      start_date: start_date || startDate,
      end_date: end_date || endDate,
      search,
      page,
      page_size: page_size || pageSize,
      ...rest,
    };
    return http.get(`${BASE}/fetch/`, { params });
  },

  getById: (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/${id}/detail/`, { params: resolvedParams });
  },

  getInstallmentSchedule: (id) => http.get(`${BASE}/${id}/installment-schedule/`),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getModelHistory: (params = {}) => http.get(`${BASE}/model-history/`, { params }),

  getCompanyStatistics: ({ companyId, company_id, pay_period_id, start_date, end_date, ...rest } = {}) => {
    const params = {
      company_id: companyId || company_id,
      pay_period_id,
      start_date,
      end_date,
      ...rest,
    };
    return http.get(`${BASE}/company-statistics/`, { params });
  },

  getEmployeeStatistics: (loanId, employeeId) => {
    const params = { loan_id: loanId };
    if (employeeId) params.employee_id = employeeId;
    return http.get(`${BASE}/employee-statistics/`, { params });
  },

  getSuggestiveRecovery: (loanType, employee) => {
    const params = { loan_type: loanType };
    if (employee) params.employee = employee;
    return http.get(`${BASE}/employee/suggestive-recovery/`, { params });
  },

  getDisbursements: (id) => http.get(`${BASE}/${id}/disbursements/`),

  disburse: (id, payload) => http.post(`${BASE}/${id}/disburse/`, payload),

  disburseBatch: (items, payload = {}) =>
    http.post(`${BASE}/disburse-batch/`, { ...payload, items }),

  voidDisbursement: (disbursementId, payload = {}) =>
    http.post(`${BASE}/${disbursementId}/void-disbursement/`, payload),

  getErpBankAccounts: (companyId) =>
    http.get(`${BASE}/erp-bank-accounts/`, { params: { company_id: companyId } }),

  statementPdfPath: (id) => `${BASE}/reports/${id}/loan-detail/`,
};

export default loanApi;
