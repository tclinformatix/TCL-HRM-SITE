import { createCrudApi, erpHttp, normalizeParams } from '@/core';
import {
  BANK_ACCOUNT_BASE_PATH,
  BANK_BASE_PATH,
  BANK_BRANCH_BASE_PATH,
} from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const banksCrudApi = createCrudApi(BANK_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/create/',
  updatePath: '/update/',
  historyPath: '/get-bank-history/',
  modelHistoryPath: '/get-bank-model-history/',
  includeDelete: false,
});

export const bankAccountsCrudApi = createCrudApi(BANK_ACCOUNT_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/create/',
  updatePath: '/update/',
  historyPath: '/get-bank-account-history/',
  modelHistoryPath: '/get-bank-account-model-history/',
  includeDelete: false,
});

export const bankApi = {
  getBankUtils: async (companyId = '') => {
    const params = companyId
      ? { static: 'true', banks: 'true', company_id: companyId }
      : { static: 'true' };
    const res = await erpHttp.get(`${BANK_BASE_PATH}/utils/`, { params });
    return {
      ...res,
      banks: unwrapUtilsList(res?.banks),
    };
  },

  getBankAccountUtils: async (companyId = '') => {
    const params = companyId
      ? { static: 'true', banks: 'true', company_id: companyId }
      : { static: 'true' };
    const res = await erpHttp.get(`${BANK_ACCOUNT_BASE_PATH}/utils/`, { params });
    return {
      ...res,
      banks: unwrapUtilsList(res?.banks),
    };
  },

  getGlAccounts: (companyId, search = '', page = 1, { includeHeaders = false } = {}) =>
    erpHttp.get(`${BANK_ACCOUNT_BASE_PATH}/utils/`, {
      params: normalizeParams({
        gl_accounts: 'true',
        company_id: companyId,
        ...(includeHeaders ? { include_headers: 'true' } : {}),
        ...(search ? { gl_accounts_search: search } : {}),
        ...(page && page > 1 ? { gl_accounts_page: page } : {}),
      }),
    }),

  getCurrencies: async (companyId, search = '', page = 1) => {
    const res = await erpHttp.get(`${BANK_ACCOUNT_BASE_PATH}/utils/`, {
      params: normalizeParams({
        currencies: 'true',
        company_id: companyId,
        ...(search ? { currencies_search: search } : {}),
        ...(page && page > 1 ? { currencies_page: page } : {}),
      }),
    });
    return {
      ...res,
      currencies: unwrapUtilsList(res?.currencies),
    };
  },

  getBranches: async (companyId, bankId = null, search = '', page = 1) => {
    const res = await erpHttp.get(`${BANK_ACCOUNT_BASE_PATH}/utils/`, {
      params: normalizeParams({
        branches: 'true',
        company_id: companyId,
        ...(bankId ? { bank_id: bankId } : {}),
        ...(search ? { branches_search: search } : {}),
        ...(page && page > 1 ? { branches_page: page } : {}),
      }),
    });
    return {
      ...res,
      branches: unwrapUtilsList(res?.branches),
    };
  },

  getCompanies: () =>
    erpHttp.get(`${BANK_BASE_PATH}/utils/`, { params: { static: 'true' } }),

  getCompanyCurrencies: async (companyId) => {
    const res = await erpHttp.get('/api/accounting/accounting-utils/journal-entries/utils/', {
      params: { company_currency: 'true', company_id: companyId },
    });
    return {
      ...res,
      company_currency: unwrapUtilsList(res?.company_currency),
    };
  },

  banks: {
    list: ({ company, company_id, status, page, pageSize, page_size, search } = {}) =>
      banksCrudApi.get({
        company_id: company_id || company,
        status,
        page,
        page_size: page_size ?? pageSize,
        search,
      }),
    fetch: ({ company, company_id, status, page, pageSize, page_size, search } = {}) =>
      banksCrudApi.get({
        company_id: company_id || company,
        status,
        page,
        page_size: page_size ?? pageSize,
        search,
      }),
    get: (id) => banksCrudApi.getById(id),
    create: (data) => banksCrudApi.create(data),
    update: (id, data) => banksCrudApi.update(id, data),
    getHistory: (id) => banksCrudApi.getHistory(id),
    getModelHistory: () => banksCrudApi.getModelHistory(),
  },

  branches: {
    listByBank: (bankId) =>
      erpHttp.get(`${BANK_BRANCH_BASE_PATH}/fetch/`, {
        params: normalizeParams({ bank: bankId }),
      }),
    fetchByBank: (bankId) =>
      erpHttp.get(`${BANK_BRANCH_BASE_PATH}/fetch/`, {
        params: normalizeParams({ bank: bankId }),
      }),
    create: (data) => erpHttp.post(`${BANK_BRANCH_BASE_PATH}/create/`, data),
  },

  accounts: {
    list: ({ company, company_id, bank, status, page, pageSize, page_size, search } = {}) =>
      bankAccountsCrudApi.get({
        company_id: company_id || company,
        bank,
        status,
        page,
        page_size: page_size ?? pageSize,
        search,
      }),
    fetch: ({ company, company_id, bank, status, page, pageSize, page_size, search } = {}) =>
      bankAccountsCrudApi.get({
        company_id: company_id || company,
        bank,
        status,
        page,
        page_size: page_size ?? pageSize,
        search,
      }),
    get: (id) => bankAccountsCrudApi.getById(id),
    create: (data) => bankAccountsCrudApi.create(data),
    update: (id, data) => bankAccountsCrudApi.update(id, data),
    changeStatus: (id, { status, note } = {}) =>
      erpHttp.post(`${BANK_ACCOUNT_BASE_PATH}/${id}/change-status/`, { status, note }),
    glBalance: (id, asOf) =>
      erpHttp.get(`${BANK_ACCOUNT_BASE_PATH}/${id}/gl-balance/`, {
        params: normalizeParams({ as_of: asOf }),
      }),
    statusHistory: (id) =>
      erpHttp.get(`${BANK_ACCOUNT_BASE_PATH}/${id}/status-history/`),
    getHistory: (id) => bankAccountsCrudApi.getHistory(id),
    getModelHistory: () => bankAccountsCrudApi.getModelHistory(),
  },
};

export default bankApi;
