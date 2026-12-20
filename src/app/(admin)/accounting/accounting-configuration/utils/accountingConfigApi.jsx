import { erpHttp, normalizeParams } from '@/core';

// ==================== UTILITY ====================

export const accountingUtilityApi = {
  /**
   * Get utility information (companies, statistics, fiscal years, etc.)
   */
  getUtils: (companyIdOrParams = null) => {
    const rawParams =
      companyIdOrParams && typeof companyIdOrParams === 'object'
        ? companyIdOrParams
        : { company_id: companyIdOrParams };
    return erpHttp.get('/api/accounting/accounting-utils/accounting-configuration/utils/', {
      params: normalizeParams(rawParams),
    });
  },
};

// ==================== ACCOUNTING CONFIGURATION ====================

export const accountingConfigApi = {
  getConfigs: (companyId) =>
    erpHttp.get('/api/accounting/configuration/get-configs/', {
      params: normalizeParams({ company_id: companyId }),
    }),

  getHistory: (id = null) =>
    erpHttp.get(
      id
        ? `/api/accounting/configuration/${id}/get-company-accounting-configuration-history/`
        : '/api/accounting/configuration/get-company-accounting-configuration-model-history/'
    ),

  getConfig: (id) => erpHttp.get(`/api/accounting/configuration/${id}/get-config/`),

  createConfig: (data) => erpHttp.post('/api/accounting/configuration/create-config/', data),

  updateConfig: (id, data) =>
    erpHttp.put(`/api/accounting/configuration/update-config/${id}/`, data),

  deleteConfig: (id) => erpHttp.delete(`/api/accounting/configuration/${id}/delete-config/`),
};

// ==================== CURRENCY ====================

export const currencyApi = {
  getAll: (companyId = null, pageSize = 20, page = 1) =>
    erpHttp.get('/api/accounting/currencies/', {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
      }),
    }),

  getHistory: (id = null) =>
    erpHttp.get(
      id
        ? `/api/accounting/currencies/get-currency-history/${id}/`
        : '/api/accounting/currencies/get-currency-model-history/'
    ),

  create: (data) => erpHttp.post('/api/accounting/currencies/create-currency/', data),

  update: (id, data) => erpHttp.put(`/api/accounting/currencies/update-currency/${id}/`, data),

  delete: (id) => erpHttp.delete(`/api/accounting/currencies/delete-currency/${id}/`),
};

// ==================== FX RATE ====================

export const fxRateApi = {
  getAll: (companyId = null, pageSize = 20, page = 1) =>
    erpHttp.get('/api/accounting/fx-rate/get-fxrates/', {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
      }),
    }),

  get: (id) => erpHttp.get(`/api/accounting/fx-rate/${id}/get-fxrate/`),

  create: (data) => erpHttp.post('/api/accounting/fx-rate/create-fxrate/', data),

  update: (id, data) => erpHttp.put(`/api/accounting/fx-rate/update-fxrate/${id}/`, data),

  delete: (id) => erpHttp.delete(`/api/accounting/fx-rate/${id}/delete-fxrate/`),

  getHistory: (id = null) =>
    erpHttp.get(
      id
        ? `/api/accounting/fx-rate/${id}/get-fxrate-history/`
        : '/api/accounting/fx-rate/get-fxrate-model-history/'
    ),
};

// ==================== FISCAL YEAR ====================

export const fiscalYearApi = {
  getAll: (companyId = null, pageSize = 20, page = 1) =>
    erpHttp.get('/api/accounting/fiscal-year/', {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
      }),
    }),

  getUtils: (params = {}) =>
    erpHttp.get('/api/accounting/fiscal-year/utils/', {
      params: normalizeParams(params),
    }),

  create: (data) => erpHttp.post('/api/accounting/fiscal-year/create-fiscal-year/', data),

  update: (id, data) =>
    erpHttp.put(`/api/accounting/fiscal-year/update-fiscal-year/${id}/`, data),

  delete: (id) => erpHttp.delete(`/api/accounting/fiscal-year/delete-fiscal-year/${id}/`),

  getHistory: (id = null) =>
    erpHttp.get(
      id
        ? `/api/accounting/fiscal-year/get-fiscal-year-history/${id}/`
        : '/api/accounting/fiscal-year/get-fiscal-year-model-history/'
    ),
};

// ==================== FISCAL PERIOD ====================

export const fiscalPeriodApi = {
  getAll: (companyId = null, pageSize = 20, page = 1) =>
    erpHttp.get('/api/accounting/fiscal-period/', {
      params: normalizeParams({
        company_id: companyId,
        page_size: pageSize,
        page,
      }),
    }),

  getUtils: (companyIdOrParams = null) => {
    const rawParams =
      companyIdOrParams && typeof companyIdOrParams === 'object'
        ? companyIdOrParams
        : { company_id: companyIdOrParams, fiscal_years: 'true' };
    return erpHttp.get('/api/accounting/fiscal-period/utils/', {
      params: normalizeParams(rawParams),
    });
  },

  create: (data) => erpHttp.post('/api/accounting/fiscal-period/create-fiscal-period/', data),

  update: (id, data) =>
    erpHttp.put(`/api/accounting/fiscal-period/update-fiscal-period/${id}/`, data),

  delete: (id) => erpHttp.delete(`/api/accounting/fiscal-period/delete-fiscal-period/${id}/`),

  getModelHistory: () =>
    erpHttp.get('/api/accounting/fiscal-period/get-fiscal-period-model-history/'),

  getHistory: (id = null) =>
    erpHttp.get(
      id
        ? `/api/accounting/fiscal-period/get-fiscal-period-history/${id}/`
        : '/api/accounting/fiscal-period/get-fiscal-period-model-history/'
    ),
};
