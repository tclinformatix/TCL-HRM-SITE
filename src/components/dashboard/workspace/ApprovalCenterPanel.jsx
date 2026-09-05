'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from './WidgetBoundary'

/**
 * Everything waiting on this person, from both services, in one list.
 *
 * NEXORA approvals live in two engines that know nothing about each other:
 * ERP's generic `ERPSignatoryApproval` covers ~31 entities, and HRM keeps six
 * hand-rolled workflows of its own. Before this panel a user had to visit both
 * systems and several module pages to find out what was blocked on them.
 *
 * Two things it deliberately does not do:
 *
 * - **It does not approve.** Approving re-runs the layer rules inside the
 *   owning module's transaction; a dashboard that mutated approvals would have
 *   to reimplement seven different sets of guards and keep them in step
 *   forever. Every row links to the record instead.
 * - **It does not merge server-side.** The two summaries are fetched
 *   independently and concatenated here, so ERP being down costs one line of
 *   this panel rather than the whole page.
 *
 * @param {object}   approvals  the manifest's `approvals` block, or null
 * @param {object}   [filters]  company/location to scope by
 * @param {boolean}  [compact]  header-badge mode: counts only, no queue
 */

const AGING_LABELS = {
  '0_3': '0-3 days',
  '4_7': '4-7 days',
  '8_14': '8-14 days',
  '15_plus': '15+ days',
}

const ageVariant = (days) => {
  if (days >= 15) return 'danger'
  if (days >= 8) return 'warning'
  if (days >= 4) return 'info'
  return 'secondary'
}

const agingTitle = (aging) =>
  Object.entries(aging || {})
    .filter(([, count]) => count > 0)
    .map(([bucket, count]) => `${AGING_LABELS[bucket] || bucket}: ${count}`)
    .join(' · ')

