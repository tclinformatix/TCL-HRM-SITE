'use client'

import { useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AlertsPanel from '@/components/dashboard/AlertsPanel'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'

/**
 * The records that will break payroll, attendance or a report later.
 *
 * Presented as counted chips over the reasons, rather than as a flat list, so
 * the size of each problem is visible before its description. Every `why` string
 * comes from the provider — they explain the CONSEQUENCE rather than restating
 * the field name ("Attendance cannot be scored: these people have no owed
 * days"), and that is the part that gets a gap fixed.
 *
 * A reporting-line cycle is called out separately and in red because it is not a
 * gap, it is a loop: an approval routed through it never reaches anybody, and
 * the count alone does not convey that.
 */

const CHIP_ICONS = {
  no_work_schedule: 'solar:calendar-mark-broken',
  no_working_location: 'solar:map-point-broken',
  no_department: 'solar:buildings-2-broken',
}

const iconFor = (key) => CHIP_ICONS[key] || 'solar:document-text-broken'

const DataQualityBand = ({ dataQuality, filters, widget }) => {
  const { value: data } = useLastGood(dataQuality.data)

  const issues = useMemo(() => data?.issues || [], [data])
  const integrity = data?.integrity || {}

  const chips = useMemo(
    () => issues.slice(0, 6).map((issue) => ({
      key: issue.key,
      icon: iconFor(issue.key),
      label: issue.label,
      value: issue.count,
      // Amber, not red. These are gaps to fill, and colouring every one of them
      // as an emergency is how a real emergency stops standing out.
      variant: 'warning',
      href: issue.action,
      title: issue.why,
    })),
    [issues],
  )

  const rows = useMemo(
    () => issues.slice(0, 8).map((issue) => ({
      key: issue.key,
      title: issue.label,
      subtitle: issue.why,
      badge: `${issue.count}`,
      badgeVariant: 'warning',
      href: issue.action,
    })),
    [issues],
  )

  const status = dataQuality.status === 'loading' && data ? 'ready' : dataQuality.status
  const clean = status === 'ready' && !issues.length && !integrity.cycles

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:shield-warning-broken" className="text-warning fs-18" />
          <span className="fw-semibold" style={{ fontSize: '0.85rem' }}>Records needing attention</span>
          <span className="text-muted d-none d-sm-inline" style={{ fontSize: '0.68rem' }}>
            {data ? `${data.population} employees checked` : ''}
          </span>
          <div className="ms-auto">
            <WidgetExports widget={widget} filters={filters} />
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={200}
          status={status}
          error={dataQuality.error}
          isEmpty={clean}
          emptyMessage="Nothing outstanding"
          emptyHint="Missing profiles, schedules and broken reporting lines appear here."
          onRetry={dataQuality.refetch}>
          <div className="p-2">
            <AlertsPanel
              title=""
              icon="solar:clipboard-list-broken"
              iconVariant="warning"
              chips={chips}
              rows={rows}
              rowsLabel="What to fix first"
              emptyText="Nothing outstanding."
              note={
                integrity.checked && (integrity.cycles > 0 || integrity.without_reporting_line > 0) ? (
                  <span style={{ fontSize: '0.72rem' }}>
                    Reporting lines: {integrity.without_reporting_line} employee(s) with no line
                    {integrity.cycles > 0 && (
                      <span className="text-danger fw-semibold">
                        {` · ${integrity.cycles} cycle(s) — an approval routed through one never reaches anybody.`}
                      </span>
                    )}
                  </span>
                ) : null
              }
            />
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default DataQualityBand
