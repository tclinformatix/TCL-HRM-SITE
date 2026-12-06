import { createCrudApi, erpHttp, normalizeParams } from '@/core';

export const VENDOR_TYPES_BASE_PATH = '/api/vendor-management/vendor-types';
export const VENDORS_BASE_PATH = '/api/vendor-management/vendors';

/**
 * Authenticated MetadataBuilder endpoint returning the user's ERP companies via
 * `?static=true` (requires only `IsAuthenticated`, avoiding cross-module RBAC 403s
 * and fixing the legacy unflagged call to `/accounting-utils/journal-entries/utils/`).
 */
export const VENDOR_COMPANIES_UTILS_URL = '/api/system-manager/signatory-utils/engine/';

const companyParam = (companyId) => (companyId ? { company_id: companyId } : undefined);

/**
 * Returns a company-scoped facade over a CRUD API so writes, deletes, detail reads,
 * and audit history automatically forward `?company_id=` for multi-company superusers
 * (`UserAccessServiceUtils.get_scoped_company()` on the ERP backend).
 */
export const withCompanyScope = (api, companyId) => {
  if (!companyId) return api;
  const scopedParams = { company_id: companyId };

  return {
    ...api,
    getById: (id, extra = {}) =>
      api.getById(id, { ...extra, company_id: companyId }),
    create: (payload) =>
      typeof api.createForCompany === 'function'
        ? api.createForCompany(companyId, payload)
        : api.create(payload),
    update: (id, payload) =>
      typeof api.updateForCompany === 'function'
        ? api.updateForCompany(id, companyId, payload)
        : api.update(id, payload),
    delete: (id) =>
      typeof api.deleteForCompany === 'function'
        ? api.deleteForCompany(id, companyId)
        : api.delete(id),
    getHistory: (id, extra = {}) =>
      api.getHistory(id, { ...scopedParams, ...extra }),
    getModelHistory: (extra = {}) =>
      api.getModelHistory({ ...scopedParams, ...extra }),
  };
};

// ── Vendor Types API (System B `/dropdown/` + company-scoped CRUD) ────────────
const vendorTypeDropdownLookup = async (paramsOrCompanyId = {}) => {
  const rawParams =
    typeof paramsOrCompanyId === 'object' && paramsOrCompanyId !== null
      ? paramsOrCompanyId
      : { company_id: paramsOrCompanyId };

  const { search, ...rest } = rawParams;
  const normalized = normalizeParams(rest, {
    keyMap: { company: 'company_id', companyId: 'company_id', company_id: 'company_id' },
  });

  const rows = await erpHttp.get(`${VENDOR_TYPES_BASE_PATH}/dropdown/`, {
    params: normalized,
  });

  if (!search || !String(search).trim() || !Array.isArray(rows)) {
    return rows;
  }

  const q = String(search).trim().toLowerCase();
  return rows.filter(
    (t) =>
      String(t?.name || '').toLowerCase().includes(q) ||
      String(t?.code || '').toLowerCase().includes(q)
  );
};
vendorTypeDropdownLookup._scopeKey = 'erp-vendor-types-dropdown';

export const vendorTypeApi = createCrudApi(VENDOR_TYPES_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-types/',
  detailPath: '/get-type/',
  createPath: '/create-type/',
  updatePath: '/update-type/',
  deletePath: '/delete-type/',
  historyPath: '/get-vendor-type-history/',
  modelHistoryPath: '/get-vendor-type-model-history/',
  utilsUrl: VENDOR_COMPANIES_UTILS_URL,
  updateMethod: 'patch',
  paramKeyMap: {
    isActive: 'is_active',
  },
  custom: ({ base, http }) => ({
    dropdown: vendorTypeDropdownLookup,

    createForCompany: (companyId, payload) =>
      http.post(`${base}/create-type/`, payload, { params: companyParam(companyId) }),

    updateForCompany: (id, companyId, payload) =>
      http.patch(`${base}/${id}/update-type/`, payload, { params: companyParam(companyId) }),

    deleteForCompany: (id, companyId) =>
      http.delete(`${base}/${id}/delete-type/`, { params: companyParam(companyId) }),

    upsertAttribute: (id, companyId, payload) =>
      http.post(`${base}/${id}/upsert-attribute/`, payload, { params: companyParam(companyId) }),

    deleteAttribute: (id, companyId, attributeId) =>
      http.post(
        `${base}/${id}/delete-attribute/`,
        { attribute_id: attributeId },
        { params: companyParam(companyId) }
      ),
  }),
});

// ── Vendors API (System B `/dropdown/` + `/items-dropdown/` + `/categories-dropdown/`) ─
const vendorDropdownLookup = (paramsOrCompanyId = {}) => {
  const rawParams =
    typeof paramsOrCompanyId === 'object' && paramsOrCompanyId !== null
      ? paramsOrCompanyId
      : { company_id: paramsOrCompanyId };
  const normalized = normalizeParams(rawParams, {
    keyMap: { company: 'company_id', companyId: 'company_id', company_id: 'company_id' },
  });
  return erpHttp.get(`${VENDORS_BASE_PATH}/dropdown/`, { params: normalized });
};
vendorDropdownLookup._scopeKey = 'erp-vendors-dropdown';

