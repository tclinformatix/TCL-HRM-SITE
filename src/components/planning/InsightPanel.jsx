'use client'

import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * InsightPanel — banner/list of AI early-warnings on a screen (frontend doc `00 §7`, README §7).
 * SHELL implementation for Tier 1: renders an empty/quiet state until Tier 4 supplies
 * `ai/insights`. When `insights` are passed it lists them with ack/dismiss/action callbacks.
 * Degrades gracefully — render it anywhere; it stays out of the way when there's nothing to show.
 *
 * @param {Array} [insights]   - [{ id, severity, title, message, link }]
 * @param {boolean} [loading]
 * @param {string} [emptyText]
 * @param {function} [onAck]
 * @param {function} [onDismiss]
 * @param {boolean} [hideWhenEmpty] - render nothing at all when there are no insights
 */
const SEVERITY = {
  high: {
 variant: 'danger',
icon: 'solar:danger-triangle-broken' 
},
  critical: {
 variant: 'danger',
icon: 'solar:danger-triangle-broken' 
},
  medium: {
 variant: 'warning',
icon: 'solar:bell-broken' 
},
  low: {
 variant: 'info',
icon: 'solar:info-circle-broken' 
},
}

const InsightPanel = ({
  insights = [],
  loading = false,
  emptyText = 'No AI early-warnings. Insights appear here once the AI engine is enabled.',
  onAck,
  onDismiss,
  hideWhenEmpty = false,
  title = 'AI Early-Warnings',
}) => {
  if (hideWhenEmpty && !loading && insights.length === 0) return null

  return (
    <Card className="border border-info-subtle bg-info-subtle bg-opacity-10 mb-3">
      <CardBody className="p-2 px-3">
        <div className="d-flex align-items-center gap-2 mb-1">
          <IconifyIcon icon="solar:magic-stick-3-broken" className="text-info fs-16" />
          <span className="fw-semibold fs-13">{title}</span>
        </div>

        {loading ? (
          <div className="text-muted small">Checking for insights…</div>
        ) : insights.length === 0 ? (
          <div className="text-muted small d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:check-circle-broken" className="text-success" />
            {emptyText}
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {insights.map((ins) => {
              const cfg = SEVERITY[String(ins.severity || 'low').toLowerCase()] || SEVERITY.low
              return (
                <div
                  key={ins.id}
                  className={`d-flex align-items-start gap-2 border-start border-3 border-${cfg.variant} ps-2 py-1`}
                >
                  <IconifyIcon icon={cfg.icon} className={`text-${cfg.variant} fs-16 mt-1`} />
                  <div className="flex-grow-1">
                    <div className="fw-semibold fs-13">{ins.title}</div>
                    {ins.message && <div className="text-muted small">{ins.message}</div>}
                  </div>
                  <div className="d-flex gap-1">
                    {onAck && (
                      <button type="button" className="btn btn-sm btn-link p-0 text-muted" title="Acknowledge" onClick={() => onAck(ins)}>
                        <IconifyIcon icon="solar:check-read-broken" />
                      </button>
                    )}
                    {onDismiss && (
                      <button type="button" className="btn btn-sm btn-link p-0 text-muted" title="Dismiss" onClick={() => onDismiss(ins)}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default InsightPanel
