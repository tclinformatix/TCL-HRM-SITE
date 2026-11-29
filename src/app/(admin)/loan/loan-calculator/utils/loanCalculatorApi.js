import { http, normalizeParams } from '@/utils/httpClient';
import { LOAN_CALCULATOR_CONFIG } from '../config/module.config';

const BASE = LOAN_CALCULATOR_CONFIG.apiBasePath;

const KEY_MAP = {
  company: 'company_id',
};

export const loanCalculatorApi = {
  getUtils: (params = {}) =>
    http.get(`${BASE}/utils/`, {
      params: normalizeParams(params, { keyMap: KEY_MAP }),
    }),

  calculateInstallment: (data) => http.post(`${BASE}/calculate-installment/`, data),

  generateSchedule: (data) => http.post(`${BASE}/generate-schedule/`, data),

  checkEligibility: (data) => http.post(`${BASE}/check-eligibility/`, data),

  earlySettlement: (loanId, data) =>
    http.post(`${BASE}/${loanId}/early-settlement/`, data),
};

export default loanCalculatorApi;
