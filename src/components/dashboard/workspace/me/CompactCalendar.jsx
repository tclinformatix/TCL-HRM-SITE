'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import { fmtDuration } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'

/**
 * A month of my own events, compact, with the day's detail beside it.
 *
 * The version this replaces was the same grid at roughly twice the size, with
 * the selected day's events listed *underneath* — so opening a day pushed the
 * rest of the page down and the month you were comparing against scrolled out
 * of view. The panel is now to the side on anything wider than a phone, and the
 * cells are sized so a whole month fits without the card dominating the column.
 *
 * The other thing it did not do is anything at all: clicking a day showed text.
 * A day now offers the two actions people open a calendar to perform — book
 * leave for it, or ask for its attendance to be corrected — both prefilled with
 * the date, both opening the module's own form rather than a copy of it.
 */

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

const EVENT_STYLE = {
  holiday: { variant: 'secondary', icon: 'solar:confetti-bold', label: 'Holiday' },
  leave: { variant: 'info', icon: 'solar:suitcase-tag-bold', label: 'Leave' },
  attendance: { variant: 'primary', icon: 'solar:clock-circle-bold', label: 'Attendance' },
  salary_payment: { variant: 'success', icon: 'solar:wallet-money-bold', label: 'Salary' },
  bonus: { variant: 'success', icon: 'solar:gift-bold', label: 'Bonus' },
  overtime: { variant: 'warning', icon: 'solar:alarm-bold', label: 'Overtime' },
  loan_disbursement: { variant: 'warning', icon: 'solar:hand-money-bold', label: 'Loan' },
  loan_repayment: { variant: 'danger', icon: 'solar:card-recive-bold', label: 'Repayment' },
  salary_advance: { variant: 'warning', icon: 'solar:banknote-2-bold', label: 'Advance' },
}

const ATTENDANCE_VARIANT = {
  present: 'success',
  late: 'warning',
  half_day: 'warning',
  on_leave: 'info',
  exchanged_leave: 'info',
  absent: 'danger',
  holiday: 'secondary',
}

// Leave carries a status, and an approved day off is not the same claim as a
// request nobody has answered yet. Painting both the same colour is how a
// calendar ends up telling you that you are off when you are not.
const LEAVE_VARIANT = { Approved: 'info', Pending: 'warning' }

const iso = (year, month, day) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

/** Monday-first offset, because the grid header starts on Monday. */
const leadingBlanks = (year, month) => (new Date(year, month - 1, 1).getDay() + 6) % 7

const dotVariant = (event) => {
  if (event.type === 'attendance') return ATTENDANCE_VARIANT[event.status] || 'primary'
  if (event.type === 'leave') return LEAVE_VARIANT[event.status] || 'info'
  return EVENT_STYLE[event.type]?.variant || 'primary'
}

const eventLabel = (event) =>
  event.type === 'leave' && event.status !== 'Approved'
    ? `Leave (${event.status?.toLowerCase() || 'unconfirmed'})`
    : EVENT_STYLE[event.type]?.label || event.type

const eventDetail = (event) => {
  if (event.type === 'attendance') {
    return [
      event.status,
      event.check_in_time && event.check_out_time
        ? `${event.check_in_time} – ${event.check_out_time}`
        : event.check_in_time,
      event.work_hours ? fmtDuration(event.work_hours) : null,
      event.overtime_hours ? `+${fmtDuration(event.overtime_hours)} OT` : null,
      event.is_regularized ? 'regularized' : null,
    ].filter(Boolean).join(' · ')
  }
  return event.name || event.leave_type || event.loan_type || event.bonus_type
    || event.overtime_type || event.payment_period || ''
}

