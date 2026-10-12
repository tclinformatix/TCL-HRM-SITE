import { http } from '@/utils/httpClient';
import { MY_LOANS_CONFIG } from '../config/module.config';

const BASE = MY_LOANS_CONFIG.apiBasePath;

export const myLoanApi = {
  getUtils: (params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/utils/`, { params: resolvedParams });
  },

  getPortfolio: () => http.get(`${BASE}/my-portfolio/`),

  get: ({
    companyId,
    company_id,
    status,
    loan_type_id,
    start_date,
    startDate,
    end_date,
    endDate,
    search,
    page = 1,
    pageSize,
    page_size,
    ...rest
  } = {}) => {
    const params = {
      company_id: companyId || company_id,
      status,
      loan_type_id,
      start_date: start_date || startDate,
      end_date: end_date || endDate,
      search,
      page,
      page_size: page_size || pageSize,
      ...rest,
    };
    return http.get(`${BASE}/fetch-employee-loan/`, { params });
  },

  getById: (id, params = {}) => {
    const resolvedParams = { ...params };
    if (params.companyId) resolvedParams.company_id = params.companyId;
    return http.get(`${BASE}/${id}/details/`, { params: resolvedParams });
  },

  getInstallmentSchedule: (id) =>
    http.get(`${BASE}/${id}/installment-schedule/`),

  create: (payload) => http.post(`${BASE}/create/`, payload),

  update: (id, payload) => http.patch(`${BASE}/${id}/update/`, payload),

  delete: (id) => http.delete(`${BASE}/${id}/delete/`),

  submitApproval: (id) => http.post(`${BASE}/${id}/submit/`),

  submit: (id) => http.post(`${BASE}/${id}/submit/`),

  getHistory: (id = null) => {
    const url = id ? `${BASE}/${id}/history/` : `${BASE}/model-history/`;
    return http.get(url);
  },

  getSuggestiveRecovery: (loanType) =>
    http.get(`${BASE}/suggestive-recovery/`, { params: { loan_type: loanType } }),
};

export const employeeLoanApi = myLoanApi;
export default myLoanApi;
