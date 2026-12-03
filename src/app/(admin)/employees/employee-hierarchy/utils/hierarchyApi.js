import { createCrudApi } from '@/core';
import { http, normalizeParams } from '@/utils/httpClient';
import { EMPLOYEE_HIERARCHY_CONFIG } from '../config/module.config';

const ROOT = EMPLOYEE_HIERARCHY_CONFIG.apiBasePath;

/**
 * Unwraps Django REST stringified `non_field_errors` messages into clean UI copy
 * while keeping structured JSON validation errors intact for `applyServerErrors`.
 */
const withCleanError = async (requestFn) => {
  try {
    return await requestFn();
  } catch (err) {
    const raw = err?.message || '';
    const match = String(raw).match(/non_field_errors.*?string='([^']+)'/);
    if (match) {
      throw new Error(match[1]);
    }
    if (/^non_field_errors:\s*/.test(raw)) {
      throw new Error(raw.replace(/^non_field_errors:\s*/, ''));
    }
    throw err;
  }
};

const baseApi = createCrudApi(ROOT, {
  listPath: '/fetch-all/',
  detailPath: '/fetch/',
  defaultPageSize: 20,
  custom: ({ base }) => ({
    update: (id, data) =>
      withCleanError(() => http.patch(`${base}/${id}/update/`, data)),

    getByEmployee: (params = {}) =>
      http.get(`${base}/fetch-by-employee/`, { params: normalizeParams(params) }),

    getGraph: (params = {}) =>
      http.get(`${base}/graph/`, { params: normalizeParams(params) }),

    getAnalytics: (params = {}) =>
      http.get(`${base}/analytics/`, { params: normalizeParams(params) }),

    getIntegrity: (params = {}) =>
      http.get(`${base}/integrity/`, { params: normalizeParams(params) }),

    deactivate: (id) =>
      withCleanError(() => http.post(`${base}/${id}/deactivate/`, {})),

    bulkAssign: (assignments) =>
      withCleanError(() => http.post(`${base}/bulk-assign/`, { assignments })),

    reassignManager: (payload) =>
      withCleanError(() => http.post(`${base}/reassign-manager/`, payload)),
  }),
});

export const hierarchyApi = {
  ...baseApi,
  create: (data) => withCleanError(() => baseApi.create(data)),
  delete: (id) => withCleanError(() => baseApi.delete(id)),
};

export default hierarchyApi;
