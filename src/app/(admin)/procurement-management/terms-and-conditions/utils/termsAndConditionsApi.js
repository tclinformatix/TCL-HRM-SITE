import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const TERMS_AND_CONDITIONS_BASE_PATH = '/api/procurement/terms-and-conditions';

/**
 * Fetches all paginated suppliers from the MetadataBuilder utils endpoint.
 * Note: `terms-and-conditions/utility-informations/?suppliers=true&company_id=X`
 * pages 20 items per page via `suppliers_page`.
 */
export async function fetchAllTermsSuppliers(companyId) {
  if (!companyId) return [];
  const all = [];
  let page = 1;
  while (page <= 50) {
    const res = await termsAndConditionsApi.getUtils({
      suppliers: 'true',
      company_id: companyId,
      suppliers_page: page,
    });
    const block = res?.suppliers;
    if (Array.isArray(block)) {
      all.push(...block);
      break;
    }
    const results = Array.isArray(block?.results) ? block.results : [];
    all.push(...results);
    if (!block?.next || results.length === 0) break;
    page += 1;
  }
  return all;
}

export const termsAndConditionsApi = createCrudApi(TERMS_AND_CONDITIONS_BASE_PATH, {
  client: erpHttp,
  listPath: '/list/',
  detailPath: '/details/',
  utilsPath: '/utility-informations/',
  createPath: '/create/',
  updatePath: '/update/',
  deletePath: '/delete/',
  historyPath: '/history/',
  modelHistoryPath: '/model-history/',
  updateMethod: 'patch',
  custom: ({ base, http }) => ({
    /**
     * MetadataBuilder utils endpoint supporting both `@/core` object params
     * (`{ static: 'true' }`, `{ suppliers: 'true', company_id, suppliers_page, suppliers_search }`)
     * and legacy positional string `getUtils(companyId)` returning `{ suppliers: [...] }`.
     */
    getUtils: async (params = {}) => {
      if (typeof params === 'string') {
        const companyId = params;
        if (!companyId) {
          return http.get(`${base}/utility-informations/`, {
            params: { static: 'true' },
          });
        }
        const suppliers = await fetchAllTermsSuppliers(companyId);
        return { suppliers };
      }
      const query = { ...(params || {}) };
      if (query.companyId && !query.company_id) {
        query.company_id = query.companyId;
        delete query.companyId;
      }
      if (!Object.keys(query).length) {
        query.static = 'true';
      }
      return http.get(`${base}/utility-informations/`, {
        params: normalizeParams(query),
      });
    },
    getDetails: (pk) => http.get(`${base}/${pk}/details/`),
    list: (companyId, pageSize = 20, page = 1, filters = {}) =>
      http.get(`${base}/list/`, {
        params: normalizeParams({
          company_id: companyId,
          page_size: pageSize,
          page,
          ...(filters || {}),
        }),
      }),
  }),
});

export default termsAndConditionsApi;
