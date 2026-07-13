'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { capabilityTypeLabel } from '../utils/helper'

/**
 * Capabilities tab: this is where the per-link metadata (price, lead time,
 * preferred, UoM) is actually edited — the vendor form only tags targets.
 */
export const useVendorCapabilityTableConfig = ({ can, onEdit, onDelete, onTogglePreferred }) => {
  const columns = useMemo(
    () => [
      {
        key: 'capability_type',
        label: 'Type',
        width: 130,
        render: (value) => (
          <Badge bg="soft-primary" className="text-primary">{capabilityTypeLabel(value)}</Badge>
        ),
      },
      {
        key: 'target_label',
        label: 'Delivers',
        width: 240,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{value || record.custom_label || '—'}</div>
            {record.item_sku && <div className="text-muted fs-12 font-monospace">{record.item_sku}</div>}
          </div>
        ),
      },
      {
        key: 'is_preferred',
        label: 'Preferred',
        width: 90,
        align: 'center',
        render: (value, record) => (
          <div
            onClick={(e) => { e.stopPropagation(); if (can.canUpdate) onTogglePreferred(record) }}
            style={{ cursor: can.canUpdate ? 'pointer' : 'default' }}
            title={value ? 'Preferred supplier' : 'Mark as preferred'}
          >
            <IconifyIcon
              icon={value ? 'solar:star-bold' : 'solar:star-broken'}
              className={`fs-18 ${value ? 'text-warning' : 'text-muted'}`}
            />
          </div>
        ),
      },
      {
        key: 'lead_time_days',
        label: 'Lead Time',
        width: 100,
        align: 'end',
        render: (value) => (value ? `${value} d` : <span className="text-muted">—</span>),
      },
      {
        key: 'price',
        label: 'Price',
        width: 120,
        align: 'end',
        render: (value, record) =>
          value ? (
            <span className="font-monospace">
              {value}
              {record.uom_symbol && <span className="text-muted fs-12"> /{record.uom_symbol}</span>}
            </span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      { key: 'notes', label: 'Notes', width: 180, whiteSpace: 'normal' },
    ],
    [can.canUpdate, onTogglePreferred],
  )

  const actions = useMemo(
    () => [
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
        label: 'Remove',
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

export default useVendorCapabilityTableConfig
