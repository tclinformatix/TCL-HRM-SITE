'use client'

import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import OrgChart from '@/components/orgchart/OrgChart'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { nameOf } from '../useScopeOptions'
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
 * The department this board draws comes from the SHELL's scope bar rather than
 * from a selector of its own. It used to own one, which was the only department
 * control on the page and therefore narrowed the org chart while every figure
 * above it stayed company-wide — two scopes on one screen, with nothing saying
 * which applied to what. The shell's filter narrows all of them together.
 *
 * The list behind that control still comes from the manifest's scope, so it only
 * ever contains departments of companies the caller already holds; that
 * derivation now lives in `useScopeOptions`, shared with the shell.
 */
const HierarchyBoard = ({ filters, queryParams, scope, widget }) => {
  const department = queryParams?.department || filters?.department || ''

  const { data, status, error, refetch, isRefreshing } = useDashboardQuery({
    endpoint: '/api/dashboard/hr/hierarchy/',
    params: queryParams || filters,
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
            <span className="text-muted d-none d-md-inline" style={{ fontSize: '0.7rem' }}>
              {department
                ? nameOf(scope?.departments || [], department) || 'Selected department'
                : 'Whole company'}
            </span>
            {isRefreshing && (
              <span className="text-muted" style={{ fontSize: '0.7rem' }}>refreshing…</span>
            )}
            {/* The board draws only the people who have a reporting line; the
                Org Structure report beside it says how many do not, which is
                the figure that decides whether the picture means anything. */}
            <WidgetExports widget={widget} filters={filters} />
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
