import { createCrudApi, erpHttp, normalizeCompanies, normalizeParams } from '@/core';
import { RECEIPT_BASE_PATH } from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const receiptCrudApi = createCrudApi(RECEIPT_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company',
  listPath: '/fetch/',
  detailPath: '/get/',
  createPath: '/create/',
  historyPath: '/get-history/',
  modelHistoryPath: '/get-model-history/',
  includeUpdate: false,
  includeDelete: false,
  includeUtils: false,
});

receiptCrudApi.getUtils = () => receiptApi.lookups.companies();
receiptCrudApi.submit = (id) => receiptApi.receipts.submit(id);
receiptCrudApi.approve = (id) => receiptApi.receipts.approve(id);
receiptCrudApi.post = (id) => receiptApi.receipts.post(id);
receiptCrudApi.reject = (id, reasonOrPayload) =>
  receiptApi.receipts.reject(
    id,
    typeof reasonOrPayload === 'string'
      ? reasonOrPayload
      : reasonOrPayload?.rejection_reason ?? reasonOrPayload?.reason ?? ''
  );
receiptCrudApi.cancel = (id, reasonOrPayload) =>
  receiptApi.receipts.cancel(
    id,
    typeof reasonOrPayload === 'string' ? reasonOrPayload : reasonOrPayload?.reason ?? ''
  );
receiptCrudApi.reverse = (id, payload) => receiptApi.receipts.reverse(id, payload);
receiptCrudApi.allocate = (id, data) => receiptApi.receipts.allocate(id, data);

export const receiptApi = {
  receipts: {
    fetch: ({
      company,
      company_id,
      status,
      receiptType,
      receipt_type,
      bankAccount,
      bank_account,
      dateFrom,
      date_from,
      dateTo,
      date_to,
      page,
      pageSize,
      page_size,
    } = {}) =>
      receiptCrudApi.get({
        company: company || company_id,
        status,
        receipt_type: receipt_type || receiptType,
        bank_account: bank_account || bankAccount,
        date_from: date_from ?? dateFrom,
        date_to: date_to ?? dateTo,
        page,
        page_size: page_size ?? pageSize,
      }),
    get: (id) => receiptCrudApi.getById(id),
    create: (data) => receiptCrudApi.create(data),

    allocate: (id, data) =>
      erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/allocate/`, data),

    submit: (id) => erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/submit/`, {}),
    approve: (id) => erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/approve/`, {}),
    post: (id) => erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/post/`, {}),
    reject: (id, rejection_reason) =>
      erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/reject/`, { rejection_reason }),
    cancel: (id, reason) =>
      erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/cancel/`, { reason }),
    reverse: (id, { reversal_date, reason } = {}) =>
      erpHttp.post(`${RECEIPT_BASE_PATH}/${id}/reverse/`, {
        reversal_date,
        reason,
      }),

    getHistory: (id = null) =>
      id ? receiptCrudApi.getHistory(id) : receiptCrudApi.getModelHistory(),
  },

  lookups: {
    getUtils: async (params = {}) => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: normalizeParams(params),
      });
      if (res?.accounts && Array.isArray(res.accounts.results)) {
        return {
          ...res,
          accounts: {
            ...res.accounts,
            results: res.accounts.results.filter((a) => String(a?.id ?? '') !== '-1'),
          },
        };
      }
      return res;
    },

    companies: async () => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: { static: 'true' },
      });
      return {
        ...res,
        companies: normalizeCompanies(res),
      };
    },

    bankAccounts: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          bank_accounts: 'true',
          company_id: company,
          ...(search ? { bank_accounts_search: search } : {}),
          ...(page && page > 1 ? { bank_accounts_page: page } : {}),
        }),
      });
      return unwrapUtilsList(res?.bank_accounts);
    },

    accounts: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          accounts: 'true',
          company_id: company,
          ...(search ? { accounts_search: search } : {}),
          ...(page && page > 1 ? { accounts_page: page } : {}),
        }),
      });
      const payload = res?.accounts;
      return {
        results: unwrapUtilsList(payload)
          .filter((a) => String(a?.id ?? '') !== '-1')
          .map((a) => ({
            ...a,
            label:
              a?.label ||
              [a?.code || a?.account_code, a?.name || a?.account_name]
                .filter(Boolean)
                .join(' — ') ||
              a?.title ||
              String(a?.id ?? ''),
          })),
        next: payload?.next ?? null,
        count: typeof payload?.count === 'number' ? payload.count : undefined,
      };
    },

    costCenters: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          cost_centers: 'true',
          company_id: company,
          ...(search ? { cost_centers_search: search } : {}),
          ...(page && page > 1 ? { cost_centers_page: page } : {}),
        }),
      });
      const payload = res?.cost_centers;
      return {
        results: unwrapUtilsList(payload).map((c) => ({
          ...c,
          label:
            c?.label ||
            [c?.short_name || c?.code, c?.cost_center_name || c?.name]
              .filter(Boolean)
              .join(' — ') ||
            c?.title ||
            String(c?.id ?? ''),
        })),
        next: payload?.next ?? null,
        count: typeof payload?.count === 'number' ? payload.count : undefined,
      };
    },

    subsidiaryEntities: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          subsidiary_entities: 'true',
          company_id: company,
          ...(search ? { subsidiary_entities_search: search } : {}),
          ...(page && page > 1 ? { subsidiary_entities_page: page } : {}),
        }),
      });
      return unwrapUtilsList(res?.subsidiary_entities);
    },

    cheques: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${RECEIPT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          cheques: 'true',
          company_id: company,
          ...(search ? { cheques_search: search } : {}),
          ...(page && page > 1 ? { cheques_page: page } : {}),
        }),
      });
      return unwrapUtilsList(res?.cheques);
    },
  },
};

export default receiptApi;
