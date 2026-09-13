'use client'

import { useMemo } from 'react'

/**
 * The company, location and department lists a scope bar can offer.
 *
 * All three come from the manifest's `scope` block, which the backend builds
 * from the caller's own grant — so a company outside it is not merely
 * unselectable here, it was never named. That is why this file contains no
 * permission check: there is nothing to filter that the server did not already
 * filter, and a second check here could only ever disagree with the first.
 *
 * The narrowing between the three is the whole content of this module:
 * a location belongs to a company, a department belongs to both, and picking a
 * company must not leave a location from a different one applied underneath.
 *
 * Lifted out of `HierarchyBoard`, which derived the department list this way for
 * its own selector. Now that the shell owns the department filter, the board
 * reads it from there instead and this is the single copy.
 */

/**
 * @param {object} scope    manifest `scope`: {companies, locations, departments}
 * @param {object} selected {company, location}
 */
export function useScopeOptions(scope, selected = {}) {
  const companies = useMemo(() => scope?.companies || [], [scope])

  const locations = useMemo(() => {
    const all = scope?.locations || []
    if (!selected.company) return all
    return all.filter((row) => String(row.company_id) === String(selected.company))
  }, [scope, selected.company])

  const departments = useMemo(() => {
    let all = scope?.departments || []
    if (selected.company) {
      all = all.filter((row) => String(row.company_id) === String(selected.company))
    }
    // A `CompanyDepartment` row exists per location, so a real deployment has
    // "Civil Engineering" fifteen times over. Filtering by the chosen location
    // when there is one, and otherwise disambiguating by location name, is what
    // makes this list readable — de-duplicating by name would silently pick one
    // department's id and scope every widget to the wrong one.
    if (selected.location) {
      all = all.filter((row) => String(row.location_id) === String(selected.location))
    }

    const nameCounts = all.reduce((counts, row) => {
      counts[row.name] = (counts[row.name] || 0) + 1
      return counts
    }, {})
    const locationName = (id) =>
      (scope?.locations || []).find((row) => String(row.id) === String(id))?.name

    return all
      .map((row) => ({
        ...row,
        label: nameCounts[row.name] > 1 && locationName(row.location_id)
          ? `${row.name} — ${locationName(row.location_id)}`
          : row.name,
      }))
      .sort((a, b) => a.label.localeCompare(b.label))
  }, [scope, selected.company, selected.location])

  return { companies, locations, departments }
}

/** The name behind an id, for the scope sentence. */
export const nameOf = (rows, id, key = 'name') =>
  rows.find((row) => String(row.id) === String(id))?.[key] || ''

export default useScopeOptions
