'use client'

import { useMemo, useState } from 'react'
import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { filterLabel } from '../WidgetExports'

/**
 * Every report this page can hand you, in one menu.
 *
 * The eleven workforce reports were reachable only by opening six different
 * widget headers and finding the Export dropdown on each — so in practice
 * nobody found the ones that were not on the widget they happened to be looking
 * at. This flattens `tab.widgets[].actions.exports` into one list, de-duplicated
 * by path, because several widgets legitimately offer the same report.
 *
 * ## It changes no permission, and generates no file
 *
 * Both facts are the point. `Export.serialize` on the backend already dropped
 * every report whose `<domain>-reports:export` the caller does not hold, before
 * the manifest was sent — so a report absent from this menu is one the server
 * declined to offer, not one this component decided to hide. And every entry
 * points at an existing `report_engine` report that re-resolves company and
 * location scope from the same helpers the widgets used, so a download cannot
 * cover a wider population than the chart it was offered beside.
 *
 * `dropped_filters` is carried through and stated BEFORE the click: the payroll
 * and balance reports genuinely ignore some of this page's filters, and that is
 * a real difference between the screen and the file rather than something to
 * paper over.
 */

const FORMAT_LABEL = { pdf: 'PDF', excel: 'Excel' }
const FORMAT_ICON = { pdf: 'solar:file-text-broken', excel: 'solar:file-download-broken' }

/** Report path -> the group it reads best under. Derived from the URL, not guessed. */
const groupOf = (path) => {
  if (path.includes('/service_attendance/')) return 'Attendance'
  if (path.includes('/service_leave_management/')) return 'Leave'
  if (path.includes('/employee/')) return 'Employees'
  if (path.includes('/dashboard/reports/')) return 'Approvals'
  if (path.includes('/service_payroll/')) return 'Payroll'
  return 'Other'
}

const GROUP_ORDER = ['Employees', 'Attendance', 'Leave', 'Approvals', 'Payroll', 'Other']

const splitPath = (path) => {
  const trimmed = String(path || '').replace(/\/+$/, '')
  const cut = trimmed.lastIndexOf('/')
  return { basePath: trimmed.slice(0, cut), slug: trimmed.slice(cut + 1) }
}

const isSet = (value) => value !== undefined && value !== null && value !== ''

/** Identical to `WidgetExports.mapParams`; a range expands into two parameters. */
const mapParams = (filters, paramMap) =>
  Object.entries(paramMap || {}).reduce((out, [dashboardName, reportName]) => {
    const value = filters?.[dashboardName]
    if (Array.isArray(reportName)) {
      const parts = [value?.from, value?.to]
      reportName.forEach((name, index) => {
        if (isSet(parts[index])) out[name] = parts[index]
      })
      return out
    }
    if (isSet(value)) out[reportName] = value
    return out
  }, {})

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const HRReportsMenu = ({ tab, filters }) => {
  const [busy, setBusy] = useState(null)
  const [failure, setFailure] = useState(null)

  const groups = useMemo(() => {
    const seen = new Map()
    ;(tab?.widgets || []).forEach((widget) => {
      (widget.actions?.exports || []).forEach((entry) => {
        // First occurrence wins. The same report is offered by more than one
        // widget with the same param map, so the duplicate carries no extra
        // information — only extra menu height.
        if (!seen.has(entry.path)) seen.set(entry.path, entry)
      })
    })

    const byGroup = new Map()
    seen.forEach((entry) => {
      const group = groupOf(entry.path)
      if (!byGroup.has(group)) byGroup.set(group, [])
      byGroup.get(group).push(entry)
    })

    return GROUP_ORDER
      .filter((group) => byGroup.has(group))
      .map((group) => ({
        group,
        entries: byGroup.get(group).sort((a, b) => a.label.localeCompare(b.label)),
      }))
  }, [tab])

  const total = groups.reduce((sum, group) => sum + group.entries.length, 0)

  // No reports at all means the caller holds no `*-reports:export` grant. A
  // disabled button would tell them a feature exists that they cannot use.
  if (!total) return null

  const ignored = (entry) =>
    (entry.dropped_filters || []).filter((name) => {
      const value = filters?.[name]
      if (value && typeof value === 'object') return isSet(value.from) || isSet(value.to)
      return Boolean(value)
    })

  const run = async (entry, format) => {
    const { basePath, slug } = splitPath(entry.path)
    const params = mapParams(filters, entry.param_map)
    const baseUrl = entry.service === 'erp' ? ERP_BASE_URL : BaseURL
    setFailure(null)
    setBusy(`${entry.path}:${format}`)
    try {
      if (format === 'pdf') {
        openPdfPreview({ path: `${entry.path}pdf/`, query: params })
      } else {
        const api = createReportApi(basePath, { baseUrl })
        const { blob, filename } = await api.downloadExcel(slug, params.company_id, {
          ...params, company_id: undefined,
        })
        saveBlob(blob, filename)
      }
    } catch (error) {
      setFailure(error?.message || 'The download could not be started.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="d-flex flex-column align-items-end">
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

        <Dropdown.Menu style={{ minWidth: 320, maxHeight: 460, overflowY: 'auto' }}>
          <div className="px-3 pt-2 pb-1 text-muted" style={{ fontSize: '0.68rem' }}>
            Generated by the reporting service, scoped to the same company,
            location and period as this page.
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
                          onClick={() => run(entry, format)}>
                          <IconifyIcon icon={FORMAT_ICON[format] || 'solar:file-broken'} />
                          {FORMAT_LABEL[format] || format}
                        </button>
                      ))}
                    </span>
                  </div>
                  {/* Said before the click, not discovered in the PDF. */}
                  {ignored(entry).length > 0 && (
                    <div className="text-warning-emphasis" style={{ fontSize: '0.66rem' }}>
                      Ignores your {ignored(entry).map(filterLabel).join(' and ')} filter
                      {ignored(entry).length > 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </Dropdown.Menu>
      </Dropdown>
      {failure && (
        <span className="text-danger mt-1" style={{ fontSize: '0.68rem' }}>{failure}</span>
      )}
    </div>
  )
}

export default HRReportsMenu
