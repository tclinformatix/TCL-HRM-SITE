'use client'

import { useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import BarList from '@/components/dashboard/BarList'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { amount } from './inventoryAnalytics'
import { materialIssuesLink } from './inventoryLinks'
import { FLOW_COLORS } from './inventoryVisuals'

/**
 * Where the consumption went: approved issues over the period, by project (or
 * cost centre where an issue has no project) -- the Consumption report's own
 * filter, grouped. Each row opens that project's issues over the same period.
 */
const ConsumptionBand = ({ query, companyId, warehouse, period }) => {
  const { value: data } = useLastGood(query.data)
  const destinations = data?.destinations || {}

  const rows = useMemo(() => (destinations.rows || []).map((row, index) => ({
    key: `${row.project || row.cost_center || 'none'}-${index}`,
    label: row.label,
    value: amount(row.value) ?? 0,
    sub: `${fmtInt(row.issues)} issues`,
    href: materialIssuesLink(companyId, {
      status: 'APPROVED', project: row.project, warehouse, from: period?.from, to: period?.to,
    }),
  })), [destinations, companyId, warehouse, period?.from, period?.to])

  return (
    <Card className="h-100 mb-0">
      <CardBody>
        <div className="mb-2">
          <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Where consumption went</div>
          <div className="text-muted" style={{ fontSize: '0.7rem' }}>
            {fmtCompact(amount(destinations.total) || 0)} issued to projects this period
          </div>
        </div>
        <WidgetBoundary bare minHeight={180} status={query.status} error={query.error}
                        onRetry={query.refetch}
                        isEmpty={query.status === 'ready' && !rows.length}
                        emptyMessage="No approved issues in this period">
          <div style={{ maxHeight: 280, overflowY: 'auto' }}>
            <BarList rows={rows} valueFormatter={fmtCompact} color={FLOW_COLORS.consumed} />
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default ConsumptionBand
