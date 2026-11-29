'use client'

import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmoothCollapse from '@/components/ui/SmoothCollapse'
import { Skeleton } from '@/components/ui/skeleton/Skeleton'
import PayrollBreakdownView from '@/components/payroll/PayrollBreakdownView'
import EarlyPayoutEligibleNotice from '@/components/payroll/EarlyPayoutEligibleNotice'
import { formatCurrency } from '@/utils/numberFormatter'
import { useAdvanceDetailSlot } from './advanceDetailSlot'

/**
 * How much of a salary advance is still available against one recovery period — the
 * card beside the advance form.
 *
 * An advance is repaid in full from that period's salary, so two limits apply:
 *
 *   Basic salary      other advances repaid from this period + this request ≤ basic
 *                     (advances repaid from other periods are settled there)
 *   Projected net pay this request + other advances recovering from the same salary
 *                     ≤ what that salary is projected to pay (tax, mess, loans… already off)
 *
 * The card leads with the answer ("you can request ৳X"), then draws each limit as a slim
 * meter that fills as the amount is typed, the binding one marked. The figures come from
 * the payroll engine (the backend's net_pay_projection); what it assumed is listed as
 * chips, and the full projected payslip opens underneath.
 */

const ASSUMPTION_META = {
  PENDING_LEAVE_PAID: { icon: 'solar:calendar-mark-bold', variant: 'success' },
  PENDING_LEAVE_UNPAID: { icon: 'solar:calendar-minimalistic-bold', variant: 'warning' },
  PENDING_LEAVE_OVER_BALANCE: { icon: 'solar:calendar-minimalistic-bold', variant: 'warning' },
  FUTURE_DAYS_PRESENT: { icon: 'solar:calendar-date-bold', variant: 'info' },
  MESS_ESTIMATED_DRAFT_SHEET: { icon: 'solar:chef-hat-heart-bold', variant: 'info' },
  MESS_ESTIMATED_LAST_PERIOD: { icon: 'solar:chef-hat-heart-bold', variant: 'info' },
  PRIOR_PERIODS_RECOVERED: { icon: 'solar:history-bold', variant: 'secondary' },
  TAX_UNAVAILABLE: { icon: 'solar:danger-triangle-bold', variant: 'warning' },
  IN_CALCULATED_RUN: { icon: 'solar:refresh-circle-bold', variant: 'warning' },
  MESS_SHEET_NOT_FINAL: { icon: 'solar:chef-hat-heart-bold', variant: 'warning' },
}

const num = (value) => Number(value || 0)

export const AssumptionChips = ({ items = [], className = '', size = 12 }) => {
  if (!items.length) return null
  return (
    <div className={`d-flex flex-wrap gap-1 ${className}`}>
      {items.map((item, index) => {
        const meta = ASSUMPTION_META[item.code] || { icon: 'solar:info-circle-bold', variant: 'secondary' }
        return (
          <span
            key={`${item.code}-${index}`}
            title={item.message}
            className={`badge bg-${meta.variant}-subtle text-${meta.variant} border border-${meta.variant}-subtle fw-medium fs-${size} d-inline-flex align-items-center gap-1 text-wrap text-start`}
            style={{ maxWidth: '100%' }}>
            <IconifyIcon icon={meta.icon} className="flex-shrink-0" />
            {item.message}
          </span>
        )
      })}
    </div>
  )
}

/** One limit as a slim meter: already committed, this request, and anything over. */
const CapMeter = ({ label, limit, committed, committedLabel, request, limiting }) => {
  const scale = Math.max(limit, committed + request, 1)
  const pct = (value) => `${Math.max(0, Math.min(100, (value / scale) * 100))}%`
  const left = Math.max(0, limit - committed)
  const over = committed + request > limit
  const fitting = Math.min(request, left)
  const overflow = Math.max(0, request - left)

  return (
    <div className="mb-2">
      <div className="d-flex align-items-center justify-content-between gap-2 fs-12 mb-1">
        <span className={`d-inline-flex align-items-center gap-1 ${limiting ? 'fw-semibold text-body-emphasis' : 'text-muted'}`}>
          {label}
          {limiting && (
            <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle fw-semibold"
                   style={{ fontSize: '0.6rem' }}>
              LIMIT
            </Badge>
          )}
        </span>
        <span className={`font-monospace ${over ? 'text-danger fw-semibold' : 'text-muted'}`}>
          {over ? `${formatCurrency(overflow)} over` : `${formatCurrency(Math.max(0, left - request))} left`}
        </span>
      </div>
      <div
        className="d-flex rounded-pill overflow-hidden position-relative"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={committed + request}
        title={`${formatCurrency(committed + request)} of ${formatCurrency(limit)}`}
        style={{ height: 8, background: 'var(--bs-success-bg-subtle)' }}>
        <div title={`${committedLabel}: ${formatCurrency(committed)}`}
             style={{ width: pct(committed), background: 'var(--bs-secondary)', transition: 'width .3s ease' }} />
        <div title={`This request: ${formatCurrency(fitting)}`}
             style={{ width: pct(fitting), background: 'var(--bs-primary)', transition: 'width .3s ease' }} />
        <div title={`Over the limit: ${formatCurrency(overflow)}`}
             style={{
               width: pct(overflow),
               background: 'repeating-linear-gradient(45deg, var(--bs-danger), var(--bs-danger) 4px, var(--bs-danger-border-subtle) 4px, var(--bs-danger-border-subtle) 8px)',
               transition: 'width .3s ease',
             }} />
        {over && (
          <div className="position-absolute top-0 bottom-0"
               style={{ left: pct(limit), width: 2, background: 'var(--bs-body-color)' }} />
        )}
      </div>
    </div>
  )
}

