'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { QUICK_LINKS, QUICK_LINK_GROUPS } from './payrollLinks'

/**
 * The payroll pages this dashboard is left for.
 *
 * ## Why this one DOES check permissions
 *
 * Unlike everything else on this page, these are not dashboard widgets — they are
 * other modules' pages, gated by those modules' own menu features, and the
 * manifest knows nothing about them. `PageAccessGuard` would turn a link the
 * caller cannot open into an Access Denied screen AFTER the click, which is a
 * worse answer than not offering it. One bulk check covers all of them in a single
 * round trip.
 *
 * The feature names are the MENU features, the same slugs `menu-items.js` uses,
 * because that is what decides whether the route opens at all.
 */

/** Stable across renders — `useBulkPagePermissions` keys its fetch on this. */
const FEATURES_CONFIG = QUICK_LINKS.reduce((config, link) => {
  config[link.feature] = ['view']
  return config
}, {})

const PayrollQuickLinks = ({ companyId }) => {
  const { permissions, loading } = useBulkPagePermissions(FEATURES_CONFIG, companyId || null)

  const groups = useMemo(() => {
    const allowed = QUICK_LINKS.filter((link) => permissions?.[link.feature]?.view)
    return QUICK_LINK_GROUPS
      .map((group) => ({ group, entries: allowed.filter((link) => link.group === group) }))
      .filter((entry) => entry.entries.length)
  }, [permissions])

  const total = groups.reduce((sum, entry) => sum + entry.entries.length, 0)

  // Nothing to offer, or not known yet. A menu that appears a second late is less
  // confusing than one that starts empty and fills in under the cursor.
  if (loading || !total) return null

  return (
    <Dropdown align="end">
      <Dropdown.Toggle variant="outline-secondary" size="sm"
                       className="d-flex align-items-center gap-1">
        <IconifyIcon icon="solar:arrow-right-up-broken" />
        <span style={{ fontSize: '0.76rem' }}>Go to</span>
      </Dropdown.Toggle>

      <Dropdown.Menu style={{ minWidth: 240, maxWidth: 'min(300px, 92vw)', maxHeight: 440, overflowY: 'auto' }}>
        {groups.map(({ group, entries }, index) => (
          <div key={group}>
            {index > 0 && <Dropdown.Divider />}
            <div className="px-3 py-1 fw-semibold text-uppercase text-muted"
                 style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}>
              {group}
            </div>
            {entries.map((link) => (
              <Dropdown.Item
                key={link.href}
                as={Link}
                href={link.href}
                className="d-flex align-items-center gap-2"
                style={{ fontSize: '0.78rem' }}>
                <IconifyIcon icon={link.icon} className="text-muted" />
                {link.label}
              </Dropdown.Item>
            ))}
          </div>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  )
}

export default PayrollQuickLinks