const CompactCalendar = ({ widget, canApplyLeave, canRegularize, onApplyLeave, onRegularize }) => {
  const today = new Date()
  const todayKey = iso(today.getFullYear(), today.getMonth() + 1, today.getDate())

  const [month, setMonth] = useState(today.getMonth() + 1)
  const [year, setYear] = useState(today.getFullYear())
  const [selected, setSelected] = useState(todayKey)

  const { data, status, error, isRefreshing, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/calendar/',
    params: { month, year },
    refreshSeconds: widget?.refresh_seconds || 300,
    refreshOnFocus: true,
  })

  const events = data?.events || {}
  const daysInMonth = useMemo(() => new Date(year, month, 0).getDate(), [year, month])

  const step = (delta) => {
    const next = new Date(year, month - 1 + delta, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth() + 1)
    setSelected(null)
  }

  const selectedEvents = selected ? events[selected] || [] : []
  const isPast = selected && selected <= todayKey

  return (
    // Deliberately NOT `h-100`. The card sits beside a taller column, and
    // stretching it to match left a half-screen of empty white under the day
    // panel -- the calendar is only as tall as a month grid needs to be.
    <Card className="mb-3">
      <CardBody className="p-0 d-flex flex-column">
        <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:calendar-bold" className="text-primary fs-18" />
            <span className="fw-semibold text-truncate" style={{ fontSize: '0.88rem' }}>
              {data?.period?.label || `${year}-${month}`}
            </span>
            {isRefreshing && (
              <span className="spinner-border spinner-border-sm text-muted"
                    style={{ width: 11, height: 11 }} />
            )}
          </div>
          <div className="d-flex align-items-center gap-1">
            <button type="button" className="btn btn-sm btn-link text-muted p-1"
                    onClick={() => step(-1)} aria-label="Previous month">
              <IconifyIcon icon="solar:alt-arrow-left-linear" />
            </button>
            <button
              type="button"
              className="btn btn-sm btn-link text-muted p-1"
              onClick={() => {
                setYear(today.getFullYear())
                setMonth(today.getMonth() + 1)
                setSelected(todayKey)
              }}
              title="Back to today">
              <IconifyIcon icon="solar:point-on-map-perspective-linear" />
            </button>
            <button type="button" className="btn btn-sm btn-link text-muted p-1"
                    onClick={() => step(1)} aria-label="Next month">
              <IconifyIcon icon="solar:alt-arrow-right-linear" />
            </button>
          </div>
        </div>

        <WidgetBoundary bare minHeight={230} status={status} error={error} onRetry={refetch}>
          {/* `flex-xl-row`, not `flex-md-row`. At `xl` this card sits in a
              5/12 column (~460px beside the sidebar); at `md` and `lg` it is
              full width, so splitting it there gave the month grid a third of
              a very wide card and stranded the detail rail beside it. */}
          <div className="d-flex flex-column flex-xl-row">
            <div className="p-2 flex-shrink-0 w-100 w-xl-auto" style={{ minWidth: 210 }}>
              <div className="d-grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                {WEEKDAYS.map((name, index) => (
                  <div key={index} className="text-center text-muted fw-semibold py-1"
                       style={{ fontSize: '0.6rem' }}>
                    {name}
                  </div>
                ))}
                {Array.from({ length: leadingBlanks(year, month) }).map((_, index) => (
                  <div key={`blank-${index}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, index) => {
                  const day = index + 1
                  const key = iso(year, month, day)
                  const rows = events[key] || []
                  const active = selected === key
                  const isToday = key === todayKey
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelected(active ? null : key)}
                      aria-pressed={active}
                      aria-current={isToday ? 'date' : undefined}
                      title={isToday ? `${key} \u00b7 today` : key}
                      className={`btn btn-sm d-flex flex-column align-items-center justify-content-center p-0 ${
                        isToday ? 'border-0' : `border ${active ? 'border-primary bg-primary-subtle' : 'border-light'}`
                      }`}
                      style={{
                        height: 30,
                        borderRadius: 8,
                        position: 'relative',
                        // Today is *filled*, never merely outlined. Selection is
                        // an outline too, so an outlined today was the same
                        // treatment as the day you had just clicked -- which is
                        // how a calendar stops telling you what day it is. When
                        // today is also the selected day it keeps the fill and
                        // gains a ring, so the two states still read apart.
                        ...(isToday
                          ? {
                            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                            color: '#fff',
                            boxShadow: active
                              ? '0 0 0 2px var(--bs-body-bg), 0 0 0 3px rgba(99,102,241,0.65)'
                              : '0 2px 6px -1px rgba(99,102,241,0.55)',
                          }
                          : {}),
                      }}>
                      <span
                        style={{ fontSize: '0.66rem', lineHeight: 1, color: isToday ? '#fff' : undefined }}
                        className={isToday ? 'fw-bold' : rows.length ? 'fw-semibold' : 'text-muted'}>
                        {day}
                      </span>
                      <span className="d-flex gap-1 justify-content-center"
                            style={{ height: 4, marginTop: 2 }}>
                        {/* Three at most: a day with nine events becomes an
                            unreadable smear, and the detail is one click away. */}
                        {rows.slice(0, 3).map((event, position) => (
                          <span
                            key={position}
                            className={`bg-${dotVariant(event)}`}
                            style={{
                              width: 4,
                              height: 4,
                              borderRadius: '50%',
                              display: 'block',
                              // A coloured dot on the filled today cell can land
                              // on a ground of nearly its own colour; a hairline
                              // white ring keeps the status readable.
                              boxShadow: isToday ? '0 0 0 1px rgba(255,255,255,0.95)' : undefined,
                            }}
                          />
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="border-top-below-xl border-start-xl flex-grow-1 d-flex flex-column"
                 style={{ minWidth: 0 }}>
              {!selected ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center h-100 p-3 text-muted"
                     style={{ minHeight: 200, fontSize: '0.76rem' }}>
                  <IconifyIcon icon="solar:calendar-search-broken" className="fs-32 mb-2 opacity-50" />
                  Pick a day to see what happened on it, or to act on it.
                </div>
              ) : (
                <>
                  <div className="px-3 py-2 border-bottom d-flex align-items-center justify-content-between">
                    <span className="fw-semibold" style={{ fontSize: '0.8rem' }}>
                      {new Date(selected).toLocaleDateString(undefined, {
                        weekday: 'short', day: 'numeric', month: 'long',
                      })}
                    </span>
                    {selected === todayKey && (
                      <Badge bg="primary-subtle" text="primary-emphasis" style={{ fontSize: '0.62rem' }}>
                        Today
                      </Badge>
                    )}
                  </div>

                  <div className="flex-grow-1" style={{ maxHeight: 210, overflowY: 'auto' }}>
                    {selectedEvents.length === 0 ? (
                      <div className="px-3 py-3 text-muted" style={{ fontSize: '0.74rem' }}>
                        Nothing recorded on this day.
                      </div>
                    ) : (
                      selectedEvents.map((event, index) => {
                        const style = EVENT_STYLE[event.type] || {}
                        const variant = dotVariant(event)
                        return (
                          <div key={index} className="d-flex align-items-start gap-2 px-3 py-2 border-bottom">
                            <IconifyIcon
                              icon={style.icon || 'solar:record-bold'}
                              className={`text-${variant} fs-16 flex-shrink-0 mt-1`}
                            />
                            <div className="min-w-0">
                              <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`}
                                     style={{ fontSize: '0.62rem' }}>
                                {eventLabel(event)}
                              </Badge>
                              <div className="text-body-secondary mt-1" style={{ fontSize: '0.74rem' }}>
                                {eventDetail(event)}
                              </div>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>

                  {(canApplyLeave || canRegularize) && (
                    <div className="d-flex flex-wrap gap-2 px-3 py-2 border-top">
                      {canApplyLeave && (
                        <AppButton
                          variant="soft-info"
                          icon="solar:calendar-add-broken"
                          onClick={() => onApplyLeave?.(selected)}>
                          Apply leave
                        </AppButton>
                      )}
                      {/* Regularization corrects a record that exists, so it is
                          offered only for days that have happened. Offering it
                          for next Tuesday would open a form the API refuses. */}
                      {canRegularize && isPast && (
                        <AppButton
                          variant="soft-warning"
                          icon="solar:clock-square-broken"
                          onClick={() => onRegularize?.(selected)}>
                          Regularize
                        </AppButton>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default CompactCalendar
