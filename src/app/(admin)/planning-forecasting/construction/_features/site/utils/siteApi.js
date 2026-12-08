import { erpHttp, normalizeParams } from '@/core';
import { PM_PATH, unwrapPlanningRecord } from '../../../../_shared/planningApi';

const C = `${PM_PATH}/construction`;

const cleanParams = (params = {}) => {
  if (!params || typeof params !== 'object') return undefined;
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') out[k] = v;
  });
  return Object.keys(out).length ? out : undefined;
};

const GET = (url, params) => erpHttp.get(url, { params: cleanParams(params) });
const POST = (url, body) => erpHttp.post(url, body ?? {});
const PATCH = (url, body) => erpHttp.patch(url, body ?? {});
const DELETE = (url) => erpHttp.delete(url);

export const materialReconciliationApi = {
  list: (filters = {}) => GET(`${C}/material-reconciliation/fetch/`, filters),
  getUtils: (filters = {}) => GET(`${C}/material-reconciliation/utils/`, filters),
  get: (id) => GET(`${C}/material-reconciliation/${id}/get/`),
  getById: (id) =>
    GET(`${C}/material-reconciliation/${id}/get/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${C}/material-reconciliation/create/`, data),
  update: (id, data) => PATCH(`${C}/material-reconciliation/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/material-reconciliation/${id}/delete/`),
  delete: (id) => DELETE(`${C}/material-reconciliation/${id}/delete/`),
  getHistory: (id) => GET(`${C}/material-reconciliation/${id}/get-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${C}/material-reconciliation/get-model-history/`, filters),
};

export const equipmentLogApi = {
  list: (filters = {}) => GET(`${C}/equipment-logs/fetch/`, filters),
  getUtils: (filters = {}) => GET(`${C}/equipment-logs/utils/`, filters),
  get: (id) => GET(`${C}/equipment-logs/${id}/get/`),
  getById: (id) => GET(`${C}/equipment-logs/${id}/get/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${C}/equipment-logs/create/`, data),
  update: (id, data) => PATCH(`${C}/equipment-logs/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/equipment-logs/${id}/delete/`),
  delete: (id) => DELETE(`${C}/equipment-logs/${id}/delete/`),
  getHistory: (id) => GET(`${C}/equipment-logs/${id}/get-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${C}/equipment-logs/get-model-history/`, filters),
};

export const dprApi = {
  basePath: `${C}/daily-progress-reports`,
  list: (filters = {}) => GET(`${C}/daily-progress-reports/fetch/`, filters),
  getUtils: (filters = {}) => GET(`${C}/daily-progress-reports/utils/`, filters),
  get: (id) => GET(`${C}/daily-progress-reports/${id}/get/`),
  getById: (id) =>
    GET(`${C}/daily-progress-reports/${id}/get/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${C}/daily-progress-reports/create/`, data),
  update: (id, data) => PATCH(`${C}/daily-progress-reports/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/daily-progress-reports/${id}/delete/`),
  delete: (id) => DELETE(`${C}/daily-progress-reports/${id}/delete/`),
  submit: (id) => POST(`${C}/daily-progress-reports/${id}/submit/`, {}),
  approve: (id) => POST(`${C}/daily-progress-reports/${id}/approve/`, {}),
  getHistory: (id) => GET(`${C}/daily-progress-reports/${id}/get-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${C}/daily-progress-reports/get-model-history/`, filters),

  // Lines endpoints
  getLines: (id, filters = {}) =>
    GET(`${C}/daily-progress-reports/${id}/get-lines/`, filters),
  addLine: (id, data) => POST(`${C}/daily-progress-reports/${id}/add-line/`, data),
  updateLine: (lineId, data) =>
    PATCH(`${C}/daily-progress-reports/${lineId}/update-line/`, data),
  deleteLine: (lineId) =>
    DELETE(`${C}/daily-progress-reports/${lineId}/delete-line/`),
  getLineHistory: (lineId) =>
    GET(`${C}/daily-progress-reports/${lineId}/get-line-history/`),
  getLineModelHistory: (filters = {}) =>
    GET(`${C}/daily-progress-reports/get-line-model-history/`, filters),
};

export const productivityNormApi = {
  list: (filters = {}) => GET(`${C}/productivity-norms/fetch/`, filters),
  getUtils: (filters = {}) => GET(`${C}/productivity-norms/utils/`, filters),
  get: (id) => GET(`${C}/productivity-norms/${id}/details/`),
  getById: (id) =>
    GET(`${C}/productivity-norms/${id}/details/`).then(unwrapPlanningRecord),
  create: (data) => POST(`${C}/productivity-norms/create/`, data),
  update: (id, data) => PATCH(`${C}/productivity-norms/${id}/update/`, data),
  remove: (id) => DELETE(`${C}/productivity-norms/${id}/delete/`),
  delete: (id) => DELETE(`${C}/productivity-norms/${id}/delete/`),
  getHistory: (id) => GET(`${C}/productivity-norms/${id}/get-history/`),
  getModelHistory: (filters = {}) =>
    GET(`${C}/productivity-norms/get-model-history/`, filters),
};

const LOOKUPS = `${C}/lookups`;
export const lookupApi = {
  boqLines: (projectCodeOrId, search) =>
    GET(
      `${LOOKUPS}/boq-lines/`,
      normalizeParams({ project: projectCodeOrId, search })
    ),
};
