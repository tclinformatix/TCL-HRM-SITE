'use client'

import { useMemo } from 'react'
import useDashboardQuery from '@/hooks/useDashboardQuery'

/**
 * Translates the shell's company/location selection into ERP's identifiers.
 *
 * ## Why this is necessary
 *
 * HRM and ERP name the same company differently. HRM's `Company` has an integer
 * primary key; ERP's `CompanyModelSnapShot` has a UUID primary key and keeps the
 * HRM id beside it as `reference_id`:
 *
 *     id           618e41db-f484-490e-ac7d-a7fe62c9e1ba   (ERP)
 *     reference_id '1'                                    (HRM)
 *
 * The manifest is served by HRM, so the shell knows companies by their integer
 * ids. Every ERP endpoint scopes on the UUID. Sending HRM's `company_id=1` to
 * ERP returns `400 {"error": "You do not have access to this company"}` -- which
 * reads as a permission fault and is really a vocabulary mismatch. Endpoints
 * that ignore an unknown parameter are worse: they render the whole company
 * under a filtered heading.
 *
 * `/api/analytics/scope/` on ERP publishes the mapping, because ERP is the
 * service that owns it. One request, cached by `useDashboardQuery` like any
 * other, shared by every ERP tab.
 *
 * ## What it returns
 *
 * `translate(filters)` maps `{company, location}` in HRM ids to ERP ids, and
 * `isReady` says whether the mapping has arrived. A tab must not call an ERP
 * endpoint before `isReady`, or it will send the untranslated id and get the
 * 400 above. `unmapped` names a selection that has no ERP counterpart at all --
 * a company HRM knows and ERP has never been told about, which is a sync
 * failure worth showing rather than a filter to silently ignore.
 */
/**
 * @param {boolean} [enabled]  false parks the hook without calling ERP at all.
 *        For a caller that may or may not have an ERP half to translate for —
 *        the Approval Center, which the HR page narrows to HRM only. Fetching a
 *        mapping nobody is going to use is a request against another service on
 *        every page load.
 */
const useErpScope = ({ enabled = true } = {}) => {
  const query = useDashboardQuery({
    endpoint: '/api/analytics/scope/',
    service: 'erp',
    enabled,
    // The mapping changes only when a company is created or the snapshot sync
    // runs. Fifteen minutes is already far more often than that.
    refreshSeconds: 900,
  })

  const byReference = useMemo(() => {
    const companies = new Map()
    const locations = new Map()
    ;(query.data?.companies || []).forEach((row) => {
      if (row.reference_id) companies.set(String(row.reference_id), row)
    })
    ;(query.data?.locations || []).forEach((row) => {
      if (row.reference_id) locations.set(String(row.reference_id), row)
    })
    return { companies, locations }
  }, [query.data])

  const translate = useMemo(
    () => (filters = {}) => {
      const out = {}
      const unmapped = []

      if (filters.company) {
        const match = byReference.companies.get(String(filters.company))
        if (match) out.company = match.id
        else unmapped.push('company')
      }
      if (filters.location) {
        const match = byReference.locations.get(String(filters.location))
        if (match) out.location = match.id
        else unmapped.push('location')
      }
      return { filters: out, unmapped }
    },
    [byReference],
  )

  return {
    translate,
    isReady: query.status === 'ready' && Boolean(query.data),
    status: query.status,
    error: query.error,
    refetch: query.refetch,
    companies: query.data?.companies || [],
    locations: query.data?.locations || [],
  }
}

export default useErpScope
