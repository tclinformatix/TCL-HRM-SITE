'use client'

import { Card, CardBody, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme } from '../../warehouse-management/components/dashboard/dashboardHelpers'
import { fmtMoney, isMaterial, reconSeverity, SEVERITY_COPY } from './reconHelpers'

/**
 * ThreeWayBridge — the tie-out, drawn as it actually works:
 *
 *   Stock Ledger ──(A)──► Balance Cache ──(B)──► General Ledger
 *
 * The old report showed only two boxes and one gap, which could tell you the numbers
 * differed but never which side was wrong. Leg A is where silent value loss lands, so
 * it gets equal billing here.
 */

const Pillar = ({ title, subtitle, value, icon, accent, isDark, muted }) => (
  <div
    className="d-flex flex-column justify-content-center p-3 rounded-4 border text-center flex-fill"
    style={{ background: isDark ? `${accent}14` : `${accent}0A`, minWidth: 200 }}>
    <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
      <div className="p-2 rounded-3 d-flex" style={{ background: `${accent}1F`, color: accent }}>
        <IconifyIcon icon={icon} className="fs-20" />
      </div>
      <span className="text-dark fw-bold fs-12 text-uppercase">{title}</span>
    </div>
    <h4 className="mb-0 fw-bold font-monospace" style={{ color: muted ? '#9ca3af' : accent, fontFamily: 'Outfit, sans-serif' }}>
      {muted ? '—' : fmtMoney(value)}
    </h4>
    <span className="text-secondary fs-11 mt-1">{subtitle}</span>
  </div>
)

const Leg = ({ label, amount, unavailable }) => {
  const material = !unavailable && isMaterial(amount)
  const tone = unavailable ? 'secondary' : material ? 'danger' : 'success'
  return (
    <div className="d-flex flex-column align-items-center justify-content-center px-2" style={{ minWidth: 140 }}>
      <span className="text-secondary fw-bold fs-10 text-uppercase mb-1" style={{ letterSpacing: '0.05em' }}>
        {label}
      </span>
      <div className={`rounded-circle p-2 border d-flex align-items-center justify-content-center border-${tone} text-${tone} bg-soft-${tone}`}>
        <IconifyIcon
          icon={unavailable ? 'solar:minus-circle-broken' : material ? 'solar:danger-bold' : 'solar:check-circle-bold'}
          className="fs-18"
        />
      </div>
      <div className={`font-monospace fw-bold fs-12 mt-2 text-${tone}`}>{unavailable ? 'n/a' : fmtMoney(amount)}</div>
    </div>
  )
}

const ThreeWayBridge = ({ figures }) => {
  const { isDark, cardBg, borderColor } = useChartTheme()
  if (!figures) return null

  const {
    ledger_value: ledger,
    balance_value: balance,
    gl_value: gl,
    gross_variance: gross,
    subledger_drift: drift,
    residual_variance: residual,
    is_current: isCurrent = true,
  } = figures

  // A historical cut-off has no balance snapshot to compare against — the cache holds
  // only today's position. Saying so beats showing today's number under a past date.
  const balanceUnavailable = balance === null || balance === undefined
  const severity = reconSeverity({ residual, drift, gross })
  const copy = SEVERITY_COPY[severity]

  return (
    <Card className="border shadow-none rounded-4" style={{ background: cardBg, borderColor }}>
      <CardBody className="p-4">
        <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
          <div>
            <h5 className="fw-bold text-dark mb-0" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Three-Way Tie-Out
            </h5>
            <small className="text-muted">Ledger → Balance → General Ledger</small>
          </div>
          <Badge bg={severity} className="fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
            <IconifyIcon icon={copy.icon} className="fs-14" />
            {copy.label}
          </Badge>
        </div>

        <div className="d-flex flex-column flex-lg-row align-items-stretch justify-content-between gap-3">
          <Pillar
            title="Stock Ledger"
            subtitle="Append-only movement history"
            value={ledger}
            icon="solar:clipboard-list-bold"
            accent="#4f46e5"
            isDark={isDark}
          />
          <Leg label="Leg A — drift" amount={drift} unavailable={balanceUnavailable} />
          <Pillar
            title="Balance Cache"
            subtitle={balanceUnavailable ? 'Not available for a past date' : 'Current on-hand valuation'}
            value={balance}
            icon="solar:box-bold"
            accent="#0ea5e9"
            isDark={isDark}
            muted={balanceUnavailable}
          />
          <Leg label="Leg B — variance" amount={gross} />
          <Pillar
            title="General Ledger"
            subtitle="Posted control-account balance"
            value={gl}
            icon="solar:wallet-bold"
            accent="#10b981"
            isDark={isDark}
          />
        </div>

        {!isCurrent && (
          <div className="mt-3 p-2 rounded-3 bg-soft-info text-info fs-12 d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:info-circle-bold" className="fs-15 flex-shrink-0" />
            Historical cut-off — the subledger is rebuilt from the ledger, so leg A cannot be evaluated against a cache that only holds today&apos;s
            position.
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default ThreeWayBridge
