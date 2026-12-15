'use client'

import { useMemo } from 'react'
import { AppBadge, IconifyIcon, defineColumn } from '@/core'

/**
 * Column and row-action definitions for the employee permissions list.
 */
export default function useEmployeePermissionsTableConfig({
  paged,
  selectedIds,
  allPagedSelected,
  onToggleAll,
  onToggleRow,
  onView,
  onHistory,
}) {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'checkbox',
        label: (
          <button
            type="button"
            className="btn btn-link p-0 border-0 lh-1"
            onClick={(e) => {
              e.stopPropagation()
              onToggleAll()
            }}>
            <IconifyIcon
              icon={allPagedSelected ? 'solar:check-square-bold' : 'solar:stop-outline'}
              className={`fs-16 ${allPagedSelected ? 'text-primary' : 'text-muted'}`}
            />
          </button>
        ),
        width: '40px',
        align: 'center',
        render: (_value, record) => (
          <button
            type="button"
            className="btn btn-link p-0 border-0 lh-1"
            onClick={(e) => {
              e.stopPropagation()
              onToggleRow(record.id)
            }}>
            <IconifyIcon
              icon={selectedIds.includes(record.id) ? 'solar:check-square-bold' : 'solar:stop-outline'}
              className={`fs-16 ${selectedIds.includes(record.id) ? 'text-primary' : 'text-muted'}`}
            />
          </button>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Employee',
        width: '26%',
        underlineOnHover: true,
        render: (value, record) => (
          <div className="overflow-hidden">
            <div className="fw-semibold text-dark fs-13 text-truncate">{value}</div>
            <div className="text-muted fs-11 text-truncate">
              {record.employee_id ? `${record.employee_id} · ` : ''}
              {record.department || '—'}
            </div>
          </div>
        ),
      }),
      defineColumn({ key: 'company', label: 'Company', width: '16%' }),
      defineColumn({ key: 'location', label: 'Location', width: '16%' }),
      defineColumn({
        key: 'roles',
        label: 'Access summary',
        width: '26%',
        render: (value, record) => (
          <div className="d-flex flex-wrap gap-1 align-items-center">
            {value.length ? (
              <>
                {value.slice(0, 3).map((role) => (
                  <AppBadge key={role} variant="primary" soft className="fw-normal fs-11">
                    {role}
                  </AppBadge>
                ))}
                {value.length > 3 && <span className="text-muted fs-11">+{value.length - 3}</span>}
              </>
            ) : (
              <span className="text-muted fs-12">No roles</span>
            )}
            {record.direct_grants > 0 && (
              <AppBadge variant="success" soft className="fw-normal fs-11" title="Direct grants">
                +{record.direct_grants} direct
              </AppBadge>
            )}
            {record.direct_denies > 0 && (
              <AppBadge variant="danger" soft className="fw-normal fs-11" title="Explicit denies">
                {record.direct_denies} denied
              </AppBadge>
            )}
          </div>
        ),
      }),
    ],
    [allPagedSelected, onToggleAll, onToggleRow, selectedIds, paged],
  )

  const actions = useMemo(
    () => [
      { key: 'view', onClick: onView, visible: true },
      { key: 'history', onClick: onHistory, visible: true },
    ],
    [onView, onHistory],
  )

  return { columns, actions }
}
