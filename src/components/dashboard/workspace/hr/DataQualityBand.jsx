'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { EMPLOYEE_HIERARCHY } from './hrLinks'

/**
 * The records that will break payroll, attendance or a report later.
 *
 * ## Why this was redesigned, and what the old one got wrong
 *
 * It was a row of counted chips over a flat list, ordered by COUNT. On this
 * deployment that put "Missing emergency contact details — 338" at the top and
 * buried "No salary structure — 3" at the bottom, which is precisely backwards:
 * 338 people with no emergency contact breaks nothing today, and three people
 * with no salary structure do not get paid this month. Sorting a to-do list by
 * how many rows it touches optimises for the wrong thing.
 *
 * So the backend now ships a `severity` with every check and the list is grouped
 * by it, worst first:
 *
 *   * **Stops payroll or attendance** — no work schedule, no salary structure.
 *     Something will not run at all for these people.
 *   * **Makes the numbers wrong** — no working location, no department. They
 *     are counted, and placed wrongly in every breakdown on this page.
 *   * **Incomplete records** — the profile sections. Nothing breaks today.
 *
 * ## The bar on each row
 *
 * Each row carries a hairline bar of `count / population`, so "100" against a
 * workforce of 347 and "100" against a workforce of 4,000 stop looking like the
 * same problem. It is the cheapest possible chart and it is the one thing a
 * bare number cannot say.
 *
 * ## The scorecard
 *
 * `checks_clean of checks_run` is reported because a panel that only ever lists
 * failures cannot distinguish a check that passed from a check nobody ran. That
 * distinction is the whole value of a data-quality panel: "nothing here" has to
 * mean "we looked".
 *
 * ## One number that is deliberately not a percentage
 *
 * These counts OVERLAP -- one employee missing three profile sections is counted
 * in three rows -- so there is no honest "records are 82% complete" to print,
 * and the footer says so rather than leaving a reader to add the rows up.
 */

const SEVERITY_META = {
  blocker: {
    icon: 'solar:shield-cross-broken',
    variant: 'danger',
    color: '#ef4444',
  },
  risk: {
    icon: 'solar:danger-triangle-broken',
    variant: 'warning',
    color: '#f59e0b',
  },
  gap: {
    icon: 'solar:document-add-broken',
    variant: 'secondary',
    color: '#94a3b8',
  },
}

const metaFor = (key) => SEVERITY_META[key] || SEVERITY_META.gap

const IssueRow = ({ issue, population }) => {
  const meta = metaFor(issue.severity)
  const share = population ? Math.min((issue.count / population) * 100, 100) : 0

  return (
    <Link
      href={issue.action || '#'}
      className="d-block text-decoration-none text-body px-3 py-2 border-bottom dq-row"
      title={issue.why}>
      <div className="d-flex align-items-center gap-2">
        <span className="fw-semibold text-truncate flex-grow-1" style={{ fontSize: '0.79rem' }}>
          {issue.label}
        </span>
        <span className={`fw-bold text-${meta.variant}-emphasis flex-shrink-0`}
              style={{ fontSize: '0.86rem' }}>
          {fmtInt(issue.count)}
        </span>
        <IconifyIcon icon="solar:alt-arrow-right-linear"
                     className="text-muted flex-shrink-0" style={{ width: 13, height: 13 }} />
      </div>

      {/* The hairline. `count / population`, so a hundred out of three hundred
          and a hundred out of four thousand stop reading the same. */}
      <div className="mt-1 rounded-pill overflow-hidden"
           style={{ height: 3, background: 'rgba(var(--bs-secondary-rgb), 0.15)' }}>
        <div style={{
          width: `${Math.max(share, 1.5)}%`,
          height: '100%',
          background: meta.color,
          transition: 'width 0.3s ease',
        }} />
      </div>

      <div className="text-muted text-truncate mt-1" style={{ fontSize: '0.66rem' }}>
        {share >= 1 ? `${share.toFixed(0)}% of the workforce · ` : ''}{issue.why}
      </div>
    </Link>
  )
}

const SeverityHeading = ({ severity }) => {
  const meta = metaFor(severity.key)
  return (
    <div className="d-flex align-items-center gap-2 px-3 pt-2 pb-1">
      <IconifyIcon icon={meta.icon} className={`text-${meta.variant}`}
                   style={{ width: 14, height: 14 }} />
      <span className="fw-semibold text-uppercase text-body-secondary"
            style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
        {severity.label}
      </span>
      <span className="text-muted ms-auto" style={{ fontSize: '0.64rem' }}>
        {fmtInt(severity.records)} to fix
      </span>
    </div>
  )
}

