import { createCrudApi, erpHttp, normalizeParams } from '@/core';
import {
  CHEQUE_BASE_PATH,
  PRINT_TEMPLATE_BASE_PATH,
} from '../config/module.config';
import { openPdfBlobPreview } from '../../_shared/accountingApiUtils';

export const openPdfBlob = openPdfBlobPreview;

export const printTemplateCrudApi = createCrudApi(PRINT_TEMPLATE_BASE_PATH, {
  client: erpHttp,
  companyParamKey: 'company_id',
  listPath: '/fetch/',
  detailPath: '/get/',
  utilsPath: '/utils/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  historyPath: '/get-cheque-print-template-history/',
  modelHistoryPath: '/get-cheque-print-template-model-history/',
});

export const chequePrintApi = {
  templates: {
    list: ({ company, company_id, bank, page, page_size, pageSize, search } = {}) =>
      erpHttp.get(`${PRINT_TEMPLATE_BASE_PATH}/fetch/`, {
        params: normalizeParams({
          company: company || company_id,
          company_id: company_id || company,
          bank,
          page,
          page_size: page_size ?? pageSize,
          search,
        }),
      }),

    fetch: ({ company, company_id, bank, page, page_size, pageSize, search } = {}) =>
      erpHttp.get(`${PRINT_TEMPLATE_BASE_PATH}/fetch/`, {
        params: normalizeParams({
          company: company || company_id,
          company_id: company_id || company,
          bank,
          page,
          page_size: page_size ?? pageSize,
          search,
        }),
      }),

    get: (id, company) =>
      erpHttp.get(`${PRINT_TEMPLATE_BASE_PATH}/${id}/get/`, {
        params: normalizeParams({ company, company_id: company }),
      }),

    create: (data, company) =>
      erpHttp.post(`${PRINT_TEMPLATE_BASE_PATH}/create/`, data, {
        params: normalizeParams({ company, company_id: company }),
      }),

    update: (id, data, company) =>
      erpHttp.patch(`${PRINT_TEMPLATE_BASE_PATH}/${id}/update/`, data, {
        params: normalizeParams({ company, company_id: company }),
      }),

    delete: (id, company) =>
      erpHttp.delete(`${PRINT_TEMPLATE_BASE_PATH}/${id}/delete/`, {
        params: normalizeParams({ company, company_id: company }),
      }),

    setDefault: (id, company) =>
      erpHttp.post(
        `${PRINT_TEMPLATE_BASE_PATH}/${id}/set-default/`,
        {},
        { params: normalizeParams({ company, company_id: company }) }
      ),

    testPrint: (id, company) =>
      erpHttp.blob(`${PRINT_TEMPLATE_BASE_PATH}/${id}/test-print/`, {
        params: normalizeParams({ company, company_id: company }),
      }),

    getHistory: (id) => printTemplateCrudApi.getHistory(id),
    getModelHistory: () => printTemplateCrudApi.getModelHistory(),
  },

  cheque: {
    preview: (chequeId, template) =>
      erpHttp.get(`${CHEQUE_BASE_PATH}/${chequeId}/print-preview/`, {
        params: normalizeParams({ template }),
      }),

    print: (chequeId, template) =>
      erpHttp.blob(`${CHEQUE_BASE_PATH}/${chequeId}/print/`, {
        params: normalizeParams({ template }),
      }),

    reprint: (chequeId, { reason, template } = {}) =>
      erpHttp.blob(`${CHEQUE_BASE_PATH}/${chequeId}/reprint/`, {
        method: 'POST',
        body: { reason, template },
      }),

    printLog: (chequeId) =>
      erpHttp.get(`${CHEQUE_BASE_PATH}/${chequeId}/print-log/`),
  },
};

/** Field keys + labels mirrored from backend DEFAULT_CHEQUE_FIELDS. */
export const PRINT_FIELD_LABELS = {
  date: 'Date',
  payee_name: 'Payee / Drawer name',
  amount_words_line1: 'Amount in words (line 1)',
  amount_words_line2: 'Amount in words (line 2)',
  amount_figures: 'Amount in figures',
  ac_payee_crossing: 'A/C payee crossing',
  signatory: 'Signatory',
  memo: 'Memo',
};

export default chequePrintApi;