const LedgerRow = ({ label, value, muted = false, strong = false }) => (
  <div className="d-flex justify-content-between align-items-baseline gap-2 fs-12 py-1">
    <span className="text-muted">{label}</span>
    <span className={`font-monospace ${strong ? 'fw-semibold text-body-emphasis' : ''} ${muted ? 'text-muted' : ''}`}>
      {value}
    </span>
  </div>
)

const StateCard = ({ variant = 'secondary', icon, title, children, action }) => (
  <div className={`rounded-3 border p-3 bg-${variant}-subtle border-${variant}-subtle`}>
    <div className="d-flex gap-2 align-items-start">
      <IconifyIcon icon={icon} className={`fs-22 text-${variant} flex-shrink-0`} />
      <div className="flex-grow-1">
        <div className="fw-semibold text-body-emphasis fs-14">{title}</div>
        {children && <div className="fs-12 text-muted mt-1">{children}</div>}
      </div>
    </div>
    {action && <div className="d-flex justify-content-end mt-2">{action}</div>}
  </div>
)

const AdvanceHeadroomPanel = ({
  state,
  amount,
  periodName,
  earlyPayoutHref,
  onEarlyPayoutClick,
  subject = 'You are',
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false)
  const { data, loading, error, reload } = state || {}
  const slot = useAdvanceDetailSlot()
  const detailRef = useRef(null)

  // Opened into the full-width slot below the form: bring it into view, since it lands
  // under the fold of the modal.
  useEffect(() => {
    if (showBreakdown && slot) {
      const timer = setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [showBreakdown, slot])

  if (loading && !data) {
    return (
      <div className="rounded-3 border p-3">
        <Skeleton variant="text" width="45%" className="mb-2" />
        <Skeleton variant="rectangular" height={36} width="70%" className="mb-3" />
        <Skeleton variant="rectangular" height={8} className="mb-3" rounded="pill" />
        <Skeleton variant="rectangular" height={8} className="mb-3" rounded="pill" />
        <Skeleton variant="text" width="100%" />
        <Skeleton variant="text" width="100%" />
      </div>
    )
  }

  if (error) {
    return (
      <StateCard
        variant="danger"
        icon="solar:danger-circle-bold-duotone"
        title="Could not work out the advance limit"
        action={(
          <Button size="sm" variant="soft-danger" onClick={reload} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:refresh-broken" /> Retry
          </Button>
        )}>
        {error}
      </StateCard>
    )
  }

  if (!data) return null

  const projection = data.projection || {}
  const scenario = data.scenario
  const name = periodName || data.pay_period?.name

  if (scenario === 'EARLY_PAYOUT') {
    return (
      <EarlyPayoutEligibleNotice
        variant="card"
        periodName={name}
        href={earlyPayoutHref}
        onActionClick={onEarlyPayoutClick}
        subject={subject}
        runName={projection.payroll_run?.name}
        net={projection.net}
        outstanding={projection.outstanding}
      />
    )
  }
  if (scenario === 'BLOCKED') {
    return (
      <StateCard variant="danger" icon="solar:lock-keyhole-bold-duotone" title="No advance is possible for this period">
        {data.reason}
      </StateCard>
    )
  }
  if (!data.headroom) {
    return (
      <StateCard variant="secondary" icon="solar:calendar-search-bold-duotone" title="This period cannot take an advance">
        {data.reason}
      </StateCard>
    )
  }

  const h = data.headroom
  const request = Math.max(0, num(amount))
  const max = num(h.max_requestable)
  const over = request > max
  const binding = h.binding_constraint
  const notes = [...(projection.assumptions || []), ...(projection.warnings || [])]
  const otherSamePeriod = num(h.pending_same_period_advances)
  const samePeriodAdvances = num(h.same_period_advances)
  const adjustedLoans = (h.loans || []).filter((loan) => loan.adjusted_amount !== null && loan.adjusted_amount !== undefined)
  const skippedOutstanding = (h.outstandings || [])
    .filter((item) => item.skipped)
    .reduce((total, item) => total + num(item.amount), 0)

  return (
    <div className="rounded-3 border overflow-hidden">
      <div className="px-3 pt-3 pb-2 position-relative"
           style={{ background: 'linear-gradient(135deg, var(--bs-success-bg-subtle), var(--bs-tertiary-bg) 70%)' }}>
        <div className="d-flex align-items-center justify-content-between gap-2">
          <span className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.65rem', letterSpacing: '0.06em' }}>
            {request > 0 ? 'Still available' : 'You can request'}
          </span>
          {loading && <span className="spinner-border spinner-border-sm text-muted" role="status" />}
        </div>
        <div className={`fw-bold font-monospace lh-sm ${max > 0 && !over ? 'text-success' : 'text-danger'}`}
             style={{ fontSize: '1.6rem' }}>
          {formatCurrency(over ? 0 : max - request)}
        </div>
        <div className="fs-12 text-muted d-flex align-items-center gap-1 flex-wrap mt-1">
          <IconifyIcon icon="solar:calendar-mark-broken" />
          repaid in full from <strong className="text-body">{name}</strong>
          <span>·</span>
          <span>limited by {binding === 'NET' ? 'net pay' : 'basic salary'}</span>
        </div>
      </div>

      <div className="px-3 pt-2 pb-3">
        <CapMeter
          label="Basic salary"
          limit={num(h.basic_cap)}
          committed={samePeriodAdvances}
          committedLabel={`Other advances repaid from ${name}`}
          request={request}
          limiting={binding === 'BASIC'}
        />
        <CapMeter
          label="Projected net pay"
          limit={num(h.projected_net)}
          committed={otherSamePeriod}
          committedLabel="Other advances from this salary"
          request={request}
          limiting={binding === 'NET'}
        />

        {over && (
          <div className="fs-12 text-danger d-flex align-items-start gap-1 mb-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="mt-1 flex-shrink-0" />
            <span>
              {binding === 'NET'
                ? 'An advance cannot be larger than the salary it is repaid from.'
                : `Advances repaid from ${name} together may not exceed the basic salary.`}
            </span>
          </div>
        )}
        {num(h.carried_forward) > 0 && (
          <div className="fs-12 text-warning mb-2">
            This salary already cannot cover its own deductions, so nothing can be advanced against it.
          </div>
        )}

        <div className="border-top border-bottom my-2 py-1">
          <LedgerRow label="Basic salary" value={formatCurrency(h.basic_cap)} />
          <LedgerRow label="Projected net pay" value={formatCurrency(h.projected_net)} strong />
          <LedgerRow label={`Other advances repaid from ${name}`} value={formatCurrency(samePeriodAdvances)} muted />
          {otherSamePeriod > 0 && (
            <LedgerRow label="Other advances from this salary" value={formatCurrency(otherSamePeriod)} muted />
          )}
          {adjustedLoans.map((loan) => (
            <LedgerRow
              key={loan.id}
              label={`${loan.name}: installment adjusted by HR`}
              value={`${formatCurrency(loan.scheduled_amount)} → ${formatCurrency(loan.adjusted_amount)}`}
              muted
            />
          ))}
          {skippedOutstanding > 0 && (
            <LedgerRow label="Outstanding not counted in this limit" value={formatCurrency(skippedOutstanding)} muted />
          )}
        </div>

        <AssumptionChips items={notes} size={11} className="mb-1" />

        <button
          type="button"
          className="btn btn-link btn-sm px-0 d-inline-flex align-items-center gap-1 text-decoration-none fs-12"
          onClick={() => setShowBreakdown((open) => !open)}
          aria-expanded={showBreakdown}>
          <IconifyIcon icon={showBreakdown ? 'solar:alt-arrow-up-broken' : 'solar:document-text-broken'} />
          {showBreakdown ? 'Hide projected payslip' : 'See the projected payslip'}
        </button>
        {slot ? (showBreakdown && createPortal(
          <div ref={detailRef} className="rounded-3 border p-3 mt-4" style={{ scrollMarginTop: 8 }}>
            <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
              <span className="fw-semibold d-inline-flex align-items-center gap-2">
                <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-20 text-primary" />
                How {name}&apos;s net pay was projected
              </span>
              <button type="button" className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1"
                      onClick={() => setShowBreakdown(false)}>
                <IconifyIcon icon="solar:close-circle-broken" /> Close
              </button>
            </div>
            <PayrollBreakdownView
              breakdown={projection.breakdown}
              payPeriodName={name}
              title="Projected payslip"
              projected
            />
          </div>,
          slot,
        )) : (
          <SmoothCollapse in={showBreakdown}>
            <div className="mt-2">
              <PayrollBreakdownView
                breakdown={projection.breakdown}
                payPeriodName={name}
                title="Projected payslip"
                projected
              />
            </div>
          </SmoothCollapse>
        )}
      </div>
    </div>
  )
}

export default AdvanceHeadroomPanel