const DataQualityBand = ({ dataQuality, filters, widget }) => {
  const { value: data } = useLastGood(dataQuality.data)

  const issues = useMemo(() => data?.issues || [], [data])
  const integrity = data?.integrity || {}
  const population = data?.population || 0

  // Grouped in the backend's own severity order, and a group with nothing
  // failing is dropped rather than drawn as an empty heading.
  const groups = useMemo(() => (data?.severities || [])
    .map((severity) => ({
      ...severity,
      rows: issues.filter((issue) => issue.severity === severity.key),
    }))
    .filter((group) => group.rows.length), [data, issues])

  const clean = data?.checks_clean ?? 0
  const total = data?.checks_run ?? 0
  const failing = Math.max(total - clean, 0)

  const status = dataQuality.status === 'loading' && data ? 'ready' : dataQuality.status
  const allClear = status === 'ready' && !issues.length && !integrity.cycles

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Records needing attention</span>
          <div className="ms-auto">
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={200}
          status={status}
          error={dataQuality.error}
          isEmpty={allClear}
          emptyMessage="Every check is clean"
          emptyHint="Missing schedules, salary structures, profiles and broken reporting lines appear here."
          onRetry={dataQuality.refetch}>
          <div className="d-flex flex-column flex-grow-1">
            {/* The scorecard. Checks, not records -- the counts below overlap,
                so a percentage of "complete records" would be a number nobody
                could reproduce. */}
            <div className="d-flex align-items-center gap-3 px-3 py-2 border-bottom">
              <div className="d-flex align-items-baseline gap-1">
                <span className={`fw-bold text-${failing ? 'warning' : 'success'}-emphasis`}
                      style={{ fontSize: '1.35rem', lineHeight: 1 }}>
                  {clean}
                </span>
                <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                  / {total} checks clean
                </span>
              </div>
              <div className="d-flex align-items-center gap-1 ms-auto flex-wrap justify-content-end">
                {(data?.severities || []).map((severity) => {
                  const meta = metaFor(severity.key)
                  return (
                    <Badge
                      key={severity.key}
                      bg={severity.failing ? `${meta.variant}-subtle` : 'light'}
                      text={severity.failing ? `${meta.variant}-emphasis` : 'muted'}
                      title={severity.blurb}
                      className="d-inline-flex align-items-center gap-1 border"
                      style={{ fontSize: '0.62rem' }}>
                      <IconifyIcon icon={meta.icon} style={{ width: 11, height: 11 }} />
                      {severity.failing}
                    </Badge>
                  )
                })}
              </div>
            </div>

            <div className="flex-grow-1" style={{ maxHeight: 340, overflowY: 'auto' }}>
              {groups.map((group) => (
                <div key={group.key}>
                  <SeverityHeading severity={group} />
                  {group.rows.map((issue) => (
                    <IssueRow key={issue.key} issue={issue} population={population} />
                  ))}
                </div>
              ))}

              {/* A cycle is not a gap, it is a loop: an approval routed through
                  one never reaches anybody, and no count conveys that. */}
              {integrity.checked && (integrity.cycles > 0 || integrity.without_reporting_line > 0) && (
                <Link href={EMPLOYEE_HIERARCHY}
                      className="d-block text-decoration-none text-body px-3 py-2 border-top dq-row">
                  <div className="d-flex align-items-center gap-2">
                    <IconifyIcon
                      icon={integrity.cycles ? 'solar:refresh-circle-broken' : 'solar:hierarchy-square-broken'}
                      className={integrity.cycles ? 'text-danger' : 'text-primary'}
                      style={{ width: 14, height: 14 }}
                    />
                    <span className="fw-semibold text-truncate flex-grow-1" style={{ fontSize: '0.79rem' }}>
                      Reporting lines
                    </span>
                    <span className="fw-bold flex-shrink-0" style={{ fontSize: '0.86rem' }}>
                      {fmtInt(integrity.without_reporting_line)}
                    </span>
                  </div>
                  <div className="text-muted mt-1" style={{ fontSize: '0.66rem' }}>
                    employee(s) with no line
                    {integrity.cycles > 0 && (
                      <span className="text-danger fw-semibold">
                        {` · ${integrity.cycles} cycle(s) — an approval routed through one never reaches anybody`}
                      </span>
                    )}
                  </div>
                </Link>
              )}
            </div>

            <div className="px-3 py-2 border-top text-muted" style={{ fontSize: '0.64rem' }}>
              {population ? `${fmtInt(population)} employees checked · ` : ''}
              {data?.counts_are || 'records to fix; one employee can appear in several rows'}.
            </div>
          </div>
        </WidgetBoundary>
      </CardBody>

      <style jsx global>{`
        .dq-row {
          transition: background-color 0.15s ease;
        }
        .dq-row:hover {
          background-color: rgba(var(--bs-primary-rgb), 0.05);
        }
      `}</style>
    </Card>
  )
}

export default DataQualityBand
