import { createCrudApi, erpHttp } from '@/core';
import {
  VOUCHER_TYPE_BASE_PATH,
  VOUCHER_TYPE_UTILS_URL,
} from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const voucherTypeApi = createCrudApi(VOUCHER_TYPE_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch-journals/',
  utilsUrl: VOUCHER_TYPE_UTILS_URL,
  createPath: '/create-journal/',
  updatePath: '/update-journal/',
  updateMethod: 'put',
  deletePath: '/delete-journal/',
  historyPath: '/get-journal-history/',
  modelHistoryPath: '/get-journal-model-history/',
  custom: ({ http }) => ({
    getCompanyCurrencies: async (companyId, { page = 1, search = '' } = {}) => {
      if (!companyId) return { results: [], count: 0, next: null };
      const params = {
        company_currency: 'true',
        company_id: companyId,
        _page: page,
      };
      if (search && String(search).trim()) {
        params._search = String(search).trim();
      }
      const res = await http.get(VOUCHER_TYPE_UTILS_URL, { params });
      const raw = res?.company_currency;
      const results = unwrapUtilsList(raw);
      return {
        results,
        count: raw?.count ?? results.length,
        next: raw?.next ?? null,
      };
    },
  }),
});

export const utilsApi = {
  getJournalUtils: (params = { static: 'true' }) => voucherTypeApi.getUtils(params),
  getCompanyCurrencies: (companyId, opts) =>
    voucherTypeApi.getCompanyCurrencies(companyId, opts),
};

export default voucherTypeApi;
