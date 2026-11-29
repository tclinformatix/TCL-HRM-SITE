import { http } from '@/utils/httpClient';
import { LOAN_REPAYMENTS_CONFIG } from '../config/module.config';

const BASE = LOAN_REPAYMENTS_CONFIG.apiBasePath;

export const loanRepaymentApi = {
  get: (params = {}) => http.get(`${BASE}/fetch-all/`, { params }),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  getApprovedLoans: () =>
    http.get('/api/service_payroll/employee-loans/fetch-all/', {
      params: { status: 'APPROVED' },
    }),

  getPayPeriods: () => http.get('/api/service_payroll/pay-periods/fetch-all/'),
};

export default loanRepaymentApi;
