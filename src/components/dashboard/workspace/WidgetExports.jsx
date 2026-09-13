'use client'

import { Dropdown, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import {
  FORMAT_ICON,
  FORMAT_LABEL,
  ignoredFilters,
  useReportDownload,
} from './reportDownload'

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

const WidgetExports = ({ widget, filters, size = 'sm' }) => {
  // Hooks before the early return: `exports.length` is data, not a render mode,
  // and branching above a hook is how a widget whose manifest arrives late
  // changes hook order between renders.
  const { run, busy, failure } = useReportDownload()

  const exports = widget?.actions?.exports || []
  if (!exports.length) return null

  const ignored = (entry) => ignoredFilters(entry, filters)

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
                  onClick={() => run(entry, format, filters)}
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
