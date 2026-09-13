'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { attendancePayRuleApi } from '../utils/attendancePayRuleApi'

/**
 * The location and department pickers, searched on the server.
 *
 * `MetadataBuilder.add_queryset` returns 20 rows per request. One company here has
 * 141 departments, so a client-side filter over a single preloaded page could only
 * ever see the first twenty — searching for anything else returned "No options
 * found" while the backend was perfectly able to find it. The same cap applies to
 * locations; 19 today, so it is one location away from the same bug.
 *
 * Department labels carry their location, because the name alone does not identify
 * one: "Civil Engineering" exists seventeen times in that company, once per
 * location, and the picker previously showed them as seventeen identical rows.
 *
 * Lives in a hook rather than in each component because the filters bar and both
 * modals need the same two pickers, and three copies of a debounce is three places
 * for it to drift.
 */
const DEBOUNCE_MS = 300

const rowsOf = (payload) => (Array.isArray(payload) ? payload : payload?.results || [])

export const departmentLabel = (row) =>
  row?.location__name ? `${row.name} — ${row.location__name}` : row?.name || ''

export function useScopePickers(companyId) {
  const [locations, setLocations] = useState([])
  const [locationLoading, setLocationLoading] = useState(false)
  const [departments, setDepartments] = useState([])
  const [departmentLoading, setDepartmentLoading] = useState(false)

  const locationTimer = useRef(null)
  const departmentTimer = useRef(null)

  const fetchLocations = useCallback(
    async (term = '') => {
      if (!companyId) return
      setLocationLoading(true)
      try {
        const res = await attendancePayRuleApi.getUtils({
          company_id: companyId,
          location: 'true',
          location_search: term,
        })
        setLocations(
          rowsOf(res?.locations).map((l) => ({ value: String(l.id), label: l.name }))
        )
      } catch {
        setLocations([])
      } finally {
        setLocationLoading(false)
      }
    },
    [companyId]
  )

  const fetchDepartments = useCallback(
    async (term = '') => {
      if (!companyId) return
      setDepartmentLoading(true)
      try {
        // Deliberately not scoped by the selected location: `add_department` narrows
        // on a `location_id` query param, and sending it would make the department
        // filter depend on the location filter. These two filters are independent —
        // "every Civil Engineering department, wherever it is" is a real thing to
        // want on this page.
        const res = await attendancePayRuleApi.getUtils({
          company_id: companyId,
          department: 'true',
          department_search: term,
        })
        setDepartments(
          rowsOf(res?.departments).map((d) => ({
            value: String(d.id),
            label: departmentLabel(d),
          }))
        )
      } catch {
        setDepartments([])
      } finally {
        setDepartmentLoading(false)
      }
    },
    [companyId]
  )

  const onLocationSearch = useCallback(
    (term) => {
      if (locationTimer.current) clearTimeout(locationTimer.current)
      locationTimer.current = setTimeout(() => fetchLocations(term), DEBOUNCE_MS)
    },
    [fetchLocations]
  )

  const onDepartmentSearch = useCallback(
    (term) => {
      if (departmentTimer.current) clearTimeout(departmentTimer.current)
      departmentTimer.current = setTimeout(() => fetchDepartments(term), DEBOUNCE_MS)
    },
    [fetchDepartments]
  )

  useEffect(() => {
    if (!companyId) {
      setLocations([])
      setDepartments([])
      return
    }
    fetchLocations('')
    fetchDepartments('')
  }, [companyId, fetchLocations, fetchDepartments])

  useEffect(
    () => () => {
      if (locationTimer.current) clearTimeout(locationTimer.current)
      if (departmentTimer.current) clearTimeout(departmentTimer.current)
    },
    []
  )

  return {
    locationOptions: locations,
    locationLoading,
    onLocationSearch,
    departmentOptions: departments,
    departmentLoading,
    onDepartmentSearch,
  }
}

/**
 * Keep a chosen option visible after a later search replaces the option list.
 *
 * The dropdown resolves its label from `options`, so a selection that is no longer
 * in them renders as blank — the value is still set and still submits, which is the
 * worst version of the bug.
 */
export function withSelected(options, selected) {
  if (!selected) return options
  return options.some((o) => o.value === selected.value) ? options : [selected, ...options]
}

export default useScopePickers
