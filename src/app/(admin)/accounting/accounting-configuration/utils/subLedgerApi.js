import { erpHttp, normalizeParams } from '@/core';

const BASE = '/api/accounting/subledger-policy';
const UTILS_URL = '/api/accounting/accounting-utils/accounting-configuration/subledger-policy/utils/';

// Entity types that a control account may be tagged with (drives allow_* flags)
export const SUBLEDGER_ENTITY_FLAGS = [
  { key: 'allow_supplier', label: 'Supplier', icon: 'solar:box-broken' },
  { key: 'allow_customer', label: 'Customer', icon: 'solar:user-rounded-broken' },
  { key: 'allow_employee', label: 'Employee', icon: 'solar:user-id-broken' },
  { key: 'allow_project', label: 'Project', icon: 'solar:folder-broken' },
  { key: 'allow_equipment', label: 'Equipment', icon: 'solar:wrench-broken' },
  { key: 'allow_fixed_asset', label: 'Fixed Asset', icon: 'solar:buildings-3-broken' },
  { key: 'allow_warehouse', label: 'Warehouse', icon: 'solar:box-minimalistic-broken' },
];

export const STRICTNESS_OPTIONS = [
  { value: 'OPTIONAL', label: 'Optional — tag allowed, not required' },
  { value: 'REQUIRED', label: 'Required — tag mandatory for posting' },
];

export const subLedgerApi = {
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
    erpHttp.get(`${BASE}/fetch-policies/`, {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
      }),
    }),

  getForAccount: (accountId, companyId = null) =>
    erpHttp.get(`${BASE}/get-policy-for-account/${accountId}/`, {
      params: normalizeParams({ company_id: companyId }),
    }),

  create: (data, companyId = null) =>
    erpHttp.post(`${BASE}/create-policy/`, data, {
      params: normalizeParams({ company_id: companyId }),
    }),

  update: (id, data, companyId = null) =>
    erpHttp.put(`${BASE}/${id}/update-policy/`, data, {
      params: normalizeParams({ company_id: companyId }),
    }),

  deactivate: (id, companyId = null) =>
    erpHttp.post(
      `${BASE}/${id}/deactivate-policy/`,
      {},
      { params: normalizeParams({ company_id: companyId }) }
    ),

  getModelHistory: () => erpHttp.get(`${BASE}/model-history/`),
};

export default subLedgerApi;
