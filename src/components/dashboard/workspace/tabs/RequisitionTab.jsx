'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import GlobalDropdown from '@/components/form/GlobalDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatTile from '@/components/dashboard/StatTile'
import StatusDonut from '@/components/dashboard/StatusDonut'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtAmount, fmtCompact, fmtInt } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import useErpScope from '../useErpScope'

/**
 * Requisition, over the twelve analytics endpoints that had no callers.
 *
 * ## One call, five widgets
 *
 * `analytics/dashboard/` already bundles status, priority, pending, item type,
 * top items, trend and order-receive, and `useDashboardQuery` shares one
 * in-flight request per (service, endpoint, params) key. So the five widgets
 * that read from it issue one HTTP request and one pass over 15,293
 * requisitions between them, rather than five.
 *
 * ## This module cannot be pointed at a company
 *
 * None of the twelve endpoints takes a company parameter. They answer for the
 * company the CALLER belongs to, resolved from their own access record. That is
 * the one kind of scoping that cannot be got wrong -- but it means the
 * dashboard's company selector does not reach them, and a reader who picks a
 * company elsewhere on this page would otherwise see another company's
 * requisitions under that heading with nothing to say so. The response now
 * carries the company it covered, and this tab prints it; if it disagrees with
 * the selection, that is the headline rather than a footnote.
 *
 * ## Priority is not a dimension here
 *
 * All 15,293 requisitions carry priority MEDIUM. A priority chart would be one
 * bar, and "urgent pending: 0" would read as "nothing is urgent" when the truth
 * is that nobody sets priority. Both are suppressed and said instead -- the same
 * distinction the inventory tab draws between a check that found nothing and a
 * check that could not run.
 */

const money = (value) => (value === null || value === undefined ? '—' : fmtAmount(Number(value)))
const compact = (value) => (value === null || value === undefined ? '—' : fmtCompact(Number(value)))

const monthsBack = (count) => {
  const end = new Date()
  const start = new Date(end.getFullYear(), end.getMonth() - (count - 1), 1)
  const iso = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return { date_from: iso(start), date_to: iso(end) }
}

const RANGES = [
  { key: '12', label: 'Last 12 months', months: 12 },
  { key: '24', label: 'Last 24 months', months: 24 },
  { key: '48', label: 'Last 4 years', months: 48 },
]

const BUNDLE = '/api/requisition-management/analytics/dashboard/'

const STATUS_COLORS = {
  Draft: '#94a3b8',
  Submitted: '#f59e0b',
  Approved: '#22c55e',
  Rejected: '#ef4444',
}

/** `{labels, datasets: {counts, amounts}}` -> rows the shared charts want. */
const toRows = (block, use = 'amounts') =>
  (block?.labels || []).map((label, index) => ({
    label,
    value: Number(block?.datasets?.[use]?.[index] || 0),
    count: Number(block?.datasets?.counts?.[index] || 0),
  }))

const useBundle = (params, refreshSeconds) =>
  useDashboardQuery({
    endpoint: BUNDLE,
    service: 'erp',
    params,
    refreshSeconds: refreshSeconds || 180,
  })

