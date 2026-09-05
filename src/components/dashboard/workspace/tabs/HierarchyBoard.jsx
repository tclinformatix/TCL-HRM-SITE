'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import OrgChart from '@/components/orgchart/OrgChart'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'

/**
 * Company-wide and department-wise reporting boards.
 *
 * Renders through the shared `<OrgChart>` — the same xyflow + dagre canvas the
 * employee-hierarchy module uses — over `HierarchyGraphBuilder`, which resolves
 * the whole structure from one edge query and an in-memory walk. Neither the
 * engine nor the renderer is new; what is new is that HR can reach them from
 * the dashboard instead of navigating to a separate module.
 *
 * The department list comes from the manifest's scope, so it only ever contains
 * departments of companies the caller already holds. There is no department
 * permission dimension in NEXORA — departments are derived from company — and
 * this is where that derivation is visible rather than assumed.
 */
const HierarchyBoard = ({ filters, scope, widget }) => {
  const [department, setDepartment] = useState('')

  const departments = useMemo(() => {
    let all = scope?.departments || []
    if (filters?.company) {
      all = all.filter((row) => String(row.company_id) === String(filters.company))
    }
    // A `CompanyDepartment` row exists per location, so a real deployment has
    // "Civil Engineering" fifteen times over. Filtering by the chosen location
    // when there is one, and otherwise disambiguating by location name, is what
    // makes this list readable -- de-duplicating by name would silently pick one
    // department's id and draw the wrong board.
    if (filters?.location) {
      all = all.filter((row) => String(row.location_id) === String(filters.location))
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
  }, [scope, filters?.company, filters?.location])

  const { data, status, error, refetch, isRefreshing } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/hierarchy/',
    params: { ...filters, department },
    refreshSeconds: 900,
  })

  const stats = data?.stats || {}
  const nodes = data?.nodes || []

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:hierarchy-square-broken" className="text-primary fs-18" />
            <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Reporting structure</span>
            {nodes.length > 0 && (
              <Badge bg="secondary-subtle" text="secondary-emphasis">
                {stats.node_count ?? nodes.length} people
              </Badge>
            )}
            {stats.max_depth !== undefined && (
              <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                {stats.max_depth} levels · {stats.roots?.length ?? 0} at the top
              </span>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {isRefreshing && (
              <span className="text-muted" style={{ fontSize: '0.7rem' }}>refreshing…</span>
            )}
            <Form.Select
              size="sm"
              style={{ width: 220 }}
              value={department}
              onChange={(event) => setDepartment(event.target.value)}>
              <option value="">Whole company</option>
              {departments.map((row) => (
                <option key={row.id} value={row.id}>{row.label}</option>
              ))}
            </Form.Select>
            {/* The board draws only the people who have a reporting line; the
                Org Structure report beside it says how many do not, which is
                the figure that decides whether the picture means anything. */}
            <WidgetExports widget={widget} filters={{ ...filters, department }} />
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={320}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !nodes.length}
          emptyMessage="No reporting lines recorded"
          emptyHint="Reporting lines appear here once they are set up in the employee hierarchy."
          onRetry={refetch}>
          <OrgChart
            nodes={nodes}
            edges={data?.edges || []}
            height={560}
            showMiniMap
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default HierarchyBoard
