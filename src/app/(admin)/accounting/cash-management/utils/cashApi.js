import { createCrudApi, erpHttp } from '@/core';
import { CASH_MANAGEMENT_BASE_PATH } from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const cashApi = createCrudApi(CASH_MANAGEMENT_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/company-position/',
  utilsPath: '/utils/',
  createPath: '/restrict/',
  historyPath: '/get-cash-history/',
  modelHistoryPath: '/get-cash-model-history/',
  includeDelete: false,
  custom: ({ base, http }) => ({
    companyPosition: (companyId, params = {}) =>
      http.get(`${base}/company-position/`, {
        params: { company_id: companyId, ...params },
      }),

    bankPosition: (bankAccountId, params = {}) =>
      http.get(`${base}/bank-position/`, {
        params: { bank_account: bankAccountId, ...params },
      }),

    groupPosition: (companies = [], params = {}) => {
      const ids = Array.isArray(companies) ? companies.join(',') : String(companies || '');
      return http.get(`${base}/group-position/`, {
        params: { ...(ids ? { companies: ids } : {}), ...params },
      });
    },

    concentration: (companyId, params = {}) =>
      http.get(`${base}/concentration/`, {
        params: { company: companyId, ...params },
      }),

    restrict: (payload) => http.post(`${base}/restrict/`, payload),

    releaseRestriction: (id) =>
      http.post(`${base}/${id}/release-restriction/`, {}),

    getBankAccounts: async (companyId) => {
      if (!companyId) return [];
      const res = await http.get(`${base}/utils/`, {
        params: { bank_accounts: 'true', company_id: companyId },
      });
      return unwrapUtilsList(res?.bank_accounts);
    },
  }),
});

export default cashApi;
