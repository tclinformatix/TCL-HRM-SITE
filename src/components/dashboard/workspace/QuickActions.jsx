'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Dropdown } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const MenuHeading = ({ children }) => (
  <div className="px-3 py-1 fw-semibold text-uppercase text-muted"
       style={{ fontSize: '0.62rem', letterSpacing: '0.06em' }}>
    {children}
  </div>
)

/**
 * "New" and "Go to", side by side in a dashboard header.
 *
 * Both menus show only what the caller's grants allow, and each is absent -- not
 * disabled -- when it would be empty: a greyed button tells somebody a feature
 * exists that they cannot use. The vocabulary (which modals, which pages, which
 * grants) is the domain's; see `procurementActions` and `inventoryActions`.
 *
 * @param {Array} createActions  `[{key, feature, action, label, icon}]`
 * @param {Array} pageLinks      `[{feature, href, label, icon, group}]`
 * @param {Array} groupOrder     order of `pageLinks` groups
 * @param {object} grants        `useBulkPagePermissions` result, `{feature: {action: bool}}`
 * @param {function} onAction    `({key}) => void`, opens the domain's action modals
 */
const QuickActions = ({
  createActions = [], pageLinks = [], groupOrder = [], grants, loading, onAction, companyId,
}) => {
  const creatable = useMemo(
    () => createActions.filter((entry) => grants?.[entry.feature]?.[entry.action]),
    [createActions, grants])

  const pages = useMemo(() => {
    const allowed = pageLinks.filter((entry) => grants?.[entry.feature]?.view)
    return groupOrder
      .map((group) => ({ group, entries: allowed.filter((entry) => entry.group === group) }))
      .filter((entry) => entry.entries.length)
  }, [pageLinks, groupOrder, grants])

  if (loading) return null

  return (
    <>
      {creatable.length > 0 && companyId && (
        <Dropdown align="end">
          <Dropdown.Toggle variant="primary" size="sm" className="d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:add-circle-broken" />
            <span style={{ fontSize: '0.76rem' }}>New</span>
          </Dropdown.Toggle>
          <Dropdown.Menu style={{ minWidth: 220 }}>
            <MenuHeading>Create without leaving</MenuHeading>
            {creatable.map((entry) => (
              <Dropdown.Item key={entry.key} onClick={() => onAction({ key: entry.key })}
                             className="d-flex align-items-center gap-2" style={{ fontSize: '0.78rem' }}>
                <IconifyIcon icon={entry.icon} className="text-muted" />
                {entry.label}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      )}

      {pages.length > 0 && (
        <Dropdown align="end">
          <Dropdown.Toggle variant="outline-secondary" size="sm" className="d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:arrow-right-up-broken" />
            <span style={{ fontSize: '0.76rem' }}>Go to</span>
          </Dropdown.Toggle>
          <Dropdown.Menu style={{ minWidth: 240, maxHeight: 440, overflowY: 'auto' }}>
            {pages.map(({ group, entries }, index) => (
              <div key={group}>
                {index > 0 && <Dropdown.Divider />}
                <MenuHeading>{group}</MenuHeading>
                {entries.map((entry) => (
                  <Dropdown.Item key={entry.href} as={Link} href={entry.href}
                                 className="d-flex align-items-center gap-2" style={{ fontSize: '0.78rem' }}>
                    <IconifyIcon icon={entry.icon} className="text-muted" />
                    {entry.label}
                  </Dropdown.Item>
                ))}
              </div>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      )}
    </>
  )
}

export default QuickActions
