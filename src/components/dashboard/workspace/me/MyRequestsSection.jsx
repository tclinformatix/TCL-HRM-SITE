'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import { safeHref } from '@/utils/safeNavigation'

/**
 * What I am waiting on — the mirror of the Approval Center.
 *
 * That panel is "what is blocked on me"; this is "what is blocked on somebody
 * else". Between them an employee can see both ends of every request they are
 * part of, which before either existed meant opening four modules to find out
 * whether a leave request had been looked at.
 *
 * Every row deep-links to the record. That is worth saying because until this
 * change none of them did: the three links this panel emitted
 * (`/leave-management/leave-request`, `/payroll/employee-loan`,
 * `/payroll/salary-advance`) were routes that do not exist, so the Open button
 * on every row 404'd.
 */

const KIND_META = {
  leave_request: { icon: 'solar:suitcase-tag-broken', variant: 'info' },
  attendance_regularization: { icon: 'solar:clock-square-broken', variant: 'warning' },
  employee_loan: { icon: 'solar:hand-money-broken', variant: 'primary' },
  salary_advance: { icon: 'solar:banknote-2-broken', variant: 'secondary' },
}

const metaFor = (kind) => KIND_META[kind] || { icon: 'solar:document-broken', variant: 'secondary' }

/** Rows per page. The list ran to twenty and swallowed the column it sits in. */
const PAGE_SIZE = 5

const RequestRow = ({ row }) => {
  const meta = metaFor(row.kind)
  return (
    <div className="d-flex align-items-center gap-3 px-3 py-2 border-bottom">
      <div
        className="d-flex align-items-center justify-content-center flex-shrink-0 rounded-3"
        style={{
          width: 32,
          height: 32,
          background: `rgba(var(--bs-${meta.variant}-rgb), 0.12)`,
        }}>
        <IconifyIcon icon={meta.icon} className={`text-${meta.variant}`} style={{ width: 16, height: 16 }} />
      </div>
      <div className="min-w-0 flex-grow-1">
        <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>{row.title}</div>
        <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
          {[row.label, row.subtitle].filter(Boolean).join(' · ')}
        </div>
      </div>
      <Badge bg="warning-subtle" text="warning-emphasis" className="flex-shrink-0"
             style={{ fontSize: '0.66rem' }}>
        {row.state}
      </Badge>
      <Link
        href={safeHref(row.deep_link)}
        className="btn btn-sm btn-outline-secondary flex-shrink-0 d-inline-flex align-items-center justify-content-center"
        style={{ width: '30px', height: '30px', padding: 0 }}
        title="Open">
        <IconifyIcon icon="solar:arrow-right-linear" style={{ fontSize: '16px' }} />
      </Link>
    </div>
  )
}

const MyRequestsSection = ({ widget, filters }) => {
  const [kindFilter, setKindFilter] = useState('')
  const [page, setPage] = useState(0)

  const queryParams = useMemo(() => {
    const out = {};
    if (filters?.company) out.company = filters.company;
    if (filters?.location) out.location = filters.location;
    if (filters?.department) out.department = filters.department;
    const dateFrom = filters?.date_from ?? filters?.date_range?.from;
    const dateTo = filters?.date_to ?? filters?.date_range?.to;
    if (dateFrom) out.date_from = dateFrom;
    if (dateTo) out.date_to = dateTo;
    return out;
  }, [
    filters?.company,
    filters?.location,
    filters?.department,
    filters?.date_from,
    filters?.date_to,
    filters?.date_range?.from,
    filters?.date_range?.to,
  ]);

  const { data, status, error, isRefreshing, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/requests/',
    params: queryParams,
    refreshSeconds: widget?.refresh_seconds || 120,
    refreshOnFocus: true,
  })

  // Newest first. The provider already sorts by submission date descending;
  // sorting again here keeps that true even if a source is added that does not,
  // and makes the guarantee visible where the list is rendered.
  const rows = useMemo(
    () => [...(data?.rows || [])].sort(
      (a, b) => String(b.submitted_at || '').localeCompare(String(a.submitted_at || '')),
    ),
    [data],
  )

  const kinds = useMemo(() => {
    const counts = {}
    rows.forEach((row) => { counts[row.kind] = (counts[row.kind] || 0) + 1 })
    return Object.entries(counts).map(([kind, count]) => ({
      kind,
      count,
      label: rows.find((row) => row.kind === kind)?.label || kind,
      ...metaFor(kind),
    }))
  }, [rows])

  const filtered = kindFilter ? rows.filter((row) => row.kind === kindFilter) : rows
  const pageCount = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1)
  const visible = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  // Changing the filter, or a submission clearing a row, can leave you on a page
  // that no longer exists -- which renders as an empty list over a pager saying
  // there are twenty items.
  useEffect(() => {
    if (page > pageCount - 1) setPage(0)
  }, [page, pageCount])

  return (
    <Card className="mb-3 h-100">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:posts-carousel-vertical-bold" className="text-primary fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.88rem' }}>Waiting on someone else</span>
          {data?.total > 0 && <Badge bg="primary" style={{ fontSize: '0.64rem' }}>{data.total}</Badge>}
          {isRefreshing && (
            <span className="spinner-border spinner-border-sm text-muted ms-auto"
                  style={{ width: 12, height: 12 }} />
          )}
        </div>

        {kinds.length > 1 && (
          <div className="d-flex flex-wrap gap-1 px-3 py-2 border-bottom">
            {kinds.map((entry) => (
              <button
                key={entry.kind}
                type="button"
                aria-pressed={kindFilter === entry.kind}
                onClick={() => {
                  setKindFilter((current) => (current === entry.kind ? '' : entry.kind))
                  setPage(0)
                }}
                className={`btn btn-sm d-inline-flex align-items-center gap-1 ${
                  kindFilter === entry.kind ? `btn-${entry.variant}` : `btn-outline-${entry.variant}`
                }`}
                style={{ fontSize: '0.7rem' }}>
                <IconifyIcon icon={entry.icon} style={{ width: 13, height: 13 }} />
                {entry.label}
                <span className="fw-bold">{entry.count}</span>
              </button>
            ))}
          </div>
        )}

        <WidgetBoundary
          bare
          minHeight={140}
          status={status}
          error={error}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage="Nothing outstanding"
          emptyHint="Leave, regularization, loan and advance requests you submit appear here until they are decided."
          onRetry={refetch}>
          <>
            <div>
              {visible.map((row) => (
                <RequestRow key={`${row.kind}-${row.record_id}`} row={row} />
              ))}
            </div>
            {filtered.length > PAGE_SIZE && (
              <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2">
                <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)}
                  {' of '}{filtered.length}
                </span>
                <div className="d-flex align-items-center gap-1">
                  <AppButton
                    variant="soft-secondary"
                    icon="solar:alt-arrow-left-linear"
                    disabled={page === 0}
                    onClick={() => setPage((current) => Math.max(current - 1, 0))}>
                    Newer
                  </AppButton>
                  <AppButton
                    variant="soft-secondary"
                    icon="solar:alt-arrow-right-linear"
                    disabled={page >= pageCount - 1}
                    onClick={() => setPage((current) => Math.min(current + 1, pageCount - 1))}>
                    Older
                  </AppButton>
                </div>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default MyRequestsSection
