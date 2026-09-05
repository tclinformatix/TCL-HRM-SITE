'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChartTheme } from '@/components/dashboard/dashboardHelpers'

/**
 * Who you are, where you sit, and what today looks like.
 *
 * The workspace had no identity card at all: it opened on four KPI tiles, so
 * the first thing an employee saw about their own workspace was a percentage.
 * This is the anchor — a face, a name, an employee ID, and the four facts people
 * actually need to quote when they raise a ticket about themselves.
 *
 * Everything here comes from `me.summary`'s `employee` block, so the card costs
 * no request of its own.
 *
 * The right rail used to hold Apply-for-leave and Regularize buttons. Both
 * actions are reachable from the places you are already looking when you want
 * them — any day in the calendar, and any row of the day-by-day table, both of
 * which carry the date across so the form opens filled in. Repeating them up
 * here bought nothing and cost the one piece of prime space on the page, so the
 * rail now answers the question an identity card is actually asked at a glance:
 * where am I in today's shift.
 *
 * @param {object} employee  `me.summary` -> data.employee
 * @param {object} [today]   `me.attendance` -> data.today, for the status chip
 */

const GREETINGS = [
  // Midnight to five is its own greeting. "Good evening" at 00:07 is the kind of
  // small wrongness that makes a page feel unattended.
  [0, 'Good night'],
  [5, 'Good morning'],
  [12, 'Good afternoon'],
  [17, 'Good evening'],
]

const greetingFor = (date) => {
  const hour = date.getHours()
  return [...GREETINGS].reverse().find(([from]) => hour >= from)?.[1] || 'Good evening'
}

const STATUS_CHIP = {
  present: { label: 'Present today', variant: 'success', icon: 'solar:check-circle-bold' },
  late: { label: 'Late today', variant: 'warning', icon: 'solar:clock-circle-bold' },
  half_day: { label: 'Half day', variant: 'warning', icon: 'solar:sun-2-bold' },
  on_leave: { label: 'On leave', variant: 'info', icon: 'solar:suitcase-tag-bold' },
  exchanged_leave: { label: 'Exchanged leave', variant: 'info', icon: 'solar:refresh-bold' },
  absent: { label: 'Absent today', variant: 'danger', icon: 'solar:close-circle-bold' },
  holiday: { label: 'Holiday', variant: 'secondary', icon: 'solar:confetti-bold' },
}

const initialsOf = (name) =>
  String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

const tenureLabel = (months) => {
  if (months === null || months === undefined) return null
  if (months < 1) return 'Joined this month'
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (!years) return `${rest} month${rest === 1 ? '' : 's'} here`
  if (!rest) return `${years} year${years === 1 ? '' : 's'} here`
  return `${years}y ${rest}m here`
}

/** "10:00" / "10:00:00" -> minutes since midnight, or null. */
const minutesOf = (value) => {
  if (!value) return null
  const [rawHours, rawMinutes] = String(value).split(':')
  const hours = Number(rawHours)
  const minutes = Number(rawMinutes)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  return hours * 60 + minutes
}

const clockLabel = (value) => (value ? String(value).slice(0, 5) : null)

const humanGap = (minutes) => {
  const total = Math.max(0, Math.round(minutes))
  const hours = Math.floor(total / 60)
  const rest = total % 60
  if (!hours) return `${rest}m`
  if (!rest) return `${hours}h`
  return `${hours}h ${rest}m`
}

/** Photo, or the initials fallback. A broken image URL falls back too. */
const Avatar = ({ name, url }) => {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [url])

  const size = 76
  const shared = {
    width: size,
    height: size,
    borderRadius: 18,
    flexShrink: 0,
    boxShadow: '0 6px 16px -6px rgba(0,0,0,0.28)',
  }

  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={name || 'Profile photo'}
        onError={() => setFailed(true)}
        style={{ ...shared, objectFit: 'cover' }}
      />
    )
  }
  return (
    <div
      aria-hidden="true"
      className="d-flex align-items-center justify-content-center fw-bold text-white"
      style={{
        ...shared,
        fontSize: '1.6rem',
        letterSpacing: '0.02em',
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        fontFamily: 'Outfit, sans-serif',
      }}>
      {initialsOf(name)}
    </div>
  )
}

const Fact = ({ icon, label, value }) => {
  return (
    <div className="d-flex align-items-center gap-2 min-w-0">
      <IconifyIcon icon={icon} className="text-primary flex-shrink-0" style={{ width: 15, height: 15 }} />
      <span className="text-muted flex-shrink-0" style={{ fontSize: '0.68rem' }}>{label}</span>
      <span className="fw-semibold text-truncate" style={{ fontSize: '0.78rem' }} title={value}>
        {value}
      </span>
    </div>
  )
}

