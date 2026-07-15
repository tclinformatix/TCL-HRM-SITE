'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

/** Columns + icon actions for the per-type attribute schema list (in-modal). */
export const useVendorTypeAttributeTableConfig = ({ can, onDelete }) => {
  const columns = useMemo(
    () => [
      { key: 'key', label: 'Key', width: 150, render: (v) => <code>{v}</code> },
      { key: 'label', label: 'Label', width: 150 },
      { key: 'data_type', label: 'Type', width: 120, render: (v) => <span className="fs-12">{v}</span> },
      {
        key: 'is_required',
        label: 'Required',
        width: 90,
        align: 'center',
        render: (v) => (v ? <Badge bg="soft-warning" className="text-warning">Required</Badge> : <span className="text-muted">—</span>),
      },
      {
        key: 'options',
        label: 'Options',
        whiteSpace: 'normal',
        render: (v) => ((v || []).length ? <span className="fs-12">{v.join(', ')}</span> : <span className="text-muted">—</span>),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.canUpdate,
        onClick: (record) => onDelete(record),
      },
    ],
    [can.canUpdate, onDelete],
  )

  return { columns, actions }
}

export const useVendorTypeTableConfig = ({ can, onAttributes, onEdit, onDelete }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        width: 170,
        render: (value) => <Badge bg="soft-secondary" className="text-secondary font-monospace">{value}</Badge>,
      },
      {
        key: 'name',
        label: 'Name',
        width: 200,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{value}</div>
            {record.description && <div className="text-muted fs-12">{record.description}</div>}
          </div>
        ),
      },
      {
        key: 'attribute_count',
        label: 'Attributes',
        width: 100,
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border border-light-subtle rounded-pill px-2 font-monospace fs-12 fw-semibold">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'is_system',
        label: 'System',
        width: 90,
        align: 'center',
        render: (value) => (value ? <Badge bg="soft-info" className="text-info">System</Badge> : <span className="text-muted">—</span>),
      },
      {
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) =>
          value
            ? <Badge bg="soft-success" className="text-success">Active</Badge>
            : <Badge bg="soft-danger" className="text-danger">Inactive</Badge>,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'attributes',
        label: 'Attributes',
        icon: 'solar:list-broken',
        variant: 'soft-info',
        title: 'Manage attributes',
        visible: () => can.canView,
        onClick: (record) => onAttributes(record),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.canUpdate,
        onClick: (record) => onEdit(record),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.canDelete,
        // system types cannot be deleted (backend enforces this too)
        disabled: (record) => record.is_system,
        title: (record) => (record.is_system ? 'System types cannot be deleted' : 'Delete'),
        onClick: (record) => onDelete(record),
      },
    ],
    [can.canView, can.canUpdate, can.canDelete, onAttributes, onEdit, onDelete],
  )

  return { columns, actions }
}

export default useVendorTypeTableConfig