export const vendorCrudApi = createCrudApi(VENDORS_BASE_PATH, {
  service: 'erp',
  listPath: '/fetch-vendors/',
  detailPath: '/get-vendor/',
  createPath: '/create-vendor/',
  updatePath: '/update-vendor/',
  deletePath: '/delete-vendor/',
  historyPath: '/get-vendor-history/',
  modelHistoryPath: '/get-vendor-model-history/',
  utilsUrl: VENDOR_COMPANIES_UTILS_URL,
  updateMethod: 'patch',
  defaultPageSize: 20,
  paramKeyMap: {
    typeCode: 'type_code',
    isForeign: 'is_foreign',
    isActive: 'is_active',
    isLocalShop: 'is_local_shop',
  },
  custom: ({ base, http }) => ({
    dropdown: vendorDropdownLookup,

    createForCompany: (companyId, payload) =>
      http.post(`${base}/create-vendor/`, payload, { params: companyParam(companyId) }),

    updateForCompany: (id, companyId, payload) =>
      http.patch(`${base}/${id}/update-vendor/`, payload, { params: companyParam(companyId) }),

    deleteForCompany: (id, companyId) =>
      http.delete(`${base}/${id}/delete-vendor/`, { params: companyParam(companyId) }),

    assignType: (id, companyId, payload) =>
      http.post(`${base}/${id}/assign-type/`, payload, { params: companyParam(companyId) }),

    removeType: (id, companyId, assignmentId) =>
      http.post(
        `${base}/${id}/remove-type/`,
        { assignment_id: assignmentId },
        { params: companyParam(companyId) }
      ),

    capabilities: (id, companyId) =>
      http.get(`${base}/${id}/capabilities/`, { params: companyParam(companyId) }),

    addCapability: (id, companyId, payload) =>
      http.post(`${base}/${id}/add-capability/`, payload, { params: companyParam(companyId) }),

    updateCapability: (id, companyId, payload) =>
      http.post(`${base}/${id}/update-capability/`, payload, { params: companyParam(companyId) }),

    removeCapability: (id, companyId, capabilityId) =>
      http.post(
        `${base}/${id}/remove-capability/`,
        { capability_id: capabilityId },
        { params: companyParam(companyId) }
      ),

    itemsDropdown: (companyId, { isService, search, includeIds } = {}) => {
      const params = {
        ...(companyId ? { company_id: companyId } : {}),
        ...(isService !== undefined && isService !== '' ? { is_service: String(isService) } : {}),
        ...(search && String(search).trim() ? { search: String(search).trim() } : {}),
        ...(Array.isArray(includeIds) && includeIds.length > 0
          ? { include_ids: includeIds.join(',') }
          : {}),
      };
      return http.get(`${base}/items-dropdown/`, { params });
    },

    categoriesDropdown: (companyId, { search } = {}) => {
      const params = {
        ...(companyId ? { company_id: companyId } : {}),
        ...(search && String(search).trim() ? { search: String(search).trim() } : {}),
      };
      return http.get(`${base}/categories-dropdown/`, { params });
    },

    capabilityMatch: (companyId, itemIds = []) =>
      http.get(`${base}/capability-match/`, {
        params: {
          ...(companyId ? { company_id: companyId } : {}),
          ...(Array.isArray(itemIds) && itemIds.length > 0 ? { item_ids: itemIds.join(',') } : {}),
        },
      }),
  }),
});

/**
 * Unified facade preserved for internal modals/tabs — 100% backed by `erpHttp`
 * and `createCrudApi` with explicit `?static=true` company loading.
 */
export const vendorApi = {
  lookups: {
    companies: () => vendorCrudApi.getUtils({ static: 'true' }),
    items: (companyId, options = {}) => vendorCrudApi.itemsDropdown(companyId, options),
    categories: (companyId, options = {}) => vendorCrudApi.categoriesDropdown(companyId, options),
  },

  types: {
    fetch: (companyId, filters = {}) =>
      vendorTypeApi.get({ company_id: companyId, ...filters }),
    dropdown: (companyId) => vendorTypeApi.dropdown(companyId),
    detail: (id, companyId) => vendorTypeApi.getById(id, { company_id: companyId }),
    create: (companyId, payload) => vendorTypeApi.createForCompany(companyId, payload),
    update: (id, companyId, payload) => vendorTypeApi.updateForCompany(id, companyId, payload),
    remove: (id, companyId) => vendorTypeApi.deleteForCompany(id, companyId),
    upsertAttribute: (id, companyId, payload) =>
      vendorTypeApi.upsertAttribute(id, companyId, payload),
    deleteAttribute: (id, companyId, attributeId) =>
      vendorTypeApi.deleteAttribute(id, companyId, attributeId),
    history: (id, companyId) => vendorTypeApi.getHistory(id, { company_id: companyId }),
    modelHistory: (companyId) => vendorTypeApi.getModelHistory({ company_id: companyId }),
  },

  vendors: {
    fetch: (params = {}) => vendorCrudApi.get(params),
    detail: (id, companyId) => vendorCrudApi.getById(id, { company_id: companyId }),
    create: (companyId, payload) => vendorCrudApi.createForCompany(companyId, payload),
    update: (id, companyId, payload) => vendorCrudApi.updateForCompany(id, companyId, payload),
    remove: (id, companyId) => vendorCrudApi.deleteForCompany(id, companyId),
    dropdown: (companyId) => vendorCrudApi.dropdown(companyId),
    assignType: (id, companyId, payload) => vendorCrudApi.assignType(id, companyId, payload),
    removeType: (id, companyId, assignmentId) =>
      vendorCrudApi.removeType(id, companyId, assignmentId),
    capabilities: (id, companyId) => vendorCrudApi.capabilities(id, companyId),
    addCapability: (id, companyId, payload) => vendorCrudApi.addCapability(id, companyId, payload),
    updateCapability: (id, companyId, payload) =>
      vendorCrudApi.updateCapability(id, companyId, payload),
    removeCapability: (id, companyId, capabilityId) =>
      vendorCrudApi.removeCapability(id, companyId, capabilityId),
    history: (id, companyId) => vendorCrudApi.getHistory(id, { company_id: companyId }),
    modelHistory: (companyId) => vendorCrudApi.getModelHistory({ company_id: companyId }),
  },
};

export default vendorApi;
