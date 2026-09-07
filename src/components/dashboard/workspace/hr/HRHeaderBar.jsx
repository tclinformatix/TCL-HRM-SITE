'use client'

import { useEffect, useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HRQuickLinks from './HRQuickLinks'
import HRReportsMenu from './HRReportsMenu'

/**
 * A one-line welcome, and the two things HR reaches for that are not a number.
 *
 * Deliberately not the employee workspace's identity card. That page is ABOUT
 * the person looking at it — their shift, their balance, their pay — so a face
 * and a tenure earn the space. This page is about a workforce; the reader is
 * the analyst, not the subject, and a hero card here would push the first real
 * figure below the fold to say something the reader already knows.
 *
 * So: a greeting, the scope in one line, and the two menus. One strip.
 *
 * The clock is read once on mount rather than ticking. "Good morning" does not
 * need to be correct to the second, and a per-second interval on a page with
 * eight polling widgets is a re-render nobody asked for.
 */

const GREETINGS = [
  // Midnight to five is its own greeting. "Good evening" at 00:07 is the kind of
  // small wrongness that makes a page feel unattended. Same ladder as the
  // employee workspace's WelcomeCard, so the two pages greet alike.
  [0, 'Good night'],
  [5, 'Good morning'],
  [12, 'Good afternoon'],
  [17, 'Good evening'],
]

const greetingFor = (date) => {
  const hour = date.getHours()
  return [...GREETINGS].reverse().find(([from]) => hour >= from)?.[1] || 'Good evening'
}

/**
 * A first name from a username, or nothing.
 *
 * The manifest's `user` block carries a username, not a display name, and in
 * this deployment that username is the employee id — so the greeting read "Good
 * evening, TCL10001", which is worse than no name at all. Anything containing a
 * digit is treated as an identifier and dropped; `alice.rahman` still becomes
 * "Alice".
 */
const firstNameOf = (value) => {
  const name = String(value || '').trim()
  if (!name || /\d/.test(name)) return ''
  const first = name.split(/[\s._-]+/)[0]
  if (first.length < 2) return ''
  return first.charAt(0).toUpperCase() + first.slice(1)
}

const HRHeaderBar = ({ tab, filters, user, headcount, refreshing, onRefresh }) => {
  // Rendered blank on the server and filled on mount: the hour is the client's,
  // and greeting from the server's clock is wrong for anybody in another zone.
  const [greeting, setGreeting] = useState('')
  useEffect(() => setGreeting(greetingFor(new Date())), [])

  const name = firstNameOf(user?.username)

  return (
    <Card className="mb-3">
      <CardBody className="py-2 px-3">
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <IconifyIcon
            icon="solar:users-group-two-rounded-broken"
            className="text-primary d-none d-sm-block"
            style={{ width: 22, height: 22 }}
          />
          <div className="min-w-0">
            <div className="fw-semibold" style={{ fontSize: '0.95rem', lineHeight: 1.25 }}>
              {greeting ? `${greeting}${name ? `, ${name}` : ''}` : 'HR Analytics'}
            </div>
            <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
              {typeof headcount === 'number'
                ? `${headcount} ${headcount === 1 ? 'person' : 'people'} in view`
                : 'Workforce health, attendance, leave and the things waiting on you'}
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 ms-auto">
            {refreshing && <Spinner animation="border" size="sm" className="text-muted" />}
            <HRQuickLinks companyId={filters?.company} />
            <HRReportsMenu tab={tab} filters={filters} />
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-flex align-items-center"
              title="Recompute every figure on this page, bypassing the server's cache"
              onClick={onRefresh}>
              <IconifyIcon icon="solar:refresh-broken" />
            </button>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

export default HRHeaderBar
