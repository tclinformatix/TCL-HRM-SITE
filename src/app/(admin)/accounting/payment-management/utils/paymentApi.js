import { createCrudApi, erpHttp, normalizeCompanies, normalizeParams } from '@/core';
import {
  PAYMENT_BASE_PATH,
  PAYMENT_LOOKUPS_BASE_PATH,
} from '../config/module.config';

export const paymentCrudApi = createCrudApi(PAYMENT_BASE_PATH, {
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

paymentCrudApi.getUtils = ({ search } = {}) =>
  paymentApi.lookups.companies(search);
paymentCrudApi.submit = (id) => paymentApi.payments.submit(id);
paymentCrudApi.release = (id) => paymentApi.payments.release(id);
paymentCrudApi.post = (id) => paymentApi.payments.post(id);
paymentCrudApi.cancel = (id, reasonOrPayload) =>
  paymentApi.payments.cancel(
    id,
    typeof reasonOrPayload === 'string' ? reasonOrPayload : reasonOrPayload?.reason ?? ''
  );
paymentCrudApi.reverse = (id, payload) => paymentApi.payments.reverse(id, payload);

export const paymentApi = {
  payments: {
    fetch: ({
      company,
      company_id,
      status,
      paymentType,
      payment_type,
      supplier,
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
      paymentCrudApi.get({
        company: company || company_id,
        status,
        payment_type: payment_type || paymentType,
        supplier,
        bank_account: bank_account || bankAccount,
        date_from: date_from ?? dateFrom,
        date_to: date_to ?? dateTo,
        page,
        page_size: page_size ?? pageSize,
      }),
    get: (id) => paymentCrudApi.getById(id),
    create: (data) => paymentCrudApi.create(data),
    update: (id, data) => erpHttp.post(`${PAYMENT_BASE_PATH}/${id}/update/`, data),

    submit: (id) => erpHttp.post(`${PAYMENT_BASE_PATH}/${id}/submit/`, {}),
    release: (id) => erpHttp.post(`${PAYMENT_BASE_PATH}/${id}/release/`, {}),
    post: (id) => erpHttp.post(`${PAYMENT_BASE_PATH}/${id}/post/`, {}),
    cancel: (id, reasonOrPayload) =>
      erpHttp.post(
        `${PAYMENT_BASE_PATH}/${id}/cancel/`,
        typeof reasonOrPayload === 'string'
          ? { reason: reasonOrPayload }
          : { reason: reasonOrPayload?.reason ?? '' }
      ),
    reverse: (id, { reversal_date, reason } = {}) =>
      erpHttp.post(`${PAYMENT_BASE_PATH}/${id}/reverse/`, {
        reversal_date,
        reason,
      }),

    getHistory: (id = null) =>
      id ? paymentCrudApi.getHistory(id) : paymentCrudApi.getModelHistory(),
  },

  payables: {
    open: ({ supplier, company, excludePayment, exclude_payment } = {}) =>
      erpHttp.get(`${PAYMENT_BASE_PATH}/fetch-open-payables/`, {
        params: normalizeParams({
          supplier,
          company,
          exclude_payment: exclude_payment ?? excludePayment,
        }),
      }),
  },

  settlement: {
    preview: ({
      company,
      supplier,
      amount,
      projects,
      purchaseOrders,
      includeBills,
      excludeBills,
      skipBills,
      pinned,
      excludePayment,
    } = {}) =>
      erpHttp.post(`${PAYMENT_BASE_PATH}/allocation-preview/`, {
        company,
        supplier,
        amount,
        projects: projects?.length ? projects : undefined,
        purchase_orders: purchaseOrders?.length ? purchaseOrders : undefined,
        include_bills: includeBills?.length ? includeBills : undefined,
        exclude_bills: excludeBills?.length ? excludeBills : undefined,
        skip_bills: skipBills?.length ? skipBills : undefined,
        pinned: pinned && Object.keys(pinned).length ? pinned : undefined,
        exclude_payment: excludePayment,
      }),

    vendorPosition: ({ company, supplier } = {}) =>
      erpHttp.get(`${PAYMENT_BASE_PATH}/vendor-position/`, {
        params: normalizeParams({ company, supplier }),
      }),
  },

  lookups: {
    companies: async (search) => {
      const res = await erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/companies/`, {
        params: normalizeParams({ search }),
      });
      const companies = normalizeCompanies(res).map((c) => ({
        ...c,
        company_name: c.company_name || c.label || c.name || '',
      }));
      return Array.isArray(res) ? { results: companies, companies } : { ...res, companies };
    },

    bankAccounts: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/bank-accounts/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    suppliers: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/suppliers/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    accounts: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/accounts/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    costCenters: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/cost-centers/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    cheques: (company, { bankAccount, search } = {}) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/cheques/`, {
        params: normalizeParams({
          company_id: company,
          bank_account: bankAccount,
          search,
        }),
      }),

    chequeBooks: (company, bankAccount, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/cheque-books/`, {
        params: normalizeParams({
          company_id: company,
          bank_account: bankAccount,
          search,
        }),
      }),

    purchaseOrders: (company, supplier, search, excludePayment) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/purchase-orders/`, {
        params: normalizeParams({
          company_id: company,
          supplier,
          search,
          exclude_payment: excludePayment,
        }),
      }),

    employees: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/employees/`, {
        params: normalizeParams({ company_id: company, search }),
      }),

    employeePurchaseOrders: (company, employee, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/employee-purchase-orders/`, {
        params: normalizeParams({ company_id: company, employee, search }),
      }),

    employeeBalance: (company, employee) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/employee-balance/`, {
        params: normalizeParams({ company_id: company, employee }),
      }),

    projects: (company, search) =>
      erpHttp.get(`${PAYMENT_LOOKUPS_BASE_PATH}/projects/`, {
        params: normalizeParams({ company_id: company, search }),
      }),
  },
};

export default paymentApi;
