import { createCrudApi, erpHttp, normalizeCompanies, normalizeParams, todayDhaka } from '@/core';
import {
  VOUCHER_BASE_PATH,
  VOUCHER_LINE_UTILS_BASE_PATH,
  VOUCHER_UTILS_BASE_PATH,
} from '../config/module.config';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

export const voucherCrudApi = createCrudApi(VOUCHER_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  utilsUrl: VOUCHER_UTILS_BASE_PATH,
  listPath: '/fetch-journal-entries/',
  detailPath: '/fetch-journal-entry/',
  createPath: '/create-journal-entry/',
  updatePath: '/update-journal-entry/',
  deletePath: '/delete-journal-entry/',
  historyPath: '/fetch-journal-entry-history/',
  modelHistoryPath: '/fetch-journal-entry-model-history/',
});

export const voucherUtilsApi = {
  getJournalUtils: async () => {
    const res = await erpHttp.get(VOUCHER_UTILS_BASE_PATH, {
      params: { static: 'true' },
    });
    return {
      ...res,
      companies: normalizeCompanies(res),
    };
  },

  getCompanyCurrencies: async (companyId) => {
    const res = await erpHttp.get(VOUCHER_UTILS_BASE_PATH, {
      params: normalizeParams({
        static: 'true',
        company_id: companyId,
        company_journals: 'true',
        company_fiscal_period: 'true',
        company_currency: 'true',
        accounting_condigurations: 'true',
      }),
    });
    return {
      ...res,
      company_journals: unwrapUtilsList(res?.company_journals),
      company_currency: unwrapUtilsList(res?.company_currency),
      company_fiscal_period: unwrapUtilsList(res?.company_fiscal_period),
    };
  },

  getCOAUtils: async (params = {}) =>
    erpHttp.get('/api/accounting/accounting-utils/coa-entity/utils/', {
      params: normalizeParams({ coa_entity_type: params?.coa_entity_type }),
    }),

  // Legacy typo alias preserved for backward compatibility
  getCOAUtis: async (params = {}) => voucherUtilsApi.getCOAUtils(params),
};

export const voucherApi = {
  pdfPreviewSource: 'voucher',

  getAll: (companyId, params = {}) => {
    const p = params || {};
    const statusValue = Array.isArray(p.status)
      ? p.status.filter(Boolean).join(',')
      : p.status;
    return voucherCrudApi.get({
      company_id: companyId,
      search: p.search,
      journal_id: p.journal_id,
      status: statusValue,
      is_system_generated: p.is_system_generated,
      ordering: p.ordering,
      page: p.pageNo && p.pageNo !== 0 ? p.pageNo : p.page,
      page_size: p.pageSize ?? p.page_size,
      start_date: p.start_date,
      end_date: p.end_date,
    });
  },

  getWorkflowRole: (companyId) =>
    erpHttp.get(`${VOUCHER_BASE_PATH}/voucher-workflow-role/`, {
      params: normalizeParams({ company_id: companyId }),
    }),

  postJournal: (id) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/${id}/post-journal-entry/`, {}),
  post: (id) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/${id}/post-journal-entry/`, {}),

  get: (id) => voucherCrudApi.getById(id),
  getById: (id) => voucherCrudApi.getById(id),

  getHistory: (id = null) =>
    id ? voucherCrudApi.getHistory(id) : voucherCrudApi.getModelHistory(),

  getLines: async (entryId) => {
    const data = await erpHttp.get(`${VOUCHER_BASE_PATH}/${entryId}/fetch-journal-lines/`);
    return data?.lines || data?.journal_lines || [];
  },

  create: (data) => voucherCrudApi.create(data),

  update: (id, data) => voucherCrudApi.update(id, data),

  delete: (id) => voucherCrudApi.delete(id),

  submitJournal: (id) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/${id}/submit-journal-entry/`, {}),
  submit: (id) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/${id}/submit-journal-entry/`, {}),

  resubmit: (id) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/${id}/resubmit-journal-entry/`, {}),

  revise: (id, payload) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/${id}/revise/`, payload),

  reverse: (id, data) => {
    const payload =
      typeof data === 'string'
        ? { reversal_date: todayDhaka(), reason: data }
        : data;
    return erpHttp.patch(`${VOUCHER_BASE_PATH}/${id}/reverse-journal-entry/`, payload);
  },

  archive: (id, data) =>
    erpHttp.patch(`${VOUCHER_BASE_PATH}/${id}/archive-journal-entry/`, data),

  getNextVouCode: (typeId, date) =>
    erpHttp.get(`${VOUCHER_BASE_PATH}/get-next-journal-doc-no/`, {
      params: normalizeParams({ journal_pk: typeId, tx_date: date }),
    }),

  getExport: (entryId) =>
    erpHttp.blob(`${VOUCHER_BASE_PATH}/${entryId}/export-journal-entry/`),
  exportPdf: (entryId) =>
    erpHttp.blob(`${VOUCHER_BASE_PATH}/${entryId}/export-journal-entry/`),

  exportExcel: (entryId) =>
    erpHttp.blob(`${VOUCHER_BASE_PATH}/${entryId}/excel-export-journal-entry/`),
};

export const voucherLineApi = {
  get: (entryId) =>
    erpHttp.get(`${VOUCHER_BASE_PATH}/${entryId}/fetch-journal-lines/`),

  create: (data) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/add-journal-line/`, data),

  update: (lineId, data) =>
    erpHttp.patch(`${VOUCHER_BASE_PATH}/${lineId}/update-journal-line/`, data),

  delete: (lineId) =>
    erpHttp.delete(`${VOUCHER_BASE_PATH}/${lineId}/delete-journal-line/`),

  getUtils: async (compId, params = {}) => {
    const hasSpecific =
      Boolean(params.account_search) ||
      Boolean(params.cost_center_search) ||
      Boolean(params.accounts) ||
      Boolean(params.cost_centers);
    const reqAccounts =
      params.accounts ?? (params.account_search || !hasSpecific ? 'true' : undefined);
    const reqCostCenters =
      params.cost_centers ?? (params.cost_center_search || !hasSpecific ? 'true' : undefined);

    const res = await erpHttp.get(VOUCHER_LINE_UTILS_BASE_PATH, {
      params: normalizeParams({
        company_id: compId,
        accounts: reqAccounts,
        cost_centers: reqCostCenters,
        ...params,
      }),
    });

    return {
      ...res,
      accounts: res?.accounts !== undefined ? unwrapUtilsList(res.accounts) : res?.accounts,
      cost_centers:
        res?.cost_centers !== undefined ? unwrapUtilsList(res.cost_centers) : res?.cost_centers,
    };
  },

  getSubsidiaries: async (compId, params = {}) => {
    const res = await erpHttp.get(VOUCHER_LINE_UTILS_BASE_PATH, {
      params: normalizeParams({
        company_id: compId,
        subsidiary_entities: 'true',
        ...params,
      }),
    });
    return res?.subsidiary_entities !== undefined
      ? unwrapUtilsList(res.subsidiary_entities)
      : unwrapUtilsList(res);
  },

  downloadTemplate: (entryId) =>
    erpHttp.blob(`${VOUCHER_BASE_PATH}/download-journal-line-template/`, {
      params: normalizeParams({ journal_entry_id: entryId }),
    }),

  bulkUpload: (formData) =>
    erpHttp.post(`${VOUCHER_BASE_PATH}/bulk-upload-journal-line/`, formData),
};

export default voucherApi;