const GroupChip = ({ group, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    title={agingTitle(group.aging)}
    className={`btn btn-sm text-start d-flex align-items-center justify-content-between gap-3 ${
      active ? 'btn-primary' : 'btn-outline-secondary'
    }`}
    style={{ borderRadius: 8, minWidth: 190 }}>
    <span className="d-flex flex-column align-items-start lh-sm">
      <span className="fw-semibold text-truncate" style={{ fontSize: '0.78rem', maxWidth: 150 }}>
        {group.label}
      </span>
      <span className={active ? 'opacity-75' : 'text-muted'} style={{ fontSize: '0.66rem' }}>
        {group.module}
      </span>
    </span>
    <span className="d-flex align-items-center gap-1">
      {group.oldest_days > 0 && (
        <Badge bg={active ? 'light' : `${ageVariant(group.oldest_days)}-subtle`}
               text={active ? 'dark' : `${ageVariant(group.oldest_days)}-emphasis`}
               style={{ fontSize: '0.6rem' }}>
          {group.oldest_days}d
        </Badge>
      )}
      <span className="fw-bold" style={{ fontSize: '0.95rem' }}>{group.count}</span>
    </span>
  </button>
)

const QueueRow = ({ row }) => (
  <div className="d-flex align-items-center gap-3 px-3 py-2 border-bottom">
    <Badge
      bg={`${ageVariant(row.age_days)}-subtle`}
      text={`${ageVariant(row.age_days)}-emphasis`}
      className="flex-shrink-0"
      style={{ minWidth: 46, fontSize: '0.68rem' }}
      title={row.requested_at ? `Requested ${new Date(row.requested_at).toLocaleString()}` : undefined}>
      {row.age_days}d
    </Badge>
    <div className="min-w-0 flex-grow-1">
      <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>
        {row.title}
      </div>
      <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
        {[row.label, row.requested_by, row.subtitle].filter(Boolean).join(' · ')}
      </div>
    </div>
    {/* A row whose module has no deep-link template shows no button rather than
        a link that 404s. `links.deep_link` returns null in exactly that case. */}
    {row.deep_link ? (
      <Link href={row.deep_link} className="btn btn-sm btn-outline-primary flex-shrink-0">
        Open
      </Link>
    ) : (
      <span className="text-muted flex-shrink-0" style={{ fontSize: '0.7rem' }}>
        No direct link
      </span>
    )}
  </div>
)

const ApprovalCenterPanel = ({ approvals, filters = {}, compact = false }) => {
  const [selected, setSelected] = useState(null)

  const sources = approvals?.sources || []
  // Two services is the architecture, not a list length that varies at runtime,
  // so the two hooks below are unconditional and simply park themselves when a
  // source is absent. A `sources.map(useDashboardQuery)` would break the rules
  // of hooks the first time ERP's origin was unset.
  const hrmSource = sources.find((source) => source.service === 'hrm')
  const erpSource = sources.find((source) => source.service === 'erp')
  const refreshSeconds = approvals?.refresh_seconds || 60
  const params = { company: filters.company, location: filters.location }

  const hrm = useDashboardQuery({
    endpoint: hrmSource?.summary,
    service: 'hrm',
    baseUrl: hrmSource?.base_url,
    params,
    enabled: Boolean(hrmSource),
    refreshSeconds,
    refreshOnFocus: true,
  })

  const erp = useDashboardQuery({
    endpoint: erpSource?.summary,
    service: 'erp',
    baseUrl: erpSource?.base_url,
    params,
    enabled: Boolean(erpSource),
    refreshSeconds,
    refreshOnFocus: true,
  })

  const groups = useMemo(() => {
    const merged = []
    if (hrm.data?.groups) {
      hrm.data.groups.forEach((group) =>
        merged.push({ ...group, service: 'hrm', base_url: hrmSource?.base_url }))
    }
    if (erp.data?.groups) {
      erp.data.groups.forEach((group) =>
        merged.push({ ...group, service: 'erp', base_url: erpSource?.base_url }))
    }
    merged.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    return merged
  }, [hrm.data, erp.data, hrmSource?.base_url, erpSource?.base_url])

  const total = (hrm.data?.total || 0) + (erp.data?.total || 0)

  // Which service failed matters to the message: "some approvals could not be
  // loaded" is honest; silently showing HRM's four and calling it the total is
  // not, because the user would reasonably conclude nothing else is waiting.
  const degraded = [
    hrmSource && hrm.status === 'error' ? 'HR' : null,
    erpSource && erp.status === 'error' ? 'ERP' : null,
  ].filter(Boolean)

  const bothDenied =
    (!hrmSource || hrm.status === 'forbidden') && (!erpSource || erp.status === 'forbidden')
  const anyLoading = hrm.isLoading || erp.isLoading

  const activeGroup = useMemo(
    () => groups.find((group) => `${group.service}:${group.key}` === selected) || null,
    [groups, selected],
  )

  // The first group is opened for you: a panel that makes you click before it
  // shows anything is a list of numbers, not a work queue.
  useEffect(() => {
    if (!compact && !activeGroup && groups.length) {
      setSelected(`${groups[0].service}:${groups[0].key}`)
    }
  }, [compact, activeGroup, groups])

  const queue = useDashboardQuery({
    endpoint: activeGroup?.queue_url,
    service: activeGroup?.service || 'hrm',
    baseUrl: activeGroup?.base_url,
    params: { ...params, limit: 10, sort: 'age' },
    enabled: Boolean(activeGroup) && !compact,
  })

  if (!approvals) return null

  if (compact) {
    return (
      <span className="d-inline-flex align-items-center gap-1">
        <IconifyIcon icon="solar:clipboard-check-bold-duotone" />
        <span className="fw-semibold">{anyLoading ? '—' : total}</span>
      </span>
    )
  }

  const refreshAll = () => {
    hrm.refetch()
    erp.refetch()
  }

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:clipboard-check-bold-duotone" className="text-primary fs-20" />
            <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>
              Awaiting your approval
            </span>
            {!anyLoading && (
              <Badge bg={total ? 'primary' : 'secondary-subtle'} text={total ? undefined : 'secondary-emphasis'}>
                {total}
              </Badge>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            {(hrm.isRefreshing || erp.isRefreshing) && <Spinner animation="border" size="sm" className="text-muted" />}
            <button type="button" className="btn btn-sm btn-link text-muted p-0" onClick={refreshAll} title="Refresh">
              <IconifyIcon icon="solar:refresh-bold" className="fs-16" />
            </button>
          </div>
        </div>

        {degraded.length > 0 && (
          <div className="px-3 py-2 small text-warning-emphasis bg-warning-subtle border-bottom">
            <IconifyIcon icon="solar:danger-triangle-bold" className="me-1" />
            {degraded.join(' and ')} approvals could not be loaded, so this count is incomplete.
          </div>
        )}

        <WidgetBoundary
          bare
          minHeight={120}
          status={anyLoading ? 'loading' : bothDenied ? 'forbidden' : 'ready'}
          isEmpty={groups.length === 0 && degraded.length === 0}
          emptyMessage="Nothing is waiting on you"
          emptyHint="Approvals appear here as soon as it is your turn to act on them."
          onRetry={refreshAll}>
          <>
            <div className="d-flex flex-wrap gap-2 p-3">
              {groups.map((group) => (
                <GroupChip
                  key={`${group.service}:${group.key}`}
                  group={group}
                  active={`${group.service}:${group.key}` === selected}
                  onClick={() => setSelected(`${group.service}:${group.key}`)}
                />
              ))}
            </div>

            {activeGroup && (
              <div className="border-top">
                <WidgetBoundary
                  bare
                  minHeight={100}
                  status={queue.status}
                  error={queue.error}
                  isEmpty={queue.status === 'ready' && !(queue.data?.rows || []).length}
                  emptyMessage="No items in this queue"
                  onRetry={queue.refetch}>
                  <>
                    {(queue.data?.rows || []).map((row) => (
                      <QueueRow key={`${row.source}-${row.approval_id}`} row={row} />
                    ))}
                    {(queue.data?.total || 0) > (queue.data?.rows || []).length && (
                      <div className="px-3 py-2 text-center text-muted" style={{ fontSize: '0.74rem' }}>
                        Showing {(queue.data?.rows || []).length} of {queue.data.total}. Open a
                        record to work through the rest.
                      </div>
                    )}
                  </>
                </WidgetBoundary>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default ApprovalCenterPanel
