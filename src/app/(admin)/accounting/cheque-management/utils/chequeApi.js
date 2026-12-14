import { createCrudApi, erpHttp, normalizeParams } from '@/core';
import {
  CHEQUE_BASE_PATH,
  CHEQUE_BOOK_BASE_PATH,
  DEPOSIT_SLIP_BASE_PATH,
} from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const chequeBookCrudApi = createCrudApi(CHEQUE_BOOK_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/create/',
  updatePath: '/update/',
  historyPath: '/get-cheque-book-history/',
  modelHistoryPath: '/get-cheque-book-model-history/',
  includeDelete: false,
});

export const chequeCrudApi = createCrudApi(CHEQUE_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/create-issued/',
  updatePath: '/update/',
  historyPath: '/get-cheque-history/',
  modelHistoryPath: '/get-cheque-model-history/',
  includeDelete: false,
});

export const depositSlipCrudApi = createCrudApi(DEPOSIT_SLIP_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/create/',
  historyPath: '/get-deposit-slip-history/',
  modelHistoryPath: '/get-deposit-slip-model-history/',
  includeDelete: false,
});

export const chequeApi = {
  books: {
    list: ({ bank_account, company_id, company, status, search, page, page_size, pageSize } = {}) =>
      chequeBookCrudApi.get({
        bank_account,
        company_id: company_id || company,
        status,
        search,
        page,
        page_size: page_size ?? pageSize,
      }),
    fetch: ({ bank_account, company_id, company, status, search, page, page_size, pageSize } = {}) =>
      chequeBookCrudApi.get({
        bank_account,
        company_id: company_id || company,
        status,
        search,
        page,
        page_size: page_size ?? pageSize,
      }),
    get: (id) => chequeBookCrudApi.getById(id),
    leaves: (id) => erpHttp.get(`${CHEQUE_BOOK_BASE_PATH}/${id}/leaves/`),
    create: (data) => chequeBookCrudApi.create(data),
    update: (id, data) => chequeBookCrudApi.update(id, data),
    close: (id) => erpHttp.post(`${CHEQUE_BOOK_BASE_PATH}/${id}/close/`, {}),
    getHistory: (id) => chequeBookCrudApi.getHistory(id),
    getModelHistory: () => chequeBookCrudApi.getModelHistory(),
  },

  cheques: {
    list: ({
      company,
      company_id,
      direction,
      status,
      bankAccount,
      bank_account,
      search,
      subsidiary_entity,
      payee_name,
      drawer_name,
      page,
      pageSize,
      page_size,
    } = {}) =>
      chequeCrudApi.get({
        company_id: company_id || company,
        direction,
        status,
        bank_account: bank_account || bankAccount,
        search,
        subsidiary_entity,
        payee_name,
        drawer_name,
        page,
        page_size: page_size ?? pageSize,
      }),
    fetch: ({
      company,
      company_id,
      direction,
      status,
      bankAccount,
      bank_account,
      search,
      subsidiary_entity,
      payee_name,
      drawer_name,
      page,
      pageSize,
      page_size,
    } = {}) =>
      chequeCrudApi.get({
        company_id: company_id || company,
        direction,
        status,
        bank_account: bank_account || bankAccount,
        search,
        subsidiary_entity,
        payee_name,
        drawer_name,
        page,
        page_size: page_size ?? pageSize,
      }),
    get: (id) => chequeCrudApi.getById(id),
    pdcRegister: ({ company, company_id, direction, search, page, pageSize, page_size } = {}) =>
      erpHttp.get(`${CHEQUE_BASE_PATH}/pdc-register/`, {
        params: normalizeParams({
          company_id: company_id || company,
          direction,
          search,
          page,
          page_size: page_size ?? pageSize,
        }),
      }),
    createIssued: (data) => erpHttp.post(`${CHEQUE_BASE_PATH}/create-issued/`, data),
    createReceived: (data) => erpHttp.post(`${CHEQUE_BASE_PATH}/create-received/`, data),
    update: (id, data) => chequeCrudApi.update(id, data),

    // Outgoing transitions
    issue: (id) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/issue/`, {}),
    present: (id) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/present/`, {}),
    postDuePdc: (id) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/post-due-pdc/`, {}),
    stop: (id, reason) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/stop/`, { reason }),
    cancel: (id, reason) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/cancel/`, { reason }),

    // Incoming transitions
    deposit: (id) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/deposit/`, {}),
    receivePost: (id) => erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/receive-post/`, {}),

    // Shared lifecycle
    clear: (id, clearDate) =>
      erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/clear/`, { clear_date: clearDate }),
    bounce: (id, { reason, note, fee_amount } = {}) =>
      erpHttp.post(`${CHEQUE_BASE_PATH}/${id}/bounce/`, { reason, note, fee_amount }),
    getHistory: (id) => chequeCrudApi.getHistory(id),
    getModelHistory: () => chequeCrudApi.getModelHistory(),
  },

  slips: {
    list: ({ company, company_id, page, page_size, pageSize, search } = {}) =>
      depositSlipCrudApi.get({
        company_id: company_id || company,
        company: company_id || company,
        page,
        page_size: page_size ?? pageSize,
        search,
      }),
    fetch: ({ company, company_id, page, page_size, pageSize, search } = {}) =>
      depositSlipCrudApi.get({
        company_id: company_id || company,
        company: company_id || company,
        page,
        page_size: page_size ?? pageSize,
        search,
      }),
    get: (id) => depositSlipCrudApi.getById(id),
    create: (data) =>
      depositSlipCrudApi.create({
        company_id: data?.company || data?.company_id,
        company: data?.company || data?.company_id,
        ...data,
      }),
    addCheques: (id, cheques) =>
      erpHttp.post(`${DEPOSIT_SLIP_BASE_PATH}/${id}/add-cheques/`, { cheques }),
    getHistory: (id) => depositSlipCrudApi.getHistory(id),
    getModelHistory: () => depositSlipCrudApi.getModelHistory(),
  },

  lookups: {
    chequeUtils: (params = {}) =>
      erpHttp.get(`${CHEQUE_BASE_PATH}/utils/`, { params: normalizeParams(params) }),

    depositSlipUtils: (companyId) =>
      erpHttp.get(`${DEPOSIT_SLIP_BASE_PATH}/utils/`, {
        params: normalizeParams({ cheques: 'true', company_id: companyId }),
      }),

    companies: () =>
      erpHttp.get(`${CHEQUE_BASE_PATH}/utils/`, { params: { static: 'true' } }),

    bankAccounts: (companyId) =>
      erpHttp.get(`${CHEQUE_BASE_PATH}/utils/`, {
        params: normalizeParams({ bank_accounts: 'true', company_id: companyId }),
      }),

    banks: async (companyId) => {
      const res = await erpHttp.get('/api/accounting/bank/utils/', {
        params: normalizeParams({ banks: 'true', company_id: companyId }),
      });
      return { ...res, banks: unwrapUtilsList(res?.banks) };
    },

    accounts: (companyId) =>
      erpHttp.get('/api/accounting/account/get-accounts/', {
        params: normalizeParams({ company_uuid: companyId }),
      }),

    journals: (companyId) =>
      erpHttp.get('/api/accounting/accounting-utils/journal/utils/', {
        params: normalizeParams({ company_id: companyId, static: 'true' }),
      }),

    costCenters: (companyId) =>
      erpHttp.get('/api/accounting/cost-center/fetch/', {
        params: normalizeParams({ company: companyId, is_active: true }),
      }),

    projects: () => erpHttp.get('/api/project-management/projects/fetch-projects/'),

    subsidiaryEntities: (companyId) =>
      erpHttp.get('/api/accounting/subsidiary-entity/fetch-entities/', {
        params: normalizeParams({ company_id: companyId, page_size: 200, is_active: true }),
      }),
  },
};

export default chequeApi;
