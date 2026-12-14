import { erpHttp } from '@/core';
import {
  PM_PATH,
  toPagination,
  unwrapPlanningRecord,
} from '../../_shared/planningApi';

/**
 * WIP API (balances + ledger + analytics + report + relief documents).
 * Backed by `erpHttp`. Base path: `/api/project-management/wip/...`
 */

const W = `${PM_PATH}/wip`;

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

export { toPagination };

export const wipApi = {
  basePath: W,
  balances: (params = {}) => {
    const p = typeof params === 'string' ? { project_code: params } : params;
    return GET(`${W}/fetch-balances/`, p);
  },
  ledger: (filters = {}) => GET(`${W}/fetch-ledger/`, filters),
  analytics: (params = {}) => {
    const p = typeof params === 'string' ? { project_code: params } : params;
    return GET(`${W}/analytics/`, p);
  },
  report: (filters = {}) => GET(`${W}/wip-report/`, filters),

  // Relief documents (Dr COGS / Cr WIP)
  wipReliefUtils: (params = {}) => GET(`${W}/wip-relief-utils/`, params),
  wipReportUtils: (params = {}) => GET(`${W}/wip-report-utils/`, params),
  reliefs: (filters = {}) => GET(`${W}/fetch-reliefs/`, filters),
  getRelief: (id) => GET(`${W}/${id}/get-relief/`),
  createRelief: (data) => POST(`${W}/create-relief/`, data),
  updateRelief: (id, data) => PATCH(`${W}/${id}/update-relief/`, data),
  removeRelief: (id) => DELETE(`${W}/${id}/delete-relief/`),
  submitRelief: (id) => POST(`${W}/${id}/submit-relief/`, {}),
  reverseRelief: (id) => POST(`${W}/${id}/reverse-relief/`, {}),
  getReliefHistory: (id) => GET(`${W}/${id}/get-relief-history/`),
  getReliefModelHistory: (filters = {}) =>
    GET(`${W}/get-relief-model-history/`, filters),
  getReliefLines: (id, params = {}) => GET(`${W}/${id}/get-relief-lines/`, params),
  addReliefLine: (id, data) => POST(`${W}/${id}/add-relief-line/`, data),
  updateReliefLine: (lineId, data) =>
    PATCH(`${W}/${lineId}/update-relief-line/`, data),
  deleteReliefLine: (lineId) => DELETE(`${W}/${lineId}/delete-relief-line/`),
  getReliefLineHistory: (lineId) => GET(`${W}/${lineId}/get-relief-line-history/`),
  getReliefLineModelHistory: (filters = {}) =>
    GET(`${W}/get-relief-line-model-history/`, filters),
};

/**
 * Standard `CrudDetailsPage` / `useCrudDetails`-compatible adapter for WIP Relief documents.
 */
export const wipReliefApi = {
  basePath: W,
  list: (filters = {}) => wipApi.reliefs(filters),
  getUtils: (params = {}) => wipApi.wipReliefUtils(params),
  get: (id) => wipApi.getRelief(id),
  getById: (id) => wipApi.getRelief(id).then(unwrapPlanningRecord),
  create: (data) => wipApi.createRelief(data),
  update: (id, data) => wipApi.updateRelief(id, data),
  remove: (id) => wipApi.removeRelief(id),
  delete: (id) => wipApi.removeRelief(id),
  submit: (id) => wipApi.submitRelief(id),
  reverse: (id) => wipApi.reverseRelief(id),
  getHistory: (id) => wipApi.getReliefHistory(id),
  getModelHistory: (filters = {}) => wipApi.getReliefModelHistory(filters),
  getLines: (id, params = {}) => wipApi.getReliefLines(id, params),
  addLine: (id, data) => wipApi.addReliefLine(id, data),
  updateLine: (lineId, data) => wipApi.updateReliefLine(lineId, data),
  deleteLine: (lineId) => wipApi.deleteReliefLine(lineId),
  getLineHistory: (lineId) => wipApi.getReliefLineHistory(lineId),
  getLineModelHistory: (filters = {}) => wipApi.getReliefLineModelHistory(filters),
};
