'use client'

import { useState } from 'react'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import OrgChart from '@/components/orgchart/OrgChart'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'

/**
 * Where I sit — my manager, my peers, my reports, and nobody else's.
 *
 * Renders through the shared `<OrgChart>`, the same xyflow + dagre canvas the
 * employee-hierarchy module uses, so collapse, focus and orientation are already
 * solved and this holds no graph code of its own.
 *
 * There is no employee picker and cannot be one: the endpoint takes no subject
 * and forces it to the caller. That is what makes this safe to show to an
 * employee who does not hold `employee-hierarchy:view` — the permission gates
 * the org-wide board, and this is not one.
 *
 * Depth defaults to 1 rather than 2. One level up and one down is the answer to
 * "who do I go to", which is the question people open this for; two levels turns
 * a personal card into a small org chart that needs panning.
 */
const DEPTHS = [
  { value: 1, label: 'Just around me' },
  { value: 2, label: '2 levels' },
  { value: 3, label: '3 levels' },
  { value: 4, label: '4 levels' },
]

const Legend = ({ manager }) => (
  <div className="d-flex align-items-center gap-3 flex-wrap px-3 py-2 border-top text-muted"
       style={{ fontSize: '0.7rem' }}>
    <span className="d-inline-flex align-items-center gap-1">
      <span className="d-inline-block rounded-circle bg-primary" style={{ width: 8, height: 8 }} />
      You
    </span>
    {manager?.name && (
      <span className="d-inline-flex align-items-center gap-1 text-truncate">
        <IconifyIcon icon="solar:user-hand-up-broken" style={{ width: 13, height: 13 }} />
        Reports to <span className="fw-semibold">{manager.name}</span>
        {manager.designation ? ` · ${manager.designation}` : ''}
      </span>
    )}
  </div>
)

const ReportingLineCard = ({ widget, lineManager }) => {
  const [depth, setDepth] = useState(1)

  const { data, status, error, isRefreshing, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/org-graph/',
    params: { depth, direction: 'both' },
    refreshSeconds: widget?.refresh_seconds || 900,
  })

  const nodes = data?.nodes || []

  return (
    // No `h-100`: this card is full width and last on the page, so stretching it
    // to a parent that has no height of its own let the xyflow canvas paint past
    // the card's own bottom edge and under the footer.
    <Card className="mb-3">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:hierarchy-square-2-bold" className="text-primary fs-18" />
            <span className="fw-semibold" style={{ fontSize: '0.88rem' }}>My reporting line</span>
            {nodes.length > 0 && (
              <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.62rem' }}>
                {nodes.length} people
              </Badge>
            )}
            {isRefreshing && (
              <span className="spinner-border spinner-border-sm text-muted"
                    style={{ width: 11, height: 11 }} />
            )}
          </div>
          <div className="btn-group btn-group-sm" role="group" aria-label="Levels">
            {DEPTHS.map((entry) => (
              <button
                key={entry.value}
                type="button"
                aria-pressed={depth === entry.value}
                title={entry.label}
                className={`btn btn-sm ${depth === entry.value ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ fontSize: '0.7rem', minWidth: 30 }}
                onClick={() => setDepth(entry.value)}>
                {entry.value}
              </button>
            ))}
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={240}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !nodes.length}
          emptyMessage="No reporting lines recorded"
          emptyHint="Your manager and your reports appear here once HR records them."
          onRetry={refetch}>
          <>
            <OrgChart
              nodes={nodes}
              edges={data?.edges || []}
              focusId={data?.focus_employee_id || null}
              height={300}
              showMiniMap={false}
            />
            <Legend manager={lineManager} />
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default ReportingLineCard
