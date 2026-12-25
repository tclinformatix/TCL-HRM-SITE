import { createCrudApi, erpHttp } from '@/core';

export const SIGNATORY_LAYER_BASE_PATH = '/api/system-manager/signatory-layer';
export const SIGNATORY_LAYER_UTILS_URL = '/api/system-manager/signatory-utils/signatory-layer/';

export const signatoryLayerApi = createCrudApi(SIGNATORY_LAYER_BASE_PATH, {
  client: erpHttp,
  listPath: '/fetch-erp-signatory-layers/',
  detailPath: '/get-erp-signatory-layer/',
  createPath: '/create-erp-signatory-layer/',
  updatePath: '/update-erp-signatory-layer/',
  deletePath: '/delete-erp-signatory-layer/',
  historyPath: '/get-erp-signatory-layer-history/',
  modelHistoryPath: '/get-erp-signatory-layer-model-history/',
  utilsUrl: SIGNATORY_LAYER_UTILS_URL,
  updateMethod: 'patch',
  paramKeyMap: {
    engine: 'engine_pk',
    engineId: 'engine_pk',
    engine_id: 'engine_pk',
  },
  custom: ({ base, http, normalizeParams }) => ({
    getEffectiveLayers: (enginePk, projectPk = null) =>
      http.get(`${base}/get-effective-layers/`, {
        params: normalizeParams({
          engine_pk: enginePk,
          ...(projectPk ? { project_pk: projectPk } : {}),
        }),
      }),
    addSignatories: (id, signatories) =>
      http.post(`${base}/${id}/add-signatories/`, { signatories }),
    removeSignatories: (id, signatories) =>
      http.post(`${base}/${id}/remove-signatories/`, { signatories }),
  }),
});

export default signatoryLayerApi;
