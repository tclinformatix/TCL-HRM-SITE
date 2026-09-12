'use client'

import { useMemo } from 'react'
import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import {
  FORMAT_ICON,
  FORMAT_LABEL,
  ignoredFilters,
  useReportDownload,
} from '../reportDownload'
import { filterLabel } from '../WidgetExports'

/**
 * Every payroll report this page can hand you, in one menu.
 *
 * ## It creates no report, and changes no permission
 *
 * Both facts are the point. Every entry is an existing `report_engine` report from
 * `service_payroll/reports/catalogue/registry.py` — nothing new was written for
 * this dashboard. And `Export.serialize` on the backend already dropped every
 * report whose `payroll-reports:export` the caller does not hold, before the
 * manifest was sent, so a report absent from this menu is one the server declined
 * to offer rather than one this component decided to hide. A reader without the
 * export grant sees no button at all: `total` is zero and this returns `null`,
 * rather than rendering a disabled control that advertises a feature by name.
 *
 * ## Period reports and run reports are separated, deliberately
 *
 * Most payroll reports resolve their population from a pay period, and those are
 * listed here. Two — the payroll register and the payroll comparison — resolve it
 * from a payroll RUN, and a period-level menu has no single run to name: offering
 * them here would produce a guaranteed 400 on click. They are offered instead
 * where a run id actually exists, on a disbursement row and beside a resolved
 * comparison, and this menu says where they are rather than pretending they do not
 * exist.
 *
 * ## The filters it cannot honour are stated before the click
 *
 * The payroll reports take a company and a pay period and accept no location or
 * department parameter at all, so a location-filtered reader downloads the whole
 * company. That is a real difference between the screen and the file, and
 * `dropped_filters` carries it through so it is read on the menu item rather than
 * discovered three pages into a PDF.
 */

/** Report path -> the group it reads best under. Derived from the URL, not guessed. */
const groupOf = (path) => {
  if (path.includes('payroll-disbursement') || path.includes('bank-advice')) return 'Money out'
  if (path.includes('payroll-tax') || path.includes('payroll-deduction')) return 'Deductions'
  return 'The period'
}

const GROUP_ORDER = ['The period', 'Deductions', 'Money out']

/** Reports that need a `payroll_run_id`, and where this page offers them instead. */
const RUN_LEVEL = {
  'payroll-register': 'a run row under Disbursement',
  'payroll-comparison': 'the period comparison, when each side is a single run',
}

const runLevelOf = (path) =>
  Object.entries(RUN_LEVEL).find(([slug]) => path.includes(slug))?.[1] || null

const PayrollReportsMenu = ({ tab, filters }) => {
  const { run, busy, failure } = useReportDownload()

  const { groups, elsewhere, total } = useMemo(() => {
    const seen = new Map()
    ;(tab?.widgets || []).forEach((widget) => {
      (widget.actions?.exports || []).forEach((entry) => {
        // First occurrence wins. The disbursement report is offered by two
        // widgets with the same param map, so the duplicate carries no extra
        // information — only extra menu height.
        if (!seen.has(entry.path)) seen.set(entry.path, entry)
      })
    })

    const periodLevel = []
    const runLevel = []
    seen.forEach((entry) => {
      const where = runLevelOf(entry.path)
      if (where) runLevel.push({ ...entry, where })
      else periodLevel.push(entry)
    })

    const byGroup = new Map()
    periodLevel.forEach((entry) => {
      const group = groupOf(entry.path)
      if (!byGroup.has(group)) byGroup.set(group, [])
      byGroup.get(group).push(entry)
    })

    return {
      groups: GROUP_ORDER
        .filter((group) => byGroup.has(group))
        .map((group) => ({
          group,
          entries: byGroup.get(group).sort((a, b) => a.label.localeCompare(b.label)),
        })),
      elsewhere: runLevel.sort((a, b) => a.label.localeCompare(b.label)),
      total: periodLevel.length,
    }
  }, [tab])

  // No period-level reports means the caller holds no `payroll-reports:export`
  // grant. A disabled button would tell them a feature exists that they cannot
  // use, and name it for them.
  if (!total) return null

  return (
    <div className="d-flex flex-column align-items-start align-items-xxl-end">
      <Dropdown align="end">
        <Dropdown.Toggle variant="outline-secondary" size="sm"
                         className="d-flex align-items-center gap-1">
          {busy
            ? <Spinner animation="border" size="sm" />
            : <IconifyIcon icon="solar:document-add-broken" />}
          <span style={{ fontSize: '0.76rem' }}>Reports</span>
          <span className="badge bg-secondary-subtle text-secondary-emphasis"
                style={{ fontSize: '0.6rem' }}>
            {total}
          </span>
        </Dropdown.Toggle>

        <Dropdown.Menu style={{ minWidth: 320, maxWidth: 'min(360px, 92vw)', maxHeight: 460, overflowY: 'auto' }}>
          <div className="px-3 pt-2 pb-1 text-muted" style={{ fontSize: '0.68rem' }}>
            Generated by the payroll reporting service for the company and pay
            period this page is showing.
          </div>

          {groups.map(({ group, entries }) => (
            <div key={group}>
              <Dropdown.Divider />
              <div className="px-3 py-1 fw-semibold text-uppercase text-muted"
                   style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}>
                {group}
              </div>
              {entries.map((entry) => (
                <div key={entry.path} className="px-3 py-1">
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="fw-semibold text-truncate" style={{ fontSize: '0.78rem' }}>
                      {entry.label}
                    </span>
                    <span className="d-flex align-items-center gap-1 flex-shrink-0">
                      {(entry.formats || []).map((format) => (
                        <button
                          key={format}
                          type="button"
                          className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1 py-0 px-2"
                          disabled={busy === `${entry.path}:${format}`}
                          style={{ fontSize: '0.7rem' }}
                          onClick={() => run(entry, format, filters)}>
                          <IconifyIcon icon={FORMAT_ICON[format] || 'solar:file-broken'} />
                          {FORMAT_LABEL[format] || format}
                        </button>
                      ))}
                    </span>
                  </div>
                  {/* Said before the click, not discovered in the PDF. */}
                  {ignoredFilters(entry, filters).length > 0 && (
                    <div className="text-warning-emphasis" style={{ fontSize: '0.66rem' }}>
                      Ignores your {ignoredFilters(entry, filters).map(filterLabel).join(' and ')} filter
                      {ignoredFilters(entry, filters).length > 1 ? 's' : ''} and covers the whole company
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}

          {/* Named rather than hidden. A reader who knows the payroll register
              exists and cannot find it here would reasonably conclude they have
              lost the permission for it. */}
          {elsewhere.length > 0 && (
            <>
              <Dropdown.Divider />
              <div className="px-3 py-1 text-muted" style={{ fontSize: '0.66rem', lineHeight: 1.5 }}>
                {elsewhere.map((entry) => (
                  <div key={entry.path}>
                    <span className="fw-semibold">{entry.label}</span> needs one payroll
                    run, so it is downloaded from {entry.where}.
                  </div>
                ))}
              </div>
            </>
          )}
        </Dropdown.Menu>
      </Dropdown>
      {failure && (
        <span className="text-danger mt-1" style={{ fontSize: '0.68rem' }}>{failure}</span>
      )}
    </div>
  )
}

export default PayrollReportsMenu
