import { createCrudApi, erpHttp, normalizeCompanies, normalizeParams } from '@/core';
import { RECEIPT_BASE_PATH } from '../config/module.config';
import { VOUCHER_UTILS_BASE_PATH } from '../../voucher-management/config/module.config';
import { PAYMENT_LOOKUPS_BASE_PATH } from '../../payment-management/config/module.config';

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
    companies: async () => {
      const res = await erpHttp.get(VOUCHER_UTILS_BASE_PATH, {
        params: { static: 'true' },
      });
      return {
        ...res,
        companies: normalizeCompanies(res),
      };
    },

    bankAccounts: (company) =>
      erpHttp.get('/api/accounting/bank-account/fetch/', {
        params: normalizeParams({
          company,
          company_id: company,
          status: 'ACTIVE',
          page_size: 200,
        }),
      }),

    accounts: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/accounts/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    costCenters: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/cost-centers/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    subsidiaryEntities: (company) =>
      erpHttp.get('/api/accounting/subsidiary-entity/fetch-entities/', {
        params: normalizeParams({
          company_id: company,
          page_size: 200,
          is_active: true,
        }),
      }),

    cheques: (company) =>
      erpHttp.get('/api/accounting/cheque/fetch/', {
        params: normalizeParams({
          company,
          direction: 'RECEIVED',
          page_size: 200,
        }),
      }),
  },
};

export default receiptApi;
