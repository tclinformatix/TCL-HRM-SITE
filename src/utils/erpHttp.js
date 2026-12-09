import { ERP_BASE_URL } from '@/components/utils/BaseURL';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { serializeParams } from '@/utils/httpClient';
import { normalizeCompanies } from '@/core/utils/normalizeErpData';

/**
 * Thin ERP adapter for Sales endpoints that answer `{ error: '...' }` on failure and
 * `{ pagination: {...}, results: [...] }` for lists. Delegates auth/refresh to
 * `authenticatedFetch`, query serialization to `serializeParams`, and company-list
 * unwrapping to `normalizeCompanies` from `@/core`.
 */
const handle = async (response) => {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
    const err = new Error(body.error || body.detail || 'Request failed');
    err.status = response.status;
    err.body = body;
    throw err;
  }
  if (response.status === 204 || response.headers.get('content-length') === '0') return null;
  return response.json();
};

export const buildQuery = (params = {}) => serializeParams(params);

export const erpUrl = (path, params) => `${ERP_BASE_URL}/api/${path}${buildQuery(params)}`;

export const erpGet = (path, params) =>
  authenticatedFetch(erpUrl(path, params), {
    headers: { 'Content-Type': 'application/json' },
  }).then(handle);

export const erpPost = (path, body, params) =>
  authenticatedFetch(erpUrl(path, params), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  }).then(handle);

export const erpPut = (path, body, params) =>
  authenticatedFetch(erpUrl(path, params), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  }).then(handle);

export const erpDelete = (path, params) =>
  authenticatedFetch(erpUrl(path, params), {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  }).then(handle);

/** A paginated list, flattened to the shape `useServerList` / `paginationOf` read. */
export const erpPage = async (path, params) => {
  const data = await erpGet(path, params);
  const meta = data?.pagination || {};
  return {
    results: data?.results || [],
    current_page: meta.current_page ?? 1,
    total_pages: meta.total_pages ?? 1,
    count: meta.total_count ?? (data?.results || []).length,
    next: meta.next_page ?? null,
    previous: meta.previous_page ?? null,
  };
};

/** Companies the user may act in (same lookup the accounting pages use). */
export const fetchCompanies = async () => {
  const data = await erpGet('accounting/accounting-utils/journal-entries/utils/');
  return normalizeCompanies(data);
};

export const unwrap = (response) => response?.data ?? response;