/**
 * Today's shift as a track you can see yourself on.
 *
 * Takes the shift window the employee is already told about in the facts list
 * and turns it into the thing the facts list cannot say: how much of it is
 * behind you. The filled bar is elapsed time, the ringed dot is now, the small
 * green dot is when you actually arrived — so a late start shows up as a gap
 * between the two without anybody having to compute it.
 *
 * Costs no request: the shift comes from `me.summary` and the arrival from
 * `me.attendance`, both already on the page. It shares the card's single
 * one-second timer, so the bar creeps and the clock ticks off the same `now` —
 * two clocks on one card that disagree by a second is exactly the kind of
 * detail that makes a live page look broken.
 */
const ShiftTrack = ({ shift, today, now, cardBg, isDark }) => {
  const start = minutesOf(shift?.start_time)
  const rawEnd = minutesOf(shift?.end_time)

  const phase = useMemo(() => {
    if (today?.is_off) {
      return {
        kind: 'off',
        label: 'Day off',
        color: '#8b5cf6',
        pct: 0,
        note: today?.status === 'holiday' ? 'Enjoy the holiday' : 'Nothing scheduled today',
      }
    }
    if (start === null || rawEnd === null) {
      return { kind: 'none', label: 'No shift', color: '#94a3b8', pct: 0, note: 'No shift on your schedule' }
    }

    // A shift that ends before it starts ran past midnight; unwrap it rather
    // than reporting a negative day.
    const end = rawEnd <= start ? rawEnd + 1440 : rawEnd
    let current = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60
    if (end > 1440 && current < start) current += 1440

    if (current < start) {
      return {
        kind: 'before',
        label: `starts in ${humanGap(start - current)}`,
        color: '#0ea5e9',
        pct: 0,
        note: null,
      }
    }
    if (current >= end) {
      return { kind: 'after', label: 'shift finished', color: '#10b981', pct: 100, note: null }
    }
    return {
      kind: 'during',
      label: `${humanGap(end - current)} to go`,
      color: '#6366f1',
      pct: ((current - start) / (end - start)) * 100,
      note: null,
    }
  }, [start, rawEnd, now, today])

  // Where the arrival sits on the same track, so lateness is a visible gap.
  const checkInPct = useMemo(() => {
    const arrival = minutesOf(today?.check_in)
    if (arrival === null || start === null || rawEnd === null) return null
    const end = rawEnd <= start ? rawEnd + 1440 : rawEnd
    const adjusted = end > 1440 && arrival < start ? arrival + 1440 : arrival
    if (adjusted < start || adjusted > end) return null
    return ((adjusted - start) / (end - start)) * 100
  }, [today, start, rawEnd])

  const live = phase.kind === 'during'

  return (
    <div className="w-100">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <span className="text-muted text-uppercase fw-semibold"
              style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
          Your shift today
        </span>
        <span className="fw-semibold d-inline-flex align-items-center gap-1"
              style={{ fontSize: '0.72rem', color: phase.color }}>
          {live && (
            <span className="rounded-circle d-inline-block"
                  style={{ width: 6, height: 6, background: phase.color }} />
          )}
          {phase.label}
        </span>
      </div>

      <div className="position-relative" style={{ height: 8 }}>
        <div
          className="rounded-pill w-100 h-100"
          style={{ background: isDark ? 'rgba(148,163,184,0.20)' : 'rgba(99,102,241,0.14)' }}
        />
        <div
          className="rounded-pill position-absolute top-0 start-0 h-100"
          style={{
            width: `${Math.max(0, Math.min(100, phase.pct))}%`,
            background: 'linear-gradient(90deg, #6366f1 0%, #8b5cf6 100%)',
            transition: 'width 0.8s linear',
          }}
        />
        {checkInPct !== null && (
          <span
            className="position-absolute rounded-circle"
            title={`Checked in at ${clockLabel(today.check_in)}`}
            style={{
              left: `${checkInPct}%`,
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 8,
              height: 8,
              background: '#10b981',
              boxShadow: `0 0 0 2px ${cardBg}`,
            }}
          />
        )}
        {phase.kind !== 'none' && phase.kind !== 'off' && (
          <span
            className="position-absolute rounded-circle"
            style={{
              background: cardBg,
              left: `${Math.max(0, Math.min(100, phase.pct))}%`,
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 12,
              height: 12,
              border: `2px solid ${phase.color}`,
              boxShadow: `0 0 0 4px ${phase.color}22`,
              transition: 'left 0.8s linear',
            }}
          />
        )}
      </div>

      <div className="d-flex align-items-center justify-content-between gap-2 mt-2"
           style={{ fontSize: '0.66rem' }}>
        <span className="font-monospace text-muted">{clockLabel(shift?.start_time) || '--:--'}</span>
        {today?.check_in ? (
          <span className="text-success-emphasis fw-semibold">in {clockLabel(today.check_in)}</span>
        ) : (
          <span className="text-muted text-truncate">{phase.note || ''}</span>
        )}
        <span className="font-monospace text-muted">{clockLabel(shift?.end_time) || '--:--'}</span>
      </div>
    </div>
  )
}

