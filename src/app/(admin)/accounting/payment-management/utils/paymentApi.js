import { createCrudApi, erpHttp, normalizeCompanies, normalizeParams } from '@/core';
import { PAYMENT_BASE_PATH } from '../config/module.config';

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
    getUtils: async (params = {}) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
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
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: { static: 'true' },
      });
      const companies = normalizeCompanies(res).map((c) => ({
        ...c,
        company_name: c.company_name || c.label || c.name || '',
      }));
      return Array.isArray(res) ? { results: companies, companies } : { ...res, companies };
    },

    bankAccounts: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          bank_accounts: 'true',
          company_id: company,
          ...(search ? { bank_accounts_search: search } : {}),
          ...(page && page > 1 ? { bank_accounts_page: page } : {}),
        }),
      });
      return res?.bank_accounts || { results: [], next: null, count: 0 };
    },

    suppliers: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          suppliers: 'true',
          company_id: company,
          ...(search ? { suppliers_search: search } : {}),
          ...(page && page > 1 ? { suppliers_page: page } : {}),
        }),
      });
      return res?.suppliers || { results: [], next: null, count: 0 };
    },

    accounts: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          accounts: 'true',
          company_id: company,
          ...(search ? { accounts_search: search } : {}),
          ...(page && page > 1 ? { accounts_page: page } : {}),
        }),
      });
      const payload = res?.accounts || { results: [], next: null, count: 0 };
      const results = Array.isArray(payload.results)
        ? payload.results.filter((a) => String(a?.id ?? '') !== '-1')
        : [];
      return { ...payload, results };
    },

    costCenters: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          cost_centers: 'true',
          company_id: company,
          ...(search ? { cost_centers_search: search } : {}),
          ...(page && page > 1 ? { cost_centers_page: page } : {}),
        }),
      });
      return res?.cost_centers || { results: [], next: null, count: 0 };
    },

    cheques: async (company, { bankAccount, search = '', page = 1 } = {}) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          cheques: 'true',
          company_id: company,
          bank_account: bankAccount,
          ...(search ? { cheques_search: search } : {}),
          ...(page && page > 1 ? { cheques_page: page } : {}),
        }),
      });
      return res?.cheques || { results: [], next: null, count: 0 };
    },

    chequeBooks: async (company, bankAccount, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          cheque_books: 'true',
          company_id: company,
          bank_account: bankAccount,
          ...(search ? { cheque_books_search: search } : {}),
          ...(page && page > 1 ? { cheque_books_page: page } : {}),
        }),
      });
      return res?.cheque_books || { results: [], next: null, count: 0 };
    },

    purchaseOrders: async (company, supplier, search = '', excludePayment, page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          purchase_orders: 'true',
          company_id: company,
          supplier,
          exclude_payment: excludePayment,
          ...(search ? { purchase_orders_search: search } : {}),
          ...(page && page > 1 ? { purchase_orders_page: page } : {}),
        }),
      });
      return res?.purchase_orders || { results: [], next: null, count: 0 };
    },

    employees: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          employees: 'true',
          company_id: company,
          ...(search ? { employees_search: search } : {}),
          ...(page && page > 1 ? { employees_page: page } : {}),
        }),
      });
      return res?.employees || { results: [], next: null, count: 0 };
    },

    employeePurchaseOrders: async (company, employee, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          employee_purchase_orders: 'true',
          company_id: company,
          employee,
          ...(search ? { employee_purchase_orders_search: search } : {}),
          ...(page && page > 1 ? { employee_purchase_orders_page: page } : {}),
        }),
      });
      return res?.employee_purchase_orders || { results: [], next: null, count: 0 };
    },

    employeeBalance: async (company, employee) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          employee_balance: 'true',
          company_id: company,
          employee,
        }),
      });
      return res?.employee_balance ?? res;
    },

    projects: async (company, search = '', page = 1) => {
      const res = await erpHttp.get(`${PAYMENT_BASE_PATH}/utils/`, {
        params: normalizeParams({
          projects: 'true',
          company_id: company,
          ...(search ? { projects_search: search } : {}),
          ...(page && page > 1 ? { projects_page: page } : {}),
        }),
      });
      return res?.projects || { results: [], next: null, count: 0 };
    },
  },
};

export default paymentApi;
