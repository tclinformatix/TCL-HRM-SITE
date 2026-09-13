'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { hierarchyApi } from '../utils/hierarchyApi'

/**
 * Fetches the org graph for a scope and keeps the focused employee in sync.
 *
 * All three scopes hit one endpoint, so this hook only decides which parameters
 * to send: `employee_id` for an ego graph, `department_id` for a department
 * slice, neither for the whole company.
 */
export const useHierarchyGraph = ({
  company,
  departmentId = '',
  locationId = '',
  employeeId = '',
  direction = 'both',
  depth = '',
  includeInactive = false,
  enabled = true,
}) => {
  const [graph, setGraph] = useState({ nodes: [], edges: [], stats: null, scope: null })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Guards against an earlier, slower request overwriting a later one when the
  // user changes scope quickly.
  const requestRef = useRef(0)

  const fetchGraph = useCallback(async () => {
    if (!company || !enabled) {
      setGraph({ nodes: [], edges: [], stats: null, scope: null })
      return
    }

    const requestId = ++requestRef.current
    setLoading(true)
    setError(null)

    try {
      const data = await hierarchyApi.getGraph({
        company_id: company,
        department_id: departmentId || undefined,
        location_id: locationId || undefined,
        employee_id: employeeId || undefined,
        direction: employeeId ? direction : undefined,
        depth: employeeId && depth ? depth : undefined,
        include_inactive: includeInactive ? 'true' : undefined,
      })

      if (requestId !== requestRef.current) return

      setGraph({
        nodes: data?.nodes || [],
        edges: data?.edges || [],
        stats: data?.stats || null,
        scope: data?.scope || null,
      })
    } catch (e) {
      if (requestId !== requestRef.current) return
      setError(e.message || 'Failed to load the org chart.')
      setGraph({ nodes: [], edges: [], stats: null, scope: null })
    } finally {
      if (requestId === requestRef.current) setLoading(false)
    }
  }, [company, departmentId, locationId, employeeId, direction, depth, includeInactive, enabled])

  useEffect(() => {
    fetchGraph()
  }, [fetchGraph])

  return { ...graph, loading, error, refetch: fetchGraph }
}

export default useHierarchyGraph
