'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'

/**
 * A month of the caller's own events: attendance, leave, holidays, pay, loans.
 *
 * A plain month grid rather than `react-calendar`, which the page this replaces
 * pulled in along with its stylesheet to render seven coloured dots. The grid is
 * about forty lines, themes with the rest of the app, and does not fight
 * bootstrap for control of its own cells.
 *
 * Selecting a day shows that day's events underneath rather than in a modal, so
 * the month stays visible while you read one date -- the commonest thing people
 * do here is compare two days.
 */

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const EVENT_STYLE = {
  holiday: { variant: 'secondary', icon: 'solar:sun-2-bold', label: 'Holiday' },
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

const iso = (year, month, day) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

/** Monday-first offset, because the grid header starts on Monday. */
const leadingBlanks = (year, month) => (new Date(year, month - 1, 1).getDay() + 6) % 7

// Leave carries a status, and an approved day off is not the same claim as a
// request nobody has answered yet. Painting both in the same colour is how a
// calendar ends up telling you that you are off when you are not.
const LEAVE_VARIANT = { Approved: 'info', Pending: 'warning' }

const dotVariant = (event) => {
  if (event.type === 'attendance') return ATTENDANCE_VARIANT[event.status] || 'primary'
  if (event.type === 'leave') return LEAVE_VARIANT[event.status] || 'info'
  return EVENT_STYLE[event.type]?.variant || 'primary'
}

const eventLabel = (event) =>
  event.type === 'leave' && event.status !== 'Approved'
    ? `Leave (${event.status?.toLowerCase() || 'unconfirmed'})`
    : EVENT_STYLE[event.type]?.label || event.type

const MyCalendar = ({ widget }) => {
  const today = new Date()
  const [month, setMonth] = useState(today.getMonth() + 1)
  const [year, setYear] = useState(today.getFullYear())
  const [selected, setSelected] = useState(null)

  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/dashboard/me/calendar/',
    params: { month, year },
    refreshSeconds: widget?.refresh_seconds || 300,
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

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
            <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>
              {data?.period?.label || `${year}-${month}`}
            </span>
          </div>
          <div className="d-flex align-items-center gap-1">
            <button type="button" className="btn btn-sm btn-link text-muted p-1" onClick={() => step(-1)}
                    aria-label="Previous month">
              <IconifyIcon icon="solar:alt-arrow-left-linear" />
            </button>
            <button type="button" className="btn btn-sm btn-link text-muted p-1" onClick={() => step(1)}
                    aria-label="Next month">
              <IconifyIcon icon="solar:alt-arrow-right-linear" />
            </button>
          </div>
        </div>

        <WidgetBoundary bare minHeight={260} status={status} error={error} onRetry={refetch}>
          <>
            <div className="p-2">
              <div className="d-grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                {WEEKDAYS.map((name) => (
                  <div key={name} className="text-center text-muted fw-semibold py-1"
                       style={{ fontSize: '0.66rem' }}>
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
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelected(active ? null : key)}
                      aria-pressed={active}
                      className={`btn btn-sm d-flex flex-column align-items-center justify-content-start p-1 border ${
                        active ? 'border-primary bg-primary-subtle' : 'border-light'
                      }`}
                      style={{ minHeight: 52, borderRadius: 8 }}>
                      <span style={{ fontSize: '0.72rem' }} className={rows.length ? 'fw-semibold' : 'text-muted'}>
                        {day}
                      </span>
                      <span className="d-flex flex-wrap gap-1 justify-content-center mt-1">
                        {/* Three dots at most: a day with nine events becomes an
                            unreadable smear, and the detail is one click away. */}
                        {rows.slice(0, 3).map((event, position) => (
                          <span
                            key={position}
                            title={eventLabel(event)}
                            className={`bg-${dotVariant(event)}`}
                            style={{ width: 5, height: 5, borderRadius: '50%', display: 'block' }}
                          />
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {selected && (
              <div className="border-top">
                <div className="px-3 py-2 fw-semibold" style={{ fontSize: '0.8rem' }}>
                  {selected}
                </div>
                {selectedEvents.length === 0 ? (
                  <div className="px-3 pb-3 text-muted" style={{ fontSize: '0.76rem' }}>
                    Nothing recorded on this day.
                  </div>
                ) : (
                  selectedEvents.map((event, index) => {
                    const style = EVENT_STYLE[event.type] || {}
                    return (
                      <div key={index} className="d-flex align-items-center gap-2 px-3 py-2 border-top">
                        <IconifyIcon
                          icon={style.icon || 'solar:record-bold'}
                          className={`text-${dotVariant(event)} fs-16 flex-shrink-0`}
                        />
                        <Badge bg={`${dotVariant(event)}-subtle`} text={`${dotVariant(event)}-emphasis`}
                               style={{ fontSize: '0.64rem' }}>
                          {eventLabel(event)}
                        </Badge>
                        <span className="text-truncate" style={{ fontSize: '0.78rem' }}>
                          {event.type === 'attendance'
                            ? [event.status, event.check_in_time, event.check_out_time]
                                .filter(Boolean).join(' · ')
                            : event.name || event.leave_type || event.loan_type
                              || event.bonus_type || event.overtime_type
                              || event.payment_period || ''}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default MyCalendar
