'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

/** Renders `label: value` using the attribute schema the API now echoes back. */
const renderValues = (record) => {
  const values = record.values || {}
  const attrs = record.attributes || []
  const keys = Object.keys(values)
  if (!keys.length) return <span className="text-muted">—</span>

  const labelFor = (key) => attrs.find((a) => a.key === key)?.label || key

  return (
    <div className="d-flex flex-column gap-1">
      {keys.map((k) => {
        const v = values[k]
        return (
          <div key={k} className="fs-12">
            <span className="text-muted">{labelFor(k)}: </span>
            <span className="text-dark fw-semibold">
              {Array.isArray(v) ? v.join(', ') : String(v)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

export const useVendorTypeAssignmentTableConfig = ({ can, onEdit, onDelete }) => {
  const columns = useMemo(
    () => [
      {
        key: 'vendor_type_code',
        label: 'Type',
        width: 200,
        render: (value, record) => (
          <div className="d-flex align-items-center gap-2">
            <Badge bg="soft-info" className="text-info font-monospace">{value}</Badge>
            <span className="fw-semibold text-dark">{record.vendor_type_name}</span>
          </div>
        ),
      },
      {
        key: 'values',
        label: 'Attributes',
        whiteSpace: 'normal',
        render: (_value, record) => renderValues(record),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit Attributes',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.canUpdate,
        onClick: (record) => onEdit(record),
      },
      {
        key: 'delete',
        label: 'Unassign Type',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.canDelete,
        onClick: (record) => onDelete(record),
      },
    ],
    [can.canUpdate, can.canDelete, onEdit, onDelete],
  )

  return { columns, actions }
}

export default useVendorTypeAssignmentTableConfig
