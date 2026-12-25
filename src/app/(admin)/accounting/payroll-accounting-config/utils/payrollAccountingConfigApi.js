import { erpHttp, normalizeParams } from '@/core';
import { PAYROLL_ACCOUNTING_BASE_PATH } from '../config/module.config';
import {
  filterRealRecords,
  hasUnconfiguredPlaceholder,
  unwrapUtilsList,
} from '../../_shared/accountingApiUtils';

const BASE = PAYROLL_ACCOUNTING_BASE_PATH;

const notFoundToNull = (err) => {
  if (err?.status === 404) return null;
  return Promise.reject(err);
};

export const payrollAccountingConfigApi = {
  basePath: BASE,

  getCompanies: () => erpHttp.get(`${BASE}/utils/`, { params: { static: 'true' } }),

  getUtils: async (companyIdOrParams = {}, options = {}) => {
    const isParamsObj =
      companyIdOrParams &&
      typeof companyIdOrParams === 'object' &&
      !Array.isArray(companyIdOrParams);

    if (isParamsObj) {
      const normalized = normalizeParams(companyIdOrParams);
      if (normalized.static && !normalized.company_id) {
        return erpHttp.get(`${BASE}/utils/`, { params: normalized });
      }
      const res = await erpHttp.get(`${BASE}/utils/`, { params: normalized });
      return {
        ...res,
        accountsPlaceholder: hasUnconfiguredPlaceholder(res?.accounts),
        accounts: filterRealRecords(res?.accounts),
        journal: unwrapUtilsList(res?.journal),
        bank_accounts: unwrapUtilsList(res?.bank_accounts),
        cost_centers: unwrapUtilsList(res?.cost_centers),
        locations: unwrapUtilsList(res?.locations),
      };
    }

    const companyId = companyIdOrParams;
    if (!companyId) {
      return payrollAccountingConfigApi.getCompanies();
    }

    const params = {
      accounts: 'true',
      journal: 'true',
      bank_accounts: 'true',
      company_id: companyId,
      ...(options.costCenters ? { cost_centers: 'true' } : {}),
      ...(options.locations ? { locations: 'true' } : {}),
    };

    const res = await erpHttp.get(`${BASE}/utils/`, { params });
    return {
      ...res,
      accountsPlaceholder: hasUnconfiguredPlaceholder(res?.accounts),
      accounts: filterRealRecords(res?.accounts),
      journal: unwrapUtilsList(res?.journal),
      bank_accounts: unwrapUtilsList(res?.bank_accounts),
      cost_centers: unwrapUtilsList(res?.cost_centers),
      locations: unwrapUtilsList(res?.locations),
    };
  },

  getConfig: (companyId) =>
    erpHttp
      .get(`${BASE}/get-config/`, { params: { company_id: companyId } })
      .catch(notFoundToNull),

  getConfigStatus: (companyId) =>
    erpHttp
      .get(`${BASE}/config-status/`, { params: { company_id: companyId } })
      .catch(notFoundToNull),

  setConfig: (payload) => erpHttp.post(`${BASE}/set-config/`, payload),

  getModelHistory: () =>
    erpHttp.get(`${BASE}/get-payroll-accounting-config-model-history/`),

  getHistory: (id = null) =>
    id
      ? erpHttp.get(`${BASE}/${id}/get-payroll-accounting-config-history/`)
      : payrollAccountingConfigApi.getModelHistory(),
};

if (payrollAccountingConfigApi.getUtils) {
  payrollAccountingConfigApi.getUtils._scopeKey = BASE;
}

export default payrollAccountingConfigApi;
