/**
 * Helpers for ERP / HRM `utils` endpoints built with the backend MetadataBuilder.
 *
 * Contract:
 *   ?static=true           -> choices + `companies`
 *   ?<key>=true            -> { [key]: { count, next, results } }
 *   <key>_page / <search>  -> paging / server search for that key
 */

/**
 * Normalise what a `getUtils` API function receives into a query object.
 * Accepts the new params object, or the legacy positional `companyId` string.
 */
export const utilsQuery = (paramsOrCompanyId) => {
  if (paramsOrCompanyId && typeof paramsOrCompanyId === 'object') return paramsOrCompanyId
  return paramsOrCompanyId ? { company_id: paramsOrCompanyId } : {}
}

/** Build `?a=1&b=2` from an object, skipping empty values. */
export const utilsQueryString = (params = {}) => {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return
    qs.set(k, String(v))
  })
  const s = qs.toString()
  return s ? `?${s}` : ''
}

/** Rows of a utils key, whether it is a paginated block or (legacy) a plain array. */
export const pageResults = (block) => (Array.isArray(block) ? block : block?.results || [])

/**
 * A `fetchOptions(search, page)` for UniversalSearchableDropdown / SearchableFilterDropdown,
 * reading one MetadataBuilder key.
 */
export const utilsFetcher = (
  fetchUtils,
  key,
  { params, flag = key, searchParam = `${key}_search`, pageParam = `${key}_page`, map } = {},
) =>
  async (search = '', page = 1) => {
    const extra = (typeof params === 'function' ? params() : params) || {}
    const res = await fetchUtils({
      [flag]: 'true',
      ...extra,
      ...(search ? { [searchParam]: search } : {}),
      [pageParam]: page,
    })
    const rows = pageResults(res?.[key])
    return {
      results: map ? rows.map(map) : rows,
      next: res?.[key]?.next || null,
    }
  }