const WelcomeCard = ({ employee, today }) => {
  const { isDark, cardBg, borderColor } = useChartTheme()

  // One timer for the whole card: the clock and the shift track read the same
  // `now`, so they can never drift apart on screen.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const greeting = useMemo(() => greetingFor(now), [now])

  const person = employee || {}
  const chip = today?.status ? STATUS_CHIP[today.status] : null
  const fullName = person.name || 'there'

  // Shift is deliberately absent: the rail draws it start to end, and spelling
  // out the schedule name here as well was the one line that had to truncate.
  const facts = useMemo(() => [
    { icon: 'solar:medal-ribbon-broken', label: 'Role', value: person.designation },
    { icon: 'solar:users-group-rounded-broken', label: 'Dept', value: person.department },
    { icon: 'solar:map-point-broken', label: 'Site', value: person.location },
    { icon: 'solar:user-hand-up-broken', label: 'Reports to', value: person.line_manager?.name },
    { icon: 'solar:calendar-date-broken', label: 'Tenure', value: tenureLabel(person.tenure_months) },
  ].filter((fact) => fact.value), [person])

  return (
    <Card
      className="border shadow-none rounded-4 mb-3"
      style={{
        background: `linear-gradient(135deg, rgba(99,102,241,0.10) 0%, rgba(139,92,246,0.04) 45%, ${cardBg} 100%)`,
        borderColor,
      }}>
      <CardBody className="p-3 p-md-4">
        <Row className="g-3 align-items-center">
          <Col xs={12} xxl={7}>
            <div className="d-flex align-items-center gap-3">
              <Avatar name={person.name} url={person.photo_url} />

              <div className="min-w-0">
                <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                  {greeting},
                </div>
                {/* The full name, not the first. This is an identity card --
                    the line people read back when they raise a ticket about
                    themselves -- and "Tanvir!" is a greeting, not an identity. */}
                <h2
                  className="fw-bold mb-1"
                  style={{
                    fontFamily: 'Outfit, sans-serif',
                    fontSize: 'clamp(1.15rem, 2.6vw, 1.55rem)',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.15,
                  }}
                  title={fullName}>
                  {fullName}
                </h2>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  {person.employee_id && (
                    <Badge bg="primary-subtle" text="primary-emphasis" className="font-monospace"
                           style={{ fontSize: '0.68rem' }}>
                      {person.employee_id}
                    </Badge>
                  )}
                  {person.employment_status && (
                    <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.66rem' }}>
                      {person.employment_status}
                    </Badge>
                  )}
                  {chip && (
                    <Badge bg={`${chip.variant}-subtle`} text={`${chip.variant}-emphasis`}
                           className="d-inline-flex align-items-center gap-1"
                           style={{ fontSize: '0.66rem' }}>
                      <IconifyIcon icon={chip.icon} style={{ width: 12, height: 12 }} />
                      {chip.label}
                      {today?.check_in ? ` · in ${clockLabel(today.check_in)}` : ''}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Only the facts that have a value get a cell. Rendering an
                empty column for an optional fact -- an employee with no line
                manager, say -- left a hole in the middle of the grid and
                pushed the rest of the list into a ragged single file. */}
            <div className="d-flex flex-column gap-1 mt-3 ps-1">
              <Row className="g-2">
                {facts.map((fact) => (
                  <Col xs={12} sm={6} xl={12} xxl={6} key={fact.label}>
                    <Fact icon={fact.icon} label={fact.label} value={fact.value} />
                  </Col>
                ))}
              </Row>
            </div>
          </Col>

          <Col xs={12} xxl={5}>
            {/* One panel, not four stacked blocks. The date, the clock, the
                profile link and the shift track all sit on the same two edges,
                so the rail reads as a single object instead of a column of
                things that happen to be near each other. */}
            <div
              className="rounded-4 p-3 h-100 d-flex flex-column"
              style={{
                background: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(255,255,255,0.55)',
                border: `1px solid ${isDark ? 'rgba(148,163,184,0.18)' : borderColor}`,
              }}>
              <div className="d-flex align-items-start justify-content-between gap-2">
                <div>
                  <div className="text-muted text-uppercase fw-semibold"
                       style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
                    {now.toLocaleDateString(undefined, {
                      weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </div>
                  <div
                    className="fw-bold font-monospace"
                    style={{ fontSize: '1.5rem', lineHeight: 1.15, letterSpacing: '-0.03em' }}>
                    {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <Link href="/profile"
                      className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1 flex-shrink-0">
                  <IconifyIcon icon="solar:user-id-broken" />
                  My profile
                </Link>
              </div>

              <hr className="my-2 opacity-25" />

              <div className="mt-auto">
                <ShiftTrack shift={person.shift} today={today} now={now}
                            cardBg={cardBg} isDark={isDark} />
              </div>
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default WelcomeCard
