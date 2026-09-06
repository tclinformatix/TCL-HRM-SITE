'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * "+4 (+12%)" or "−2.1 pts", coloured by whether it is good news.
 *
 * The colour comes from `delta()`'s `tone`, which knows the polarity of the
 * figure — leavers rising and attendance rising are both an increase and only
 * one of them is worth a green badge.
 *
 * Renders nothing when there is no comparison. A dash where a delta belongs
 * invites the reader to conclude nothing changed, when the truth is that the
 * previous period has not loaded or does not exist.
 */
const DeltaBadge = ({ delta, against = 'previous period', className = '' }) => {
  if (!delta) return null

  return (
    <span
      className={`d-inline-flex align-items-center gap-1 text-${delta.tone}-emphasis ${className}`}
      title={`${delta.label} against the ${against}`}
      style={{ fontSize: '0.68rem', fontWeight: 600 }}>
      <IconifyIcon icon={delta.icon} style={{ width: 12, height: 12 }} />
      {delta.label}
    </span>
  )
}

export default DeltaBadge
