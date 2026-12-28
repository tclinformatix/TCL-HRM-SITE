'use client'

import { useCallback, useRef, useState } from 'react'
import { Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { exportFileName, exportVisualAsPdf, exportVisualAsPng } from '@/utils/exportVisual'

/**
 * A titled panel around a chart, with PNG / PDF download.
 *
 * Wrapping rather than bolting a button onto each chart keeps one capture path
 * for all of them: the ref marks exactly what gets rasterised, so the export is
 * the panel a reader sees — title, legend and footnote included — not a bare
 * plot area that means nothing once it is out of the page.
 *
 * @param {string} title     - panel heading; also the exported file's name and PDF header
 * @param {string} [scope]   - prefixed to the filename (a project code, usually)
 * @param {string} [apexId]  - ApexCharts `chart.id`, when the body is an Apex chart
 * @param {ReactNode} [actions] - controls shown beside the download menu
 */
const ChartPanel = ({ title, subtitle, scope, apexId, actions, bordered = true, className = '', children }) => {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)

  const run = useCallback(async (kind) => {
    if (!ref.current) return
    setBusy(true)
    try {
      const name = exportFileName(title, scope)
      if (kind === 'png') await exportVisualAsPng(ref.current, name, apexId)
      else await exportVisualAsPdf(ref.current, name, apexId, { title: [scope, title].filter(Boolean).join(' · ') })
      showToast(kind === 'pdf' ? 'PDF opened in a new tab.' : `Downloaded ${name}.${kind}`, 'success')
    } catch (err) {
      showToast(err?.message || `Could not export the ${kind.toUpperCase()}.`, 'danger')
    } finally {
      setBusy(false)
    }
  }, [title, scope, apexId])

  return (
    <div ref={ref} className={`${bordered ? 'border rounded-3' : ''} px-3 py-2 ${className}`}
      style={bordered ? { backgroundColor: 'var(--bs-body-bg)' } : undefined}>
      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="text-muted text-uppercase fw-semibold"
            style={{ fontSize: '0.62rem', letterSpacing: '0.07em' }}>
            {title}
          </div>
          {subtitle && <div className="text-muted" style={{ fontSize: '0.7rem' }}>{subtitle}</div>}
        </div>
        <div className="d-flex align-items-center gap-1 flex-shrink-0" data-export-hide>
          {actions}
          <Dropdown align="end">
            <Dropdown.Toggle size="sm" variant="link"
              className="p-0 text-muted text-decoration-none border-0 shadow-none"
              disabled={busy} title="Download this chart">
              <IconifyIcon icon={busy ? 'solar:hourglass-broken' : 'solar:download-minimalistic-broken'}
                style={{ fontSize: '1rem' }} />
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Item onClick={() => run('png')}>
                <IconifyIcon icon="solar:gallery-broken" className="me-2" />PNG image
              </Dropdown.Item>
              <Dropdown.Item onClick={() => run('pdf')}>
                <IconifyIcon icon="solar:file-text-broken" className="me-2" />PDF document
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </div>
      {children}
    </div>
  )
}

export default ChartPanel
