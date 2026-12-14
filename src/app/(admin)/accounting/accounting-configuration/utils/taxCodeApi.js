import { erpHttp, normalizeParams } from '@/core';

const BASE = '/api/accounting/tax-codes';

// Tax type enum (mirrors backend TaxType choices)
export const TAX_TYPES = [
  { value: 'VAT_INPUT', label: 'Input VAT (recoverable)' },
  { value: 'WITHHOLDING_AIT', label: 'Withholding AIT (deducted)' },
  { value: 'OTHER', label: 'Other' },
];

export const taxCodeApi = {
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
