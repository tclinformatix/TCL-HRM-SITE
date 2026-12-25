import { http } from '@/utils/httpClient';

const BASE_PATH = '/api/service_payroll/payroll/disbursement-settings';

/**
 * Company-level default disbursement settings (payment method, ERP accounts,
 * override toggle, and bank advice reference pattern / template).
 */
export const payrollDisbursementSettingsApi = {
  getCompanies: () =>
    http.get(`${BASE_PATH}/utils/`).then((data) => data?.companies || []),

  get: (companyId) =>
    http.get(`${BASE_PATH}/`, { params: { company_id: companyId } }),

  save: (settings, payload) =>
    settings?.id
      ? http.patch(`${BASE_PATH}/${settings.id}/update/`, payload)
      : http.post(`${BASE_PATH}/create/`, payload),
};

export default payrollDisbursementSettingsApi;
