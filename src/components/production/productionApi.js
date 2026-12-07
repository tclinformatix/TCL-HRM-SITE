import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const ERP_PRODUCTION_UTILS_URL =
  '/api/accounting/accounting-utils/journal-entries/utils/';

export const PRODUCTION_CONFIG_BASE_PATH = '/api/production/production-config';
export const WORK_CENTERS_BASE_PATH = '/api/production/work-centers';
export const ROUTINGS_BASE_PATH = '/api/production/routings';
export const BOM_BASE_PATH = '/api/production/bom';
export const PRODUCTION_ORDERS_BASE_PATH = '/api/production/production-orders';
export const PRODUCTION_ISSUES_BASE_PATH = '/api/production/production-issues';
export const OPERATION_LOGS_BASE_PATH = '/api/production/operation-logs';
export const PRODUCTION_RECEIPTS_BASE_PATH = '/api/production/production-receipts';
export const PRODUCTION_COSTING_BASE_PATH = '/api/production/production-costing';
export const PRODUCTION_OVERHEAD_BASE_PATH = '/api/production/production-overhead';
export const PRODUCTION_MRP_BASE_PATH = '/api/production/production-mrp';

const unwrap = (res) => res?.data ?? res;

function buildProductionCrudApi(basePath, options = {}, extraCustom) {
  const {
    createPath = '/create/',
    detailPath = '/detail/',
    updatePath = '/update/',
    deletePath = '/delete/',
    updateMethod = 'put',
  } = options;

  return createCrudApi(basePath, {
    client: erpHttp,
    companyParamKey: 'company',
    utilsUrl: ERP_PRODUCTION_UTILS_URL,
    listPath: '/fetch/',
    detailPath,
    createPath,
    updatePath,
    deletePath,
    historyPath: '/get-history/',
    modelHistoryPath: '/get-model-history/',
    updateMethod,
    custom: ({ base, http }) => ({
      fetch: (query = {}) =>
        http.get(`${base}/fetch/`, { params: normalizeParams(query) }),
      detail: (id, params = {}) =>
        http.get(`${base}/${id}${detailPath}`, {
          params: normalizeParams(params),
        }),
      getById: async (id, params = {}) =>
        unwrap(
          await http.get(`${base}/${id}${detailPath}`, {
            params: normalizeParams(params),
          })
        ),
      lookups: (company) =>
        http.get(`${base}/lookups/`, { params: normalizeParams({ company }) }),
      getLookups: (company) =>
        http.get(`${base}/lookups/`, { params: normalizeParams({ company }) }),
      remove: (id) => http.delete(`${base}/${id}${deletePath}`),
      submit: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
      submitApproval: (id) => http.post(`${base}/${id}/submit-approval/`, {}),
      action: (id, name, data = {}) => http.post(`${base}/${id}/${name}/`, data),
      postAction: (id, name, data = {}) =>
        http.post(`${base}/${id}/${name}/`, data),
      history: (id) => http.get(`${base}/${id}/get-history/`),
      modelHistory: () => http.get(`${base}/get-model-history/`),
      ...(typeof extraCustom === 'function' ? extraCustom({ base, http }) : {}),
    }),
  });
}

export const productionConfigApi = {
  basePath: PRODUCTION_CONFIG_BASE_PATH,
  fetch: (company) =>
    erpHttp.get(`${PRODUCTION_CONFIG_BASE_PATH}/fetch/`, {
      params: normalizeParams({ company }),
    }),
  lookups: (company) =>
    erpHttp.get(`${PRODUCTION_CONFIG_BASE_PATH}/lookups/`, {
      params: normalizeParams({ company }),
    }),
  save: (payload) =>
    erpHttp.post(`${PRODUCTION_CONFIG_BASE_PATH}/save/`, payload),
  modelHistory: () =>
    erpHttp.get(`${PRODUCTION_CONFIG_BASE_PATH}/get-model-history/`),
};

export const workCenterApi = buildProductionCrudApi(
  WORK_CENTERS_BASE_PATH,
  {},
  ({ base, http }) => ({
    addRate: (id, data) => http.post(`${base}/${id}/rates/`, data),
    updateRate: (id, rateId, data) =>
      http.put(`${base}/${id}/rates/${rateId}/`, data),
    removeRate: (id, rateId) =>
      http.delete(`${base}/${id}/rates/${rateId}/delete/`),
  })
);

export const routingApi = buildProductionCrudApi(ROUTINGS_BASE_PATH);

export const bomApi = buildProductionCrudApi(
  BOM_BASE_PATH,
  {},
  ({ base, http }) => ({
    items: (company, search) =>
      http.get(`${base}/items/`, {
        params: normalizeParams({ company, search }),
      }),
    explode: (id, params = {}) =>
      http.get(`${base}/${id}/explode/`, { params: normalizeParams(params) }),
    costRollup: (id, params = {}) =>
      http.get(`${base}/${id}/cost-rollup/`, {
        params: normalizeParams(params),
      }),
  })
);

export const productionOrderApi = buildProductionCrudApi(
  PRODUCTION_ORDERS_BASE_PATH,
  {},
  ({ base, http }) => ({
    fromSalesLine: (data) => http.post(`${base}/from-sales-line/`, data),
    availability: (id) => http.get(`${base}/${id}/availability/`),
  })
);

export const productionIssueApi = buildProductionCrudApi(
  PRODUCTION_ISSUES_BASE_PATH
);

export const operationLogApi = buildProductionCrudApi(OPERATION_LOGS_BASE_PATH);

export const productionReceiptApi = buildProductionCrudApi(
  PRODUCTION_RECEIPTS_BASE_PATH
);

export const productionCostingApi = buildProductionCrudApi(
  PRODUCTION_COSTING_BASE_PATH,
  { detailPath: '/cost/' },
  ({ base, http }) => ({
    cost: (id) => http.get(`${base}/${id}/cost/`),
    close: (id) => http.post(`${base}/${id}/close/`, {}),
    reopen: (id, reason) => http.post(`${base}/${id}/reopen/`, { reason }),
  })
);

export const overheadTrueUpApi = buildProductionCrudApi(
  PRODUCTION_OVERHEAD_BASE_PATH,
  {},
  ({ base, http }) => ({
    periods: (company) =>
      http.get(`${base}/lookups/`, { params: normalizeParams({ company }) }),
    preview: (company, period) =>
      http.get(`${base}/preview/`, {
        params: normalizeParams({ company, period }),
      }),
  })
);

export const mrpApi = buildProductionCrudApi(
  PRODUCTION_MRP_BASE_PATH,
  { createPath: '/run/' },
  ({ base, http }) => ({
    lookups: (company, project) =>
      http.get(`${base}/lookups/`, {
        params: normalizeParams({ company, project }),
      }),
    getLookups: (company, project) =>
      http.get(`${base}/lookups/`, {
        params: normalizeParams({ company, project }),
      }),
    run: (data) => http.post(`${base}/run/`, data),
    archive: (id) => http.post(`${base}/${id}/archive/`, {}),
    createOrder: (id, line) =>
      http.post(`${base}/${id}/create-production-order/`, { line }),
    createRequisition: (id, data) =>
      http.post(`${base}/${id}/create-requisition/`, data),
  })
);
