import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

const API_BASE_URL = ERP_BASE_URL;
const VM = `${API_BASE_URL}/api/vendor-management`;
const ACC = `${API_BASE_URL}/api/accounting`;

const getHeaders = () => {
  const token = secureTokenManager.getToken('access_token');
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
};

const handleApiError = async (response) => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
    const err = new Error(error.error || error.detail || 'API request failed');
    err.status = response.status;
    throw err;
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null;
  return response.json();
};

const buildQuery = (params = {}) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.append(k, v);
  });
  return qs.toString();
};

const get = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError);
const post = (url, body) => fetch(url, { method: 'POST', headers: getHeaders(), body: JSON.stringify(body || {}) }).then(handleApiError);
const put = (url, body) => fetch(url, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(body || {}) }).then(handleApiError);
const del = (url) => fetch(url, { method: 'DELETE', headers: getHeaders() }).then(handleApiError);

// Every request carries ?company_id= so the backend scopes to the chosen company
// (required for superusers; HRM users fall back to their own company).
export const vendorApi = {
  vendors: {
    fetch: ({ company, search, country, isForeign, isActive, isLocalShop, typeCode, page, pageSize } = {}) =>
      get(`${VM}/vendors/fetch-vendors/?${buildQuery({
        company_id: company,
search,
country,
is_foreign: isForeign,
is_active: isActive,
is_local_shop: isLocalShop,
        type_code: typeCode,
page,
page_size: pageSize,
      })}`),
    detail: (id, company) => get(`${VM}/vendors/${id}/get-vendor/?${buildQuery({ company_id: company })}`),
    create: (company, data) => post(`${VM}/vendors/create-vendor/?${buildQuery({ company_id: company })}`, data),
    update: (id, company, data) => put(`${VM}/vendors/${id}/update-vendor/?${buildQuery({ company_id: company })}`, data),
    remove: (id, company) => del(`${VM}/vendors/${id}/delete-vendor/?${buildQuery({ company_id: company })}`),
    dropdown: (company) => get(`${VM}/vendors/dropdown/?${buildQuery({ company_id: company })}`),
    history: (id, company) => get(`${VM}/vendors/${id}/get-vendor-history/?${buildQuery({ company_id: company })}`),

    // type assignments
    assignType: (id, company, data) => post(`${VM}/vendors/${id}/assign-type/?${buildQuery({ company_id: company })}`, data),
    removeType: (id, company, assignmentId) => post(`${VM}/vendors/${id}/remove-type/?${buildQuery({ company_id: company })}`, { assignment_id: assignmentId }),

    // capabilities
    capabilities: (id, company) => get(`${VM}/vendors/${id}/capabilities/?${buildQuery({ company_id: company })}`),
    addCapability: (id, company, data) => post(`${VM}/vendors/${id}/add-capability/?${buildQuery({ company_id: company })}`, data),
    updateCapability: (id, company, data) => post(`${VM}/vendors/${id}/update-capability/?${buildQuery({ company_id: company })}`, data),
    removeCapability: (id, company, capabilityId) => post(`${VM}/vendors/${id}/remove-capability/?${buildQuery({ company_id: company })}`, { capability_id: capabilityId }),
  },

  types: {
    fetch: (company, params = {}) => get(`${VM}/vendor-types/fetch-types/?${buildQuery({ company_id: company, ...params })}`),
    dropdown: (company) => get(`${VM}/vendor-types/dropdown/?${buildQuery({ company_id: company })}`),
    detail: (id, company) => get(`${VM}/vendor-types/${id}/get-type/?${buildQuery({ company_id: company })}`),
    create: (company, data) => post(`${VM}/vendor-types/create-type/?${buildQuery({ company_id: company })}`, data),
    update: (id, company, data) => put(`${VM}/vendor-types/${id}/update-type/?${buildQuery({ company_id: company })}`, data),
    remove: (id, company) => del(`${VM}/vendor-types/${id}/delete-type/?${buildQuery({ company_id: company })}`),
    upsertAttribute: (id, company, data) => post(`${VM}/vendor-types/${id}/upsert-attribute/?${buildQuery({ company_id: company })}`, data),
    deleteAttribute: (id, company, attributeId) => post(`${VM}/vendor-types/${id}/delete-attribute/?${buildQuery({ company_id: company })}`, { attribute_id: attributeId }),
  },

  lookups: {
    companies: () => get(`${ACC}/accounting-utils/journal-entries/utils/`),
    // Server-searched. `includeIds` keeps already-tagged items resolvable even
    // when they fall outside the current search page (so capsules stay labelled).
    items: (company, { isService, search, includeIds } = {}) =>
      get(`${VM}/vendors/items-dropdown/?${buildQuery({
        company_id: company,
is_service: isService,
search,
        include_ids: Array.isArray(includeIds) && includeIds.length ? includeIds.join(',') : undefined,
      })}`),
    categories: (company, { search } = {}) =>
      get(`${VM}/vendors/categories-dropdown/?${buildQuery({ company_id: company, search })}`),
  },

  _http: { get, post, put, del, buildQuery },
};
