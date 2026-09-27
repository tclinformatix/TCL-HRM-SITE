'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

/**
 * The run page's summary cards: what the run costs, how far it has been paid, and its
 * paperwork. Theme-safe — every colour is a `--bs-*` variable the theme redefines, except
 * the gauge, which ApexCharts needs as a literal and is handed one per theme.
 */

const pct = (part, whole) => (whole > 0 ? Math.max(0, Math.min(100, (part / whole) * 100)) : 0)

const Eyebrow = ({ icon, children, variant = 'primary' }) => (
  <div className="d-flex align-items-center gap-2 mb-2">
    <span
      className={`d-inline-flex align-items-center justify-content-center rounded-circle bg-${variant}-subtle text-${variant}`}
      style={{ width: 28, height: 28 }}>
      <IconifyIcon icon={icon} className="fs-16" />
    </span>
    <span className="text-muted fs-11 fw-semibold text-uppercase" style={{ letterSpacing: '0.06em' }}>
      {children}
    </span>
  </div>
)

const cardStyle = {
  background: 'var(--bs-tertiary-bg)',
  transition: 'transform .2s ease, box-shadow .2s ease',
}

/**
 * Gross → deductions → net as one bar: the net share and the deducted share side by side,
 * so the proportion is seen rather than worked out from two numbers.
 */
