'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

/**
 * Column and row-action definitions for the role list.
 *
 * Follows the house convention: a `use<X>TableConfig` hook returning
 * `{ columns, actions }` that SmartTableSection consumes directly.
 */
export default function useRoleTableConfig({ onView, onEdit, onDelete, onHistory, can }) {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Role',
        width: '26%',
        underlineOnHover: true,
        render: (value, record) => (
          <div className="overflow-hidden">
            <div className="fw-semibold text-dark fs-13 text-truncate">{value}</div>
            {record.description && (
              <div className="text-muted fs-11 text-truncate">{record.description}</div>
            )}
          </div>
        ),
      },
      {
        key: 'permissions_count',
        label: 'Permissions',
        align: 'center',
        width: '12%',
        render: (value) => (
          <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal fs-12">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'users_count',
        label: 'Members',
        align: 'center',
        width: '12%',
        render: (value) => (
          <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-12">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'is_system_role',
        label: 'Type',
        align: 'center',
        width: '12%',
        render: (value) =>
          value ? (
            <Badge bg="warning" className="bg-opacity-10 text-warning fw-normal fs-12">
              System
            </Badge>
          ) : (
            <span className="text-muted fs-12">Custom</span>
          ),
      },
      { key: 'is_active', label: 'Status', align: 'center', width: '12%' },
    ],
    [],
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
