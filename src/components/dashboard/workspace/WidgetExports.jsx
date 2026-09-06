'use client'

import { useState } from 'react'
import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL'
import { createReportApi } from '@/utils/reportApi'
import { openPdfPreview } from '@/utils/openPdfPreview'

/**
 * The download button for a widget, driven entirely by the manifest.
 *
 * The dashboard generates no files. Every entry here is an existing
 * `report_engine` report: the backend re-resolves company and location scope
 * from the same helpers the widget's provider used, and enforces its own
 * `<domain>-reports x export` permission -- which is why an export a user may
 * not run never reaches the client at all. `serialize()` drops it from the
 * manifest, so this component renders nothing rather than a button that 403s.
 *
 * ## The bit worth reading
 *
 * `param_map` translates the tab's filters into the report's own parameter
 * names, and `dropped_filters` names the ones the report cannot accept. The
 * payroll reports are the reason this matters: they resolve their population
 * from a pay period and take no location or department parameter at all, so a
 * location-filtered reader clicking Export gets the whole company. That is not
 * a bug to hide -- it is a genuine difference between the chart and the
 * download, and it is stated on the menu item before the click rather than
 * discovered three pages into the PDF.
 */

const FORMAT_LABEL = { pdf: 'PDF', excel: 'Excel' }
const FORMAT_ICON = { pdf: 'solar:file-text-broken', excel: 'solar:file-download-broken' }

/**
 * Filter names as the reader sees them, not as the wire spells them.
 *
 * `dropped_filters` carries the manifest's vocabulary, so the warning read
 * "Ignores your date_range filter" — a parameter name in a sentence addressed to
 * an HR officer. Exported so the consolidated Reports menu says the same words
 * about the same report.
 */
export const FILTER_LABEL = {
  date_range: 'period',
  company: 'company',
  location: 'location',
  department: 'department',
  granularity: 'granularity',
  pay_period: 'pay period',
  project: 'project',
  warehouse: 'warehouse',
  category: 'category',
  status: 'status',
}

export const filterLabel = (name) => FILTER_LABEL[name] || String(name).replace(/_/g, ' ')

/** Split '/api/x/reports/slug/' into the base path and slug `createReportApi` wants. */
const splitPath = (path) => {
  const trimmed = String(path || '').replace(/\/+$/, '')
  const cut = trimmed.lastIndexOf('/')
  return { basePath: trimmed.slice(0, cut), slug: trimmed.slice(cut + 1) }
}

const isSet = (value) => value !== undefined && value !== null && value !== ''

/**
 * Dashboard filters -> the report's parameter names, per the manifest's map.
 *
 * A mapped name may be an ARRAY, for a control that expands into several report
 * parameters; its filter value is then `{ from, to }` and the two are paired
 * positionally. `date_range` is the case. Before this existed, a tab's chosen
 * period had no entry in the map at all, so it was dropped here and the report
 * silently answered for its own default window -- a 90-day commitment report
 * downloading from under a 6-month chart, neither of them saying so.
 */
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

const WidgetExports = ({ widget, filters, size = 'sm' }) => {
  const [busy, setBusy] = useState(null)
  const [failure, setFailure] = useState(null)

  const exports = widget?.actions?.exports || []
  if (!exports.length) return null

  // `dropped_filters` is what the report cannot accept; this is the subset the
  // user has actually set. Warning about a filter nobody applied is noise, and
  // noise is how a real warning stops being read.
  const ignored = (entry) =>
    (entry.dropped_filters || []).filter((name) => {
      const value = filters?.[name]
      // A range is set when either end is; `Boolean({})` is true for an empty
      // one and would warn about a filter the user never touched.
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
        // Through the Next proxy, so the tab has a real URL and the viewer's
        // own Download button saves the backend's filename.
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
        <Dropdown.Toggle variant="outline-secondary" size={size} className="d-flex align-items-center gap-1">
          {busy ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:download-minimalistic-broken" />}
          <span style={{ fontSize: '0.76rem' }}>Export</span>
        </Dropdown.Toggle>
        <Dropdown.Menu style={{ minWidth: 260 }}>
          {exports.map((entry) => (
            <div key={entry.path}>
              <Dropdown.Header style={{ fontSize: '0.72rem' }}>
                {entry.label}
                {/* Said before the click, not after. */}
                {ignored(entry).length > 0 && (
                  <div className="text-warning-emphasis fw-normal mt-1" style={{ fontSize: '0.68rem' }}>
                    Ignores your {ignored(entry).map(filterLabel).join(' and ')} filter
                    {ignored(entry).length > 1 ? 's' : ''} and covers the whole company
                  </div>
                )}
              </Dropdown.Header>
              {(entry.formats || []).map((format) => (
                <Dropdown.Item
                  key={format}
                  onClick={() => run(entry, format)}
                  disabled={busy === `${entry.path}:${format}`}
                  className="d-flex align-items-center gap-2"
                  style={{ fontSize: '0.78rem' }}>
                  <IconifyIcon icon={FORMAT_ICON[format] || 'solar:file-broken'} className="text-muted" />
                  {FORMAT_LABEL[format] || format}
                </Dropdown.Item>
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

export default WidgetExports
