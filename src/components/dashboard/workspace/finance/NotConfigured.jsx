'use client'

import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * "Nobody has told the system where to look yet" — which is not the same
 * answer as zero.
 *
 * This page makes that distinction in five places: no AR control account, no
 * generated forecast, no synced budget variance, no active bank account, no
 * cost-of-sales root. Each was rendering its own hand-rolled version of this
 * card, three of them subtly different, so a reader met the same idea in three
 * shapes.
 *
 * Vertically centred and `h-100` by default, because it almost always stands in
 * for a chart and inherits the frame the chart would have filled.
 */
const NotConfigured = ({
  title,
  reason,
  href,
  action = 'Set it up →',
  icon = 'solar:settings-broken',
  className = '',
}) => (
  <div className={`d-flex flex-column align-items-center justify-content-center
                   text-center h-100 py-4 px-3 ${className}`}>
    <IconifyIcon icon={icon} className="text-secondary fs-32 mb-2" />
    <div className="fw-semibold" style={{ fontSize: '0.82rem' }}>{title}</div>
    <div className="text-muted mt-1" style={{ fontSize: '0.72rem', maxWidth: 360 }}>
      {reason}
    </div>
    {href && (
      <Link href={href} className="btn btn-sm btn-soft-primary mt-2"
            style={{ fontSize: '0.72rem' }}>
        {action}
      </Link>
    )}
  </div>
)

export default NotConfigured
