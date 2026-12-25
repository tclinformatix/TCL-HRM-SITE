'use client'

import { useMemo } from 'react'

import { AppBadge, IconifyIcon, defineColumn, makeDateColumn, makeStatusColumn } from '@/core'
import ClampedText from '@/components/ui/ClampedText'
import CountBadge from '@/components/ui/CountBadge'

// Capped against the viewport too: on a phone the table scrolls sideways under a
// pinned Actions column, and a 380px cell would run its text beneath it.
const ROLE_CELL_MAX_WIDTH = 'clamp(130px, calc(100vw - 260px), 380px)'

/**
 * Column and row-action definitions for the role list.
 *
 * Follows the house convention: a `use<X>TableConfig` hook returning
 * `{ columns, actions }` that SmartTableSection consumes directly.
 */
export default function useRoleTableConfig({ onView, onEdit, onDelete, onHistory, onMembers, can }) {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'Role',
        width: '30%',
        underlineOnHover: true,
        render: (value, record) => {
          const variant = !record.is_active ? 'secondary' : record.is_system_role ? 'warning' : 'primary'
          return (
            <div className="d-flex align-items-center gap-2">
              <div
                className="d-none d-sm-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{ width: 34, height: 34, backgroundColor: `rgba(var(--bs-${variant}-rgb), 0.12)` }}>
                <IconifyIcon
                  icon={record.is_system_role ? 'solar:lock-keyhole-broken' : 'solar:shield-user-broken'}
                  className={`fs-18 text-${variant}`}
                />
              </div>
              {/* The cell is `nowrap`, so without a cap the column grows to fit the
                  longest description. Cap it here; the rest is one hover away. */}
              <div className="min-w-0" style={{ maxWidth: ROLE_CELL_MAX_WIDTH }}>
                <ClampedText text={value} className="fw-semibold text-dark fs-13" />
                {record.description ? (
                  <ClampedText
                    text={record.description}
                    lines={2}
                    popoverTitle={value}
                    className="text-muted fs-11"
                  />
                ) : (
                  <div className="text-muted fs-11 fst-italic opacity-75">No description</div>
                )}
              </div>
            </div>
          )
        },
      }),
      defineColumn({
        key: 'permissions_count',
        label: 'Permissions',
        align: 'center',
        width: '11%',
        render: (value) =>
          value ? <CountBadge count={value} variant="primary" /> : <span className="text-muted fs-12">None</span>,
      }),
      defineColumn({
        key: 'users_count',
        label: 'Members',
        align: 'center',
        width: '11%',
        render: (value, record) =>
          value ? (
            <CountBadge count={value} variant="info" onClick={onMembers ? () => onMembers(record) : undefined} />
          ) : (
            <span className="text-muted fs-12">None</span>
          ),
      }),
      defineColumn({
        key: 'is_system_role',
        label: 'Type',
        align: 'center',
        width: '11%',
        render: (value) =>
          value ? (
            <AppBadge variant="warning" soft className="fw-normal fs-12">
              System
            </AppBadge>
          ) : (
            <span className="text-muted fs-12">Custom</span>
          ),
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: '11%',
        displayKey: null,
        getValue: (r) => (r?.is_active ? 'active' : 'inactive'),
      }),
      makeDateColumn({
        key: 'updated_at',
        label: 'Updated',
        width: '11%',
      }),
    ],
    [onMembers],
  )

  const actions = useMemo(
    () => [
      { key: 'view', onClick: onView, visible: true },
      {
        key: 'edit',
        onClick: onEdit,
        // System roles are protected server-side too — this only hides the button.
        visibleWhen: (record) => !record.is_system_role,
      },
      {
        key: 'delete',
        onClick: onDelete,
        visibleWhen: (record) => !record.is_system_role,
      },
      { key: 'history', onClick: onHistory, visible: true },
    ],
    [onView, onEdit, onDelete, onHistory],
  )

  return { columns, actions }
}