export const PayFlowCard = ({ gross, deductions, net, employees }) => {
  const netShare = pct(net, gross)
  const deductionShare = pct(deductions, gross)
  return (
    <div className="rounded-4 border p-3 h-100 position-relative overflow-hidden" style={cardStyle}>
      <div className="d-flex justify-content-between align-items-start">
        <Eyebrow icon="solar:banknote-broken" variant="success">Pay flow</Eyebrow>
        <span className="badge rounded-pill bg-body border text-muted fw-normal">
          <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />
          {employees || 0} employees
        </span>
      </div>
      <div className="d-flex align-items-baseline gap-2 flex-wrap">
        <span className="fs-3 fw-bold font-monospace text-body">{formatCurrency(gross)}</span>
        <span className="text-muted fs-12">gross pay</span>
      </div>

      <div className="d-flex rounded-pill overflow-hidden my-3" style={{ height: 12 }}
        role="img" aria-label={`Net ${netShare.toFixed(0)}%, deductions ${deductionShare.toFixed(0)}%`}>
        <div className="bg-primary" style={{ width: `${netShare}%`, transition: 'width .6s ease' }} />
        <div className="bg-danger" style={{ width: `${deductionShare}%`, transition: 'width .6s ease' }} />
        {gross <= 0 && <div className="bg-secondary-subtle flex-grow-1" />}
      </div>

      <div className="row g-2">
        {[
          { label: 'Net pay', value: net, share: netShare, tone: 'primary', hint: 'what employees receive' },
          { label: 'Deductions', value: deductions, share: deductionShare, tone: 'danger', hint: 'tax, loans, advances, funds' },
        ].map((part) => (
          <div className="col-6" key={part.label}>
            <div className="d-flex align-items-center gap-1 fs-12 text-muted">
              <span className={`rounded-circle bg-${part.tone}`} style={{ width: 8, height: 8 }} />
              {part.label}
              <span className={`ms-auto fw-semibold text-${part.tone}`}>{part.share.toFixed(1)}%</span>
            </div>
            <div className={`font-monospace fw-bold fs-16 text-${part.tone}`}>{formatCurrency(part.value)}</div>
            <div className="fs-11 text-muted">{part.hint}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * How far the money has gone out: a gauge of the share paid, and the three amounts that
 * explain the rest. Before approval there is nothing to pay yet, and the card says so.
 */
export const DisbursementCard = ({
  isDark, active, net, paid, outstanding, held, heldCount, paidCount, partialCount,
  employees, onOpen, openLabel, onOpenHolds,
}) => {
  const share = active ? pct(paid, net) : 0
  const gauge = {
    chart: { type: 'radialBar', sparkline: { enabled: true }, fontFamily: 'Outfit, Inter, sans-serif' },
    colors: [share >= 100 ? '#22c55e' : '#6366f1'],
    plotOptions: {
      radialBar: {
        hollow: { size: '62%' },
        track: { background: isDark ? '#334155' : '#e2e8f0', margin: 0 },
        dataLabels: {
          name: { show: true, offsetY: 18, fontSize: '10px', color: isDark ? '#94a3b8' : '#64748b' },
          value: {
            show: true, offsetY: -12, fontSize: '18px', fontWeight: 700,
            color: isDark ? '#f8fafc' : '#1e293b', formatter: (v) => `${Math.round(v)}%`,
          },
        },
      },
    },
    stroke: { lineCap: 'round' },
    labels: ['paid'],
  }
  return (
    <div className="rounded-4 border p-3 h-100" style={cardStyle}>
      <div className="d-flex justify-content-between align-items-start">
        <Eyebrow icon="solar:card-send-broken" variant="primary">Disbursement</Eyebrow>
        {active && onOpen && (
          <AppButton size="sm" variant="soft-primary" icon="solar:arrow-right-up-broken" onClick={onOpen}>
            {openLabel}
          </AppButton>
        )}
      </div>
      <div className="d-flex align-items-center gap-3">
        <div style={{ width: 120, flexShrink: 0 }}>
          <ReactApexChart key={isDark ? 'd' : 'l'} options={gauge} series={[share]} type="radialBar" height={130} />
        </div>
        {active ? (
          <div className="flex-grow-1 d-flex flex-column gap-2 min-w-0">
            <GaugeLine tone="success" label="Disbursed" value={paid}
              sub={`${paidCount} of ${employees || 0} paid in full${partialCount ? ` · ${partialCount} part-paid` : ''}`} />
            <GaugeLine tone={outstanding > 0 ? 'warning' : 'success'} label="Outstanding" value={outstanding}
              sub={outstanding > 0 ? 'still to pay' : 'everyone paid'} />
            {heldCount > 0 && (
              <GaugeLine tone="danger" label="On hold" value={held} sub={`${heldCount} salary hold(s)`}
                onClick={onOpenHolds} />
            )}
          </div>
        ) : (
          <div className="text-muted fs-13">
            Nothing is paid before the run is approved. Once it is, this shows how much has
            gone out and what is still owed.
          </div>
        )}
      </div>
    </div>
  )
}

const GaugeLine = ({ tone, label, value, sub, onClick }) => (
  <div
    className={`d-flex align-items-center gap-2 ${onClick ? 'cursor-pointer' : ''}`}
    role={onClick ? 'button' : undefined}
    onClick={onClick}>
    <span className={`rounded-1 bg-${tone}`} style={{ width: 4, alignSelf: 'stretch' }} />
    <div className="min-w-0">
      <div className="fs-11 text-muted text-uppercase fw-semibold" style={{ letterSpacing: '0.05em' }}>{label}</div>
      <div className={`font-monospace fw-bold text-${tone}`}>{formatCurrency(value)}</div>
      <div className="fs-11 text-muted text-truncate">{sub}</div>
    </div>
  </div>
)

/**
 * A compact figure with a way in: clicking takes you to where the detail lives. The arrow
 * appears only on cards that go somewhere, so nobody clicks a card that does nothing.
 */
export const StatCard = ({ icon, variant = 'primary', label, value, sub, onClick, actionLabel, title }) => {
  const [hover, setHover] = useState(false)
  return (
    <div
      className={`rounded-4 border p-3 h-100 d-flex align-items-center gap-3 ${onClick ? 'cursor-pointer' : ''}`}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={title}
      onClick={onClick}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } } : undefined}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...cardStyle,
        transform: hover && onClick ? 'translateY(-2px)' : 'none',
        boxShadow: hover && onClick ? '0 8px 20px -6px rgba(0,0,0,.18)' : 'none',
        borderColor: hover && onClick ? `var(--bs-${variant})` : undefined,
      }}>
      <span
        className={`d-inline-flex align-items-center justify-content-center rounded-3 bg-${variant}-subtle text-${variant} flex-shrink-0`}
        style={{ width: 44, height: 44 }}>
        <IconifyIcon icon={icon} className="fs-22" />
      </span>
      <div className="min-w-0 flex-grow-1">
        <div className="text-muted fs-11 fw-semibold text-uppercase" style={{ letterSpacing: '0.05em' }}>{label}</div>
        <div className={`fw-bold fs-18 text-${variant} font-monospace text-truncate`}>{value}</div>
        {sub && <div className="fs-12 text-muted text-truncate">{sub}</div>}
      </div>
      {onClick && (
        <span className={`text-${variant} fs-12 fw-semibold d-flex align-items-center gap-1 flex-shrink-0`}
          style={{ opacity: hover ? 1 : 0.55, transition: 'opacity .2s' }}>
          <span className="d-none d-xxl-inline">{actionLabel}</span>
          <IconifyIcon icon="solar:arrow-right-broken" className="fs-16" />
        </span>
      )}
    </div>
  )
}