const Overview = ({ widget, params, selectedCompany }) => {
  const { data, status, error, refetch } = useBundle(params, widget?.refresh_seconds)

  const statuses = data?.status_analytics
  const pending = data?.pending_summary || {}
  const itemTypes = data?.item_type_analytics
  const covered = data?.scope?.companies || []
  const mismatch =
    Boolean(selectedCompany) && covered.length > 0
    && !covered.some((entry) => String(entry.id) === String(selectedCompany))

  const rows = toRows(statuses)
  const byLabel = Object.fromEntries(rows.map((row) => [row.label, row]))
  const datesRecorded = Number(pending.open_with_required_date || 0) > 0

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon="solar:clipboard-list-broken" className="text-primary fs-20" />
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>Requisition overview</div>
            {covered.length > 0 && (
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                Covering {covered.map((entry) => entry.name).join(', ')}
              </div>
            )}
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={140}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage="No requisitions in this period">
          <>
            {/* Not a footnote: the figures below are for a different company
                than the one selected, and saying so is the only honest way to
                show them at all. */}
            {mismatch && (
              <div className="d-flex align-items-start gap-2 mb-3 p-2 rounded-3 border border-warning-subtle bg-warning-subtle">
                <IconifyIcon icon="solar:danger-triangle-broken"
                             className="text-warning-emphasis fs-18 flex-shrink-0 mt-1" />
                <div style={{ fontSize: '0.76rem' }}>
                  <div className="fw-semibold text-warning-emphasis">
                    These figures are not for the company selected above
                  </div>
                  <div className="text-body-secondary mt-1">{data?.scope?.note}</div>
                </div>
              </div>
            )}

            <Row className="g-2">
              <Col xs={6} lg={3}>
                <StatTile
                  label="Requisitions"
                  value={fmtInt(statuses?.summary?.total_requisitions || 0)}
                  sub={`${compact(statuses?.summary?.total_amount)} requested`}
                  icon="solar:document-text-broken" variant="primary" />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Awaiting approval"
                  value={fmtInt(pending.submitted_count || 0)}
                  sub={`${compact(byLabel.Submitted?.value)} submitted`}
                  icon="solar:hourglass-broken"
                  variant={pending.submitted_count ? 'warning' : 'success'} />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  label="Approved, not ordered"
                  value={fmtInt(pending.pending_po_count || 0)}
                  sub="Cleared to buy, no purchase order yet"
                  icon="solar:cart-plus-broken"
                  variant={pending.pending_po_count ? 'danger' : 'success'} />
              </Col>
              <Col xs={6} lg={3}>
                {/* Zero overdue means one of two very different things, and the
                    tile has to say which: nothing is late, or nothing carries a
                    required-by date at all. Here it is the second -- not one of
                    the 15,293 requisitions has one. */}
                <StatTile
                  label="Past required date"
                  value={datesRecorded ? fmtInt(pending.overdue_count || 0) : '—'}
                  sub={datesRecorded
                    ? 'Still open, needed by a date now gone'
                    : 'No requisition records a required-by date'}
                  icon="solar:calendar-broken"
                  variant={!datesRecorded ? 'secondary'
                    : pending.overdue_count ? 'danger' : 'success'} />
              </Col>
            </Row>

            {itemTypes?.labels?.length > 0 && (
              <div className="d-flex flex-wrap gap-3 mt-3 pt-3 border-top">
                {itemTypes.labels.map((label, index) => (
                  <div key={label}>
                    <div className="fw-bold" style={{ fontSize: '0.95rem' }}>
                      {compact(itemTypes.datasets.amounts[index])}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                      {label} · {fmtInt(itemTypes.datasets.counts[index])} lines
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const WaitingOnSomebody = ({ widget, params }) => {
  const [selected, setSelected] = useState(null)
  const { data, status, error, refetch } = useBundle(params, widget?.refresh_seconds)

  const pending = data?.pending_summary || {}
  const priorities = data?.priority_analytics

  // One distinct priority across the whole population is not a dimension, it is
  // an unset field. The urgent chip is dropped rather than shown reading zero.
  const prioritySet = (priorities?.labels || []).length > 1

  const groups = [
    {
      key: 'draft',
label: 'Drafts never submitted',
severity: 'warning',
      count: pending.draft_count || 0,
      why: 'Written and left. Nobody is waiting on them because nobody has been asked.',
    },
    {
      key: 'submitted',
label: 'Submitted, awaiting approval',
severity: 'warning',
      count: pending.submitted_count || 0,
      why: 'With an approver now.',
    },
    {
      key: 'pending_po',
label: 'Approved, no purchase order',
severity: 'danger',
      count: pending.pending_po_count || 0,
      why: 'Cleared to buy and not bought. The need is met on paper only.',
    },
    // Only a group where the question can be asked at all -- see the tile.
    ...(Number(pending.open_with_required_date || 0) > 0 ? [{
      key: 'overdue',
label: 'Past their required-by date',
severity: 'danger',
      count: pending.overdue_count || 0,
      why: 'Still in draft, submitted or approved, and already needed.',
    }] : []),
    ...(prioritySet ? [{
      key: 'urgent',
label: 'High or urgent, still open',
severity: 'danger',
      count: pending.urgent_pending_count || 0,
      why: 'Marked high or urgent and not yet approved.',
    }] : []),
  ].filter((group) => group.count > 0)

  const active = groups.find((group) => group.key === selected) || groups[0]

  const chips = groups.map((group) => ({
    key: group.key,
    icon: 'solar:clipboard-list-broken',
    label: group.label,
    value: fmtInt(group.count),
    variant: group.severity,
    title: group.why,
    active: active?.key === group.key,
    onClick: () => setSelected(group.key),
  }))

  return (
    <div className="h-100 d-flex flex-column">
      <WidgetBoundary status={status} error={error} minHeight={240} onRetry={refetch}>
        <>
          {/* `rows` is empty on purpose: `pending-summary` returns counts and
              no rows, so there is nothing to list and the panel would otherwise
              print "nothing needs attention" directly under four non-zero
              chips. The empty text says where the rows actually are. */}
          <AlertsPanel
            title="Waiting on somebody"
            icon="solar:clock-circle-broken"
            iconVariant="danger"
            chips={chips}
            rows={[]}
            rowsLabel=""
            note={active?.why || null}
            emptyText={chips.length
              ? 'These are counts. Open the requisition list to work through them.'
              : 'Nothing in draft, nothing unapproved, nothing waiting on a purchase order.'}
          />
          {chips.length > 0 && (
            <div className="mt-2">
              <Link href="/requisition-management/requisition-list"
                    className="text-decoration-none" style={{ fontSize: '0.74rem' }}>
                Open the requisition list →
              </Link>
            </div>
          )}
          {!prioritySet && (
            <Card className="mt-2 border-0 bg-body-tertiary">
              <CardBody className="py-2 px-3">
                <div className="d-flex align-items-center gap-2">
                  <Badge bg="secondary-subtle" text="secondary-emphasis">not assessed</Badge>
                  <span style={{ fontSize: '0.78rem' }}>Urgency</span>
                </div>
                <div className="text-body-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                  Every requisition carries the same priority, so nothing can be ranked by
                  urgency. A count of urgent items would read as zero and mean nothing.
                </div>
              </CardBody>
            </Card>
          )}
        </>
      </WidgetBoundary>
    </div>
  )
}

const ByStatus = ({ widget, params }) => {
  const { data, status, error, refetch } = useBundle(params, widget?.refresh_seconds)
  const rows = toRows(data?.status_analytics)

  return (
    <Card className="h-100">
      <CardBody>
        <div className="fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>Value by status</div>
        <div className="text-muted mb-2" style={{ fontSize: '0.7rem' }}>
          Where the requested value is sitting
        </div>
        <WidgetBoundary
          bare minHeight={240} status={status} error={error} onRetry={refetch}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage="No requisitions in this period">
          <>
            <StatusDonut
              title=""
              data={rows.map((row) => ({
                label: row.label, value: row.value, color: STATUS_COLORS[row.label],
              }))}
              height={220}
            />
            <div className="d-flex flex-wrap gap-3 mt-2">
              {rows.map((row) => (
                <span key={row.label} className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {row.label}: {fmtInt(row.count)}
                </span>
              ))}
            </div>
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const VolumeTrend = ({ widget, params }) => {
  const { data, status, error, refetch } = useBundle(params, widget?.refresh_seconds)
  const trend = data?.trend

  return (
    <Card className="h-100">
      <CardBody>
        <div className="fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>Raised per month</div>
        <div className="text-muted mb-2" style={{ fontSize: '0.7rem' }}>
          Count and requested value, by the month the requisition was created
        </div>
        <WidgetBoundary
          bare minHeight={260} status={status} error={error} onRetry={refetch}
          isEmpty={status === 'ready' && !(trend?.labels || []).length}
          emptyMessage="No requisitions raised in this period">
          <TrendChart
            title=""
            categories={trend?.labels || []}
            series={[
              { name: 'Requisitions', data: trend?.datasets?.counts || [], color: '#6366f1' },
            ]}
            height={260}
            maxXLabels={8}
            valueFormatter={(value) => fmtInt(value)}
          />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const OrderedAndReceived = ({ widget, params }) => {
  const { data, status, error, refetch } = useBundle(params, widget?.refresh_seconds)
  const block = data?.order_receive

  const rows = [
    { key: 'order_status_data', label: 'Ordering', field: 'order_status' },
    { key: 'receive_status_data', label: 'Receiving', field: 'receive_status' },
  ]

  return (
    <Card className="h-100">
      <CardBody>
        <div className="fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>Ordered and received</div>
        <div className="text-muted mb-2" style={{ fontSize: '0.7rem' }}>
          Requisition LINES, not requisitions — one requisition can be part-ordered
        </div>
        <WidgetBoundary
          bare minHeight={200} status={status} error={error} onRetry={refetch}
          isEmpty={status === 'ready' && !block}
          emptyMessage="No requisition lines in this period">
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0" style={{ fontSize: '0.78rem' }}>
              <tbody>
                {rows.map((section) => (
                  (block?.[section.key] || []).map((row, index) => (
                    <tr key={`${section.key}-${row[section.field] ?? index}`}>
                      {index === 0 && (
                        <td rowSpan={(block[section.key] || []).length}
                            className="fw-semibold text-muted align-middle">
                          {section.label}
                        </td>
                      )}
                      <td>{String(row[section.field] || '').replaceAll('_', ' ').toLowerCase()}</td>
                      <td className="text-end">{fmtInt(row.count)} lines</td>
                      <td className="text-end text-muted">{fmtInt(row.total_quantity)}</td>
                    </tr>
                  ))
                ))}
              </tbody>
            </table>
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const Breakdown = ({ widget, params, endpoint, title, subtitle, emptyMessage }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint,
    service: 'erp',
    params,
    refreshSeconds: widget?.refresh_seconds || 600,
  })
  const rows = toRows(data)

  return (
    <Card className="h-100">
      <CardBody>
        <div className="fw-semibold mb-1" style={{ fontSize: '0.85rem' }}>{title}</div>
        <div className="text-muted mb-2" style={{ fontSize: '0.7rem' }}>{subtitle}</div>
        <WidgetBoundary
          bare minHeight={240} status={status} error={error} onRetry={refetch}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage={emptyMessage}>
          <RankedBarChart title="" data={rows.slice(0, 8)} height={240} />
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const RequisitionTab = ({ tab, filters }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  const erp = useErpScope()
  const [range, setRange] = useState('12')

  const { filters: erpFilters } = useMemo(() => erp.translate(filters), [erp, filters])
  const window = useMemo(
    () => monthsBack(RANGES.find((row) => row.key === range)?.months || 12),
    [range],
  )
  // No company: this module takes none. The project filter is the only shell
  // filter it can honour, and the period is this tab's own control.
  const params = useMemo(
    () => ({ ...window, ...(filters?.project ? { project: filters.project } : {}) }),
    [window, filters?.project],
  )

  if (!erp.isReady) {
    return (
      <WidgetBoundary
        status={erp.status === 'ready' ? 'loading' : erp.status}
        error={erp.error}
        onRetry={erp.refetch}
        minHeight={220}
      />
    )
  }

  return (
    <div>
      <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
        <Form.Group className="d-flex align-items-center gap-2">
          <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>Period</Form.Label>
          <div style={{ width: 180 }}>
            <GlobalDropdown
              options={RANGES.map((row) => ({ value: row.key, label: row.label }))}
              value={range}
              onChange={(val) => val && setRange(val)}
              showLabel={false}
              isClearable={false}
              searchable={false}
              size="sm"
            />
          </div>
        </Form.Group>
        {/* No Export menu on this tab. The requisition reports are
            row-per-requisition registers over 15,000 rows and take minutes to
            render, so they are reached through their own hub where a reader
            narrows first. */}
        <Link href="/requisition-management/requisition-reports"
              className="text-decoration-none d-flex align-items-center gap-1"
              style={{ fontSize: '0.74rem' }}>
          <IconifyIcon icon="solar:file-text-broken" />
          Requisition reports
        </Link>
      </div>

      {widgets['requisition.summary'] && (
        <Overview widget={widgets['requisition.summary']} params={params}
                  selectedCompany={erpFilters.company} />
      )}

      <Row className="g-3 mb-3">
        <Col lg={5}>
          {widgets['requisition.pending_summary'] && (
            <WaitingOnSomebody widget={widgets['requisition.pending_summary']} params={params} />
          )}
        </Col>
        <Col lg={7}>
          {widgets['requisition.trends'] && (
            <VolumeTrend widget={widgets['requisition.trends']} params={params} />
          )}
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        <Col lg={5}>
          {widgets['requisition.by_status'] && (
            <ByStatus widget={widgets['requisition.by_status']} params={params} />
          )}
        </Col>
        <Col lg={7}>
          {widgets['requisition.order_receive'] && (
            <OrderedAndReceived widget={widgets['requisition.order_receive']} params={params} />
          )}
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={6}>
          {widgets['requisition.by_project'] && (
            <Breakdown
              widget={widgets['requisition.by_project']}
              params={params}
              endpoint="/api/requisition-management/analytics/by-project/"
              title="By project"
              subtitle="Top projects by requisitioned value"
              emptyMessage="No project has requisitions in this period"
            />
          )}
        </Col>
        <Col lg={6}>
          {widgets['requisition.by_category'] && (
            <Breakdown
              widget={widgets['requisition.by_category']}
              params={params}
              endpoint="/api/requisition-management/analytics/by-category/"
              title="By category"
              subtitle="What is being requisitioned"
              emptyMessage="No categorised lines in this period"
            />
          )}
        </Col>
      </Row>
    </div>
  )
}

export default RequisitionTab
