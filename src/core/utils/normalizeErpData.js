/**
 * ERP & HRM Payload Normalizers
 *
 * Centralizes response shape normalization across both HRM (DRF flat pagination,
 * `{ companies: [...] }`) and ERP (`MetadataBuilder`, System B `/lookups/companies/`
 * `{ results: [{ id, label }] }`, nested `{ pagination: { total_count, ... }, results }`,
 * and defensive 2D `companies: [[...]]` unwrapping).
 */

/**
 * Extracts a flat array of company objects from any HRM or ERP endpoint response
 * without mutating the underlying company objects.
 *
 * Supported input shapes:
 * - `{ companies: [{ id, company_name }] }` (MetadataBuilder / HRM `/utils/?static=true`)
 * - `{ companies: [[{ id, company_name }]] }` (defensive legacy 2D unwrap)
 * - `{ data: { companies: [...] } }` (bundled lookups / Intercompany)
 * - `{ results: [{ id, label }] }` (System B `/lookups/companies/`)
 * - `[{ id, name }]` or `[[{ id, company_name }]]` (direct array)
 *
 * @param {any} res
 * @returns {Array<object>}
 */
export function normalizeCompanies(res) {
  if (!res) return [];

  let candidate = res;
  if (!Array.isArray(candidate) && typeof candidate === 'object') {
    candidate =
      candidate.companies ??
      candidate.data?.companies ??
      candidate.results ??
      (Array.isArray(candidate.data) ? candidate.data : []);
  }

  // Unwrap paginated company wrappers (e.g. `{ companies: { results: [...] } }` or `{ companies: { data: [...] } }`)
  if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
    if (Array.isArray(candidate.results)) {
      candidate = candidate.results;
    } else if (Array.isArray(candidate.data)) {
      candidate = candidate.data;
    } else if (candidate.data && typeof candidate.data === 'object' && Array.isArray(candidate.data.results)) {
      candidate = candidate.data.results;
    }
  }

  if (!Array.isArray(candidate)) return [];

  if (candidate.length > 0 && Array.isArray(candidate[0])) {
    candidate = candidate.flat();
  }

  return candidate.filter((item) => item && typeof item === 'object');
}

/**
 * Normalizes both flat DRF / `system_manager.utils.pagination_utils.Pagination`
 * responses (`{ count, total_pages, current_page, page_size, next, previous, results }`)
 * AND nested ERP pagination envelopes (`requisition_management.pagination`, Sales,
 * Production, Bulk Operations: `{ pagination: { total_count, total_pages, current_page,
 * page_size, next_page, previous_page }, results }`).
 *
 * @param {any} data
 * @param {{ page?: number, pageSize?: number }} [defaults={}]
 * @returns {{
 *   results: Array<any>,
 *   count: number,
 *   totalPages: number,
 *   currentPage: number,
 *   pageSize: number,
 *   next: string|number|null,
 *   previous: string|number|null,
 * }}
 */
export function normalizePaginatedResponse(data, { page = 1, pageSize = 20 } = {}) {
  const safePageSize = pageSize || 20;

  if (!data) {
    return {
      results: [],
      count: 0,
      totalPages: 1,
      currentPage: page,
      pageSize: safePageSize,
      next: null,
      previous: null,
    };
  }

  if (Array.isArray(data)) {
    const count = data.length;
    return {
      results: data,
      count,
      totalPages: Math.max(1, Math.ceil(count / safePageSize)),
      currentPage: page,
      pageSize: safePageSize,
      next: null,
      previous: null,
    };
  }

  const envelope =
    data.results !== undefined || data.pagination !== undefined || data.count !== undefined
      ? data
      : data.data && typeof data.data === 'object' && !Array.isArray(data.data)
        ? data.data
        : data;

  const rawResults =
    envelope?.results ??
    (Array.isArray(envelope?.data) ? envelope.data : undefined);
  const results = Array.isArray(rawResults) ? rawResults : [];

  const nested =
    envelope?.pagination && typeof envelope.pagination === 'object'
      ? envelope.pagination
      : null;

  const resolvedPageSize = nested?.page_size ?? envelope?.page_size ?? safePageSize;

  const count =
    nested?.total_count ??
    nested?.count ??
    nested?.total ??
    envelope?.count ??
    envelope?.total_count ??
    envelope?.total ??
    results.length;

  const totalPages =
    nested?.total_pages ??
    envelope?.total_pages ??
    Math.max(1, Math.ceil(count / (resolvedPageSize || 20)));

  const currentPage =
    nested?.current_page ??
    envelope?.current_page ??
    page;

  const previous =
    nested && 'previous_page' in nested
      ? nested.previous_page
      : envelope && 'previous' in envelope
        ? envelope.previous
        : currentPage > 1
          ? currentPage - 1
          : null;

  const next =
    nested && 'next_page' in nested
      ? nested.next_page
      : envelope && 'next' in envelope
        ? envelope.next
        : currentPage < totalPages
          ? currentPage + 1
          : null;

  return {
    results,
    count,
    totalPages,
    currentPage,
    pageSize: resolvedPageSize,
    next,
    previous,
  };
}
