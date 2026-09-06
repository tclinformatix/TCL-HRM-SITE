'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import { buildInsights, delta } from './hrAnalytics'

/**
 * What the numbers on this page mean, and where they are heading.
 *
 * The dashboard this replaces showed nine panels of figures and said nothing
 * about any of them: whether a rate was better or worse than last month, which
 * group was carrying a shortfall, whether the headcount trend was up or down.
 * Reading that out of eight charts is work, and it is work every reader had to
 * repeat.
 *
 * ## Findings and projections are visually distinct, and that is not decoration
 *
 * A finding is a statement about data on the page. A projection is a statement
 * about data that does not exist yet, and it is marked — a dashed border, the
 * word "projection", and the method that produced it in the tooltip. Nothing
 * here presents a forecast in the same visual language as a measurement.
 *
 * `hrAnalytics` refuses to produce a projection at all when the fit is too poor
 * or the source has disclaimed its own coverage, so a quiet period shows fewer
 * cards rather than more confident-looking guesses.
 *
 * ## Cost
 *
 * No request of its own. Every payload here is one a band on this page has
 * already asked for, and `useDashboardQuery` shares it.
 */

const CONFIDENCE_LABEL = {
  strong: 'Strong fit',
  moderate: 'Moderate fit',
  weak: 'Weak fit — treat as a direction, not a number',
}

const InsightCard = ({ finding }) => {
  const body = (
    <div
      className={`h-100 d-flex gap-2 p-2 rounded-3 bg-${finding.tone}-subtle`}
      style={{
        // Dashed for a projection, solid for a finding. The one visual rule in
        // this component that carries meaning.
        border: `1px ${finding.projection ? 'dashed' : 'solid'} rgba(var(--bs-${finding.tone}-rgb), 0.4)`,
        minWidth: 0,
      }}>
      <IconifyIcon
        icon={finding.icon}
        className={`text-${finding.tone} flex-shrink-0 mt-1`}
        style={{ width: 16, height: 16 }}
      />
      <div className="min-w-0">
        <div className={`fw-semibold text-${finding.tone}-emphasis`} style={{ fontSize: '0.78rem', lineHeight: 1.3 }}>
          {finding.title}
          {finding.projection && (
            <Badge
              bg="light"
              text="dark"
              className="ms-1 align-middle fw-normal"
              title={CONFIDENCE_LABEL[finding.confidence] || ''}
              style={{ fontSize: '0.56rem', letterSpacing: '0.04em' }}>
              PROJECTION
            </Badge>
          )}
        </div>
        <div className="text-muted mt-1" style={{ fontSize: '0.7rem', lineHeight: 1.4 }}>
          {finding.detail}
        </div>
      </div>
    </div>
  )

  if (!finding.href) return body
  return (
    <Link href={finding.href} className="text-decoration-none d-block h-100">
      {body}
    </Link>
  )
}

const VISIBLE = 4

const InsightPanel = ({ hr, comparison }) => {
  const [expanded, setExpanded] = useState(false)

  const { value: workforce } = useLastGood(hr.workforce.data)
  const { value: attendance } = useLastGood(hr.attendance.data)
  const { value: leave } = useLastGood(hr.leave.data)
  const { value: headcountSeries } = useLastGood(hr.headcountSeries.data)
  const { value: attendanceSeries } = useLastGood(hr.attendanceSeries.data)
  const { value: dataQuality } = useLastGood(hr.dataQuality.data)
  const { value: breakdown } = useLastGood(hr.attendanceByDepartment.data)

  const findings = useMemo(() => buildInsights({
    workforce,
    attendance,
    leave,
    headcountSeries,
    attendanceSeries,
    dataQuality,
    breakdown,
    comparison: {
      attendanceRate: delta(
        attendance?.totals?.rate,
        comparison?.attendance?.totals?.rate,
        { unit: 'point' },
      ),
    },
  }), [workforce, attendance, leave, headcountSeries, attendanceSeries,
       dataQuality, breakdown, comparison])

  // Nothing to say yet, or genuinely nothing to say. Either way an empty card
  // is noise — the page below it is already the answer.
  if (!findings.length) return null

  const shown = expanded ? findings : findings.slice(0, VISIBLE)
  const hidden = findings.length - shown.length

  return (
    <Card className="mb-3">
      <CardBody className="p-2">
        <div className="d-flex align-items-center gap-2 px-1 pb-2">
          <IconifyIcon icon="solar:lightbulb-bolt-broken" className="text-primary" style={{ width: 16, height: 16 }} />
          <span className="fw-semibold" style={{ fontSize: '0.82rem' }}>What this is telling you</span>
          <span className="text-muted d-none d-sm-inline" style={{ fontSize: '0.68rem' }}>
            derived from the figures below · dashed cards are projections
          </span>
          {hidden > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none p-0 ms-auto"
              style={{ fontSize: '0.7rem' }}
              onClick={() => setExpanded(true)}>
              {hidden} more
            </button>
          )}
          {expanded && findings.length > VISIBLE && (
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none p-0 ms-auto"
              style={{ fontSize: '0.7rem' }}
              onClick={() => setExpanded(false)}>
              Show less
            </button>
          )}
        </div>

        <div className="d-grid gap-2"
             style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {shown.map((finding) => (
            <InsightCard key={finding.key} finding={finding} />
          ))}
        </div>
      </CardBody>
    </Card>
  )
}

export default InsightPanel
