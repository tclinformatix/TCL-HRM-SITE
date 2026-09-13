'use client'

import { useState } from 'react'
import { Form } from 'react-bootstrap'
import OrgChart from '@/components/orgchart/OrgChart'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'

/**
 * Where the signed-in employee sits in the reporting structure.
 *
 * Renders through the shared `<OrgChart>` -- the same xyflow + dagre canvas the
 * employee-hierarchy module uses, with collapse, focus and orientation already
 * solved. The dashboard's own hierarchy code walked subordinates with a query
 * per node and no cycle guard; there is nothing here to replace it with because
 * the good version already existed.
 *
 * There is no employee picker. The endpoint takes no subject, so this is the
 * caller's own line and cannot be pointed at anyone else -- which is what makes
 * it safe to show to an employee who does not hold `employee-hierarchy:view`.
 */
const MyReportingLine = () => {
  const [depth, setDepth] = useState(2)

  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/me/org-graph/',
    params: { depth, direction: 'both' },
    refreshSeconds: 900,
  })

  return (
    <>
      <div className="d-flex align-items-center justify-content-end gap-2 mb-2">
        <span className="text-muted" style={{ fontSize: '0.75rem' }}>Levels</span>
        <Form.Select
          size="sm"
          style={{ width: 90 }}
          value={depth}
          onChange={(event) => setDepth(Number(event.target.value))}>
          {[1, 2, 3, 4].map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </Form.Select>
      </div>

      <WidgetBoundary
        bare
        minHeight={200}
        status={status}
        error={error}
        isEmpty={status === 'ready' && !(data?.nodes || []).length}
        emptyMessage="No reporting lines recorded"
        emptyHint="Your manager and reports appear here once HR records them."
        onRetry={refetch}>
        <OrgChart
          nodes={data?.nodes || []}
          edges={data?.edges || []}
          focusId={data?.focus_employee_id || null}
          height={420}
          showMiniMap={false}
        />
      </WidgetBoundary>
    </>
  )
}

export default MyReportingLine
