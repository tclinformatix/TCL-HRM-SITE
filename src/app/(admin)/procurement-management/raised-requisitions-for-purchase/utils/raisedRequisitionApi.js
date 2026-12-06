import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const RAISED_REQUISITION_BASE_PATH =
  '/api/procurement/purchase-order/raised-for-po';
export const RAISED_REQUISITION_UTILS_PATH =
  '/api/procurement/utils/requisition-raised-for-po/utils/';

export const raisedRequisitionApi = createCrudApi(RAISED_REQUISITION_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch/',
  detailPath: '/detail/',
  utilsUrl: RAISED_REQUISITION_UTILS_PATH,
  createPath: '/raise-for-po/',
  updatePath: '/update/',
  deletePath: '/delete/',
  historyPath: '/status-history/',
  modelHistoryPath: '/get-requisition-raised-for-po-model-history/',
  updateMethod: 'put',
  custom: ({ http }) => ({
    getUtils: (params = {}) => {
      const query = { ...(params || {}) };
      if (query.companyId && !query.company_id) {
        query.company_id = query.companyId;
        delete query.companyId;
      }
      if (query.requisitionId && !query.requisition_id) {
        query.requisition_id = query.requisitionId;
        delete query.requisitionId;
      }
      if (query.requisition_id && query.requisition_lines === undefined) {
        query.requisition_lines = 'true';
      }
      if (!Object.keys(query).length) {
        query.static = 'true';
      }
      return http.get(RAISED_REQUISITION_UTILS_PATH, {
        params: normalizeParams(query),
      });
    },
    getDetails: (id) =>
      http.get(`${RAISED_REQUISITION_BASE_PATH}/${id}/detail/`),
    getStatusHistory: (id) =>
      http.get(`${RAISED_REQUISITION_BASE_PATH}/${id}/status-history/`),
    getHistory: (id = null) =>
      id
        ? http.get(`${RAISED_REQUISITION_BASE_PATH}/${id}/status-history/`)
        : http.get(
            `${RAISED_REQUISITION_BASE_PATH}/get-requisition-raised-for-po-model-history/`
          ),
    list: (companyId, pageSize = 10, page = 1, filters = {}) =>
      http.get(`${RAISED_REQUISITION_BASE_PATH}/fetch/`, {
        params: normalizeParams({
          company_id: companyId,
          page_size: pageSize,
          page,
          ...(filters || {}),
        }),
      }),
  }),
});

export default raisedRequisitionApi;
