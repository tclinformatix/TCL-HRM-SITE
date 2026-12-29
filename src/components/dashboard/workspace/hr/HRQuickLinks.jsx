'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'

/**
 * The pages HR actually leaves this dashboard for.
 *
 * Every number here is a question that ends somewhere else — a rate ends on the
 * attendance register, a pending count ends on the leave queue, a data gap ends
 * on the employee record. Most of those already have a deep link from the tile
 * that raised them; this is for the ones a reader wants without a number having
 * prompted them.
 *
 * ## Why this one DOES check permissions
 *
 * Unlike everything else on this page, these are not dashboard widgets — they
 * are other modules' pages, gated by those modules' own features, and the
 * manifest knows nothing about them. `PageAccessGuard` would turn a link the
 * caller cannot open into an Access Denied screen after the click, which is a
 * worse answer than not offering it. One bulk check covers all of them in a
 * single round trip.
 *
 * The feature names are the MENU features, the same slugs `menu-items.js` uses,
 * because that is what decides whether the route opens at all.
 */

const LINKS = [
  { feature: 'employee', action: 'view', href: '/employees/employee-list', label: 'Employee list', icon: 'solar:users-group-rounded-broken', group: 'People' },
  { feature: 'add-employee', action: 'view', href: '/employee-onboarding/add-employee', label: 'Add an employee', icon: 'solar:user-plus-broken', group: 'People' },
  { feature: 'employee-hierarchy', action: 'view', href: '/employees/employee-hierarchy', label: 'Reporting hierarchy', icon: 'solar:hierarchy-square-broken', group: 'People' },

  { feature: 'record-attendance', action: 'view', href: '/attendance/record-attendance', label: 'Attendance records', icon: 'solar:clipboard-check-broken', group: 'Attendance' },
  { feature: 'attendance-regularization', action: 'view', href: '/attendance/employee-regularization', label: 'Regularization requests', icon: 'solar:pen-new-square-broken', group: 'Attendance' },
  { feature: 'manual-attendance', action: 'view', href: '/attendance/manual-attendance', label: 'Manual attendance', icon: 'solar:hand-stars-broken', group: 'Attendance' },
  { feature: 'holiday', action: 'view', href: '/attendance/holiday', label: 'Holidays', icon: 'solar:confetti-broken', group: 'Attendance' },

  { feature: 'employee-leave-management', action: 'view', href: '/leave-management/employee-leave-management', label: 'Leave requests', icon: 'solar:suitcase-tag-broken', group: 'Leave' },
  { feature: 'leave-balance', action: 'view', href: '/leave-management/leave-balance', label: 'Leave balances', icon: 'solar:wallet-broken', group: 'Leave' },
  { feature: 'leave-policy', action: 'view', href: '/leave-management/leave-policy', label: 'Leave policies', icon: 'solar:document-text-broken', group: 'Leave' },

  { feature: 'attendance-reports', action: 'view', href: '/attendance/attendance-reports', label: 'Attendance report hub', icon: 'solar:chart-square-broken', group: 'Report hubs' },
  { feature: 'leave-reports', action: 'view', href: '/leave-management/leave-reports', label: 'Leave report hub', icon: 'solar:chart-square-broken', group: 'Report hubs' },
  { feature: 'approval-reports', action: 'view', href: '/dashboards/approval-reports', label: 'Approval report hub', icon: 'solar:chart-square-broken', group: 'Report hubs' },
]

const GROUP_ORDER = ['People', 'Attendance', 'Leave', 'Report hubs']

/** Stable across renders — `useBulkPagePermissions` keys its fetch on this. */
const FEATURES_CONFIG = LINKS.reduce((config, link) => {
  config[link.feature] = ['view']
  return config
}, {})

const HRQuickLinks = ({ companyId }) => {
  const { permissions, loading } = useBulkPagePermissions(FEATURES_CONFIG, companyId || null)

  const groups = useMemo(() => {
    const allowed = LINKS.filter((link) => permissions?.[link.feature]?.[link.action])
    return GROUP_ORDER
      .map((group) => ({ group, entries: allowed.filter((link) => link.group === group) }))
      .filter((entry) => entry.entries.length)
  }, [permissions])

  const total = groups.reduce((sum, entry) => sum + entry.entries.length, 0)

  // Nothing to offer, or not known yet. A menu that appears a second late is
  // less confusing than one that starts empty and fills in under the cursor.
  if (loading || !total) return null

  return (
    <Dropdown align="end">
      <Dropdown.Toggle variant="outline-secondary" size="sm"
                       className="d-flex align-items-center gap-1">
        <IconifyIcon icon="solar:arrow-right-up-broken" />
        <span style={{ fontSize: '0.76rem' }}>Go to</span>
      </Dropdown.Toggle>

      <Dropdown.Menu style={{ minWidth: 260, maxHeight: 440, overflowY: 'auto' }}>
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

export default HRQuickLinks
