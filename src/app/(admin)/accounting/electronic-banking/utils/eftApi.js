import { createCrudApi, erpHttp } from '@/core';
import { EFT_BASE_PATH } from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const EFT_STATUS_COLORS = {
  GENERATED: 'secondary',
  TRANSMITTED: 'primary',
  ACKED: 'info',
  SETTLED: 'success',
  REJECTED: 'danger',
};

/** Lifecycle actions available per EFT status. */
export const eftActions = (inst) => {
  const out = [];
  if (inst?.status === 'GENERATED') {
    out.push({ key: 'transmit', label: 'Transmit', variant: 'primary', icon: 'solar:upload-broken' });
  }
  if (inst?.status === 'TRANSMITTED') {
    out.push({
      key: 'acknowledge',
      label: 'Acknowledge',
      variant: 'info',
      icon: 'solar:check-read-broken',
      needs: 'ref',
    });
  }
  if (['TRANSMITTED', 'ACKED'].includes(inst?.status)) {
    out.push({
      key: 'settle',
      label: 'Settle',
      variant: 'success',
      icon: 'solar:money-bag-broken',
      needs: 'ref',
    });
  }
  if (['GENERATED', 'TRANSMITTED', 'ACKED'].includes(inst?.status)) {
    out.push({
      key: 'reject',
      label: 'Reject',
      variant: 'soft-danger',
      icon: 'solar:close-circle-broken',
      needs: 'reason',
    });
  }
  return out;
};

export const eftApi = createCrudApi(EFT_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/generate/',
  historyPath: '/get-eft-history/',
  modelHistoryPath: '/get-eft-model-history/',
  includeDelete: false,
  custom: ({ base, http }) => ({
    generate: (payload) => http.post(`${base}/generate/`, payload),
    transmit: (id) => http.post(`${base}/${id}/transmit/`, {}),
    acknowledge: (id, settlement_ref) =>
      http.post(`${base}/${id}/acknowledge/`, { settlement_ref }),
    settle: (id, settlement_ref) =>
      http.post(`${base}/${id}/settle/`, { settlement_ref }),
    reject: (id, reason) => http.post(`${base}/${id}/reject/`, { reason }),
    lookups: {
      bankAccounts: async (company, search = '', page = 1) => {
        const res = await http.get(`${base}/utils/`, {
          params: {
            bank_accounts: 'true',
            company_id: company,
            ...(search ? { bank_accounts_search: search } : {}),
            ...(page && page > 1 ? { bank_accounts_page: page } : {}),
          },
        });
        return unwrapUtilsList(res?.bank_accounts);
      },
      payments: async (company, search = '', page = 1) => {
        const res = await http.get(`${base}/utils/`, {
          params: {
            payments: 'true',
            company_id: company,
            ...(search ? { payments_search: search } : {}),
            ...(page && page > 1 ? { payments_page: page } : {}),
          },
        });
        return unwrapUtilsList(res?.payments);
      },
    },
  }),
});

export default eftApi;
