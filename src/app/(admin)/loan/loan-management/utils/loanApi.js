import { createCrudApi } from '@/core';
import { LOAN_MANAGEMENT_CONFIG } from '../config/module.config';

export const loanApi = createCrudApi(LOAN_MANAGEMENT_CONFIG.apiBasePath, {
  defaultPageSize: 10,
  custom: ({ base, http, normalizeParams }) => ({
    getInstallmentSchedule: (id) => http.get(`${base}/${id}/installment-schedule/`),

    getCompanyStatistics: (params = {}) =>
      http.get(`${base}/company-statistics/`, { params: normalizeParams(params) }),

    getEmployeeStatistics: (loanId, employeeId) =>
      http.get(`${base}/employee-statistics/`, {
        params: normalizeParams({ loan_id: loanId, employee_id: employeeId }),
      }),

    getSuggestiveRecovery: (loanType, employee) =>
      http.get(`${base}/suggestive-recovery/`, {
        params: normalizeParams({ loan_type: loanType, employee_id: employee }),
      }),

    getDisbursements: (id) => http.get(`${base}/${id}/disbursements/`),

    disburse: (id, payload) => http.post(`${base}/${id}/disburse/`, payload),

    disburseBatch: (items, payload = {}) =>
      http.post(`${base}/disburse-batch/`, { ...payload, items }),

    voidDisbursement: (disbursementId, payload = {}) =>
      http.post(`${base}/${disbursementId}/void-disbursement/`, payload),

    getErpBankAccounts: (companyId) =>
      http.get(`${base}/erp-bank-accounts/`, { params: { company_id: companyId } }),

    statementPdfPath: (id) => `${base}/reports/${id}/loan-detail/`,
  }),
});

export default loanApi;
