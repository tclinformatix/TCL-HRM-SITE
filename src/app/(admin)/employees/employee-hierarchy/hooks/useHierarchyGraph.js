'use client';

import { useQuery } from '@tanstack/react-query';
import { hierarchyApi } from '../utils/hierarchyApi';

/**
 * Fetches `/graph/` scoped to a company, department, location, or single employee.
 * Used identically by the org chart tab, employee ego-graph modal, and profile Reporting tab.
 */
export function useHierarchyGraph({
  company,
  departmentId = '',
  locationId = '',
  employeeId = '',
  direction = 'both',
  depth = '',
  includeInactive = false,
  enabled = true,
}) {
  const isReady = Boolean(enabled && company);

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      'employee-hierarchy-graph',
      {
        company: company || '',
        departmentId: departmentId || '',
        locationId: locationId || '',
        employeeId: employeeId || '',
        direction: employeeId ? direction : 'all',
        depth: employeeId && depth ? String(depth) : '',
        includeInactive: Boolean(includeInactive),
      },
    ],
    queryFn: () =>
      hierarchyApi.getGraph({
        company_id: company,
        department_id: departmentId || undefined,
        location_id: locationId || undefined,
        employee_id: employeeId || undefined,
        direction: employeeId ? direction : undefined,
        depth: employeeId && depth ? depth : undefined,
        include_inactive: includeInactive ? 'true' : undefined,
      }),
    enabled: isReady,
  });

  return {
    nodes: isReady ? data?.nodes || [] : [],
    edges: isReady ? data?.edges || [] : [],
    stats: isReady ? data?.stats || null : null,
    loading: isReady ? isLoading || isFetching : false,
    error: error?.message || null,
    reload: refetch,
  };
}

export default useHierarchyGraph;
