import { erpHttp, normalizeParams } from '@/core';

const BASE = '/api/accounting/tax-codes';
const UTILS_URL = '/api/accounting/accounting-utils/accounting-configuration/tax-code/utils/';

// Tax type fallback choices (mirrors backend TaxType choices; live list comes from getUtils({ static: 'true' }))
export const TAX_TYPES = [
  { value: 'VAT_INPUT', label: 'Input VAT (recoverable)' },
  { value: 'WITHHOLDING_AIT', label: 'Withholding AIT (deducted)' },
  { value: 'OTHER', label: 'Other' },
];

export const taxCodeApi = {
  getUtils: (params = {}) =>
    erpHttp.get(UTILS_URL, {
      params: normalizeParams(params),
    }),

  getGlAccounts: (companyId, search = '', page = 1) =>
    erpHttp.get(UTILS_URL, {
      params: normalizeParams({
        gl_accounts: 'true',
        company_id: companyId,
        ...(search ? { gl_accounts_search: search } : {}),
        ...(page && page > 1 ? { gl_accounts_page: page } : {}),
      }),
    }),

  getAll: (companyId = null, pageSize = 20, page = 1) =>
    erpHttp.get(`${BASE}/fetch/`, {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
      }),
    }),

  create: (data, companyId = null) =>
    erpHttp.post(`${BASE}/create/`, data, {
      params: normalizeParams({ company_id: companyId }),
    }),

  update: (id, data, companyId = null) =>
    erpHttp.put(`${BASE}/${id}/update/`, data, {
      params: normalizeParams({ company_id: companyId }),
    }),

  delete: (id, companyId = null) =>
    erpHttp.delete(`${BASE}/${id}/delete/`, {
      params: normalizeParams({ company_id: companyId }),
    }),

  getModelHistory: () => erpHttp.get(`${BASE}/model-history/`),
};

export default taxCodeApi;
