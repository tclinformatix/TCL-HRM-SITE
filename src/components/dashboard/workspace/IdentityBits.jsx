'use client'

import { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * The identity card's parts, shared by every workspace page that greets you.
 *
 * These lived inside `me/WelcomeCard` and were the reason the HR page greeted
 * people badly: it had no access to them, so it rendered "Good evening,
 * TCL10001" from the auth username while the employee's own page two clicks away
 * showed their photo, full name and tenure. Two pages in one product, greeting
 * the same person two different ways, is the kind of inconsistency that reads as
 * two products.
 *
 * Extracted rather than copied. A second copy of `initialsOf` is a second place
 * for "Md. Hasibul Rahman" to become "MH" on one page and "MHR" on another.
 */

const GREETINGS = [
  // Midnight to five is its own greeting. "Good evening" at 00:07 is the kind of
  // small wrongness that makes a page feel unattended.
  [0, 'Good night'],
  [5, 'Good morning'],
  [12, 'Good afternoon'],
  [17, 'Good evening'],
]

export const greetingFor = (date) => {
  const hour = date.getHours()
  return [...GREETINGS].reverse().find(([from]) => hour >= from)?.[1] || 'Good evening'
}

export const initialsOf = (name) =>
  String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

export const tenureLabel = (months) => {
  if (months === null || months === undefined) return null
  if (months < 1) return 'Joined this month'
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (!years) return `${rest} month${rest === 1 ? '' : 's'} here`
  if (!rest) return `${years} year${years === 1 ? '' : 's'} here`
  return `${years}y ${rest}m here`
}

/**
 * Photo, or the initials fallback. A broken image URL falls back too.
 *
 * `size` exists because the same card appears at two weights: the employee's own
 * page is ABOUT them and gives the face 76px; the HR page is about a workforce
 * and the reader is the analyst, so 52px is enough to identify the strip as
 * theirs without pushing the first real figure below the fold.
 */
export const Avatar = ({ name, url, size = 76 }) => {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [url])

  const shared = {
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.24),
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
        fontSize: `${Math.max(size * 0.34, 12) / 16}rem`,
        letterSpacing: '0.02em',
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        fontFamily: 'Outfit, sans-serif',
      }}>
      {initialsOf(name)}
    </div>
  )
}

export const Fact = ({ icon, label, value }) => (
  <div className="d-flex align-items-center gap-2 min-w-0">
    <IconifyIcon icon={icon} className="text-primary flex-shrink-0" style={{ width: 15, height: 15 }} />
    <span className="text-muted flex-shrink-0" style={{ fontSize: '0.68rem' }}>{label}</span>
    <span className="fw-semibold text-truncate" style={{ fontSize: '0.78rem' }} title={value}>
      {value}
    </span>
  </div>
)

export default Avatar
