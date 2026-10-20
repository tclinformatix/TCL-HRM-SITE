'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import { CapsuleList } from '../components/Capsules'

/**
 * Columns + icon-only row actions for the vendors list.
 * Mirrors the house contract: `{ columns, actions }` consumed by SmartTableSection.
 */
export const useVendorTableConfig = ({ can, onView, onEdit, onDelete }) => {
  const columns = useMemo(
    () => [
      {
        key: 'vendor_code',
        label: 'Code',
        width: 110,
        render: (value) =>
          value ? <span className="font-monospace">{value}</span> : <span className="text-muted">—</span>,
      },
      {
        key: 'vendor_name',
        label: 'Vendor',
        width: 240,
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark d-flex align-items-center gap-1 flex-wrap">
              {value}
              {/* A shop quick-added from a purchase form: a seller, but not yet a
                  payable supplier — it has no bank details until it is upgraded. */}
              {record.is_local_shop && (
                <Badge bg="soft-info" className="text-info fs-11">Local shop</Badge>
              )}
            </div>
            {(record.email || record.contact_no) && (
              <div className="text-muted fs-12">{record.email || record.contact_no}</div>
            )}
          </div>
        ),
      },
      {
        key: 'type_codes',
        label: 'Types',
        width: 220,
        render: (value) => (
          <CapsuleList
            items={(value || []).map((code) => ({ key: code, label: code }))}
            variant="info"
          />
        ),
      },
      { key: 'country', label: 'Country', width: 120 },
      {
        key: 'is_a_foreign_supplier',
        label: 'Origin',
        width: 100,
        align: 'center',
        render: (value) =>
          value ? (
            <Badge bg="soft-warning" className="text-warning">Foreign</Badge>
          ) : (
            <Badge bg="soft-secondary" className="text-secondary">Local</Badge>
          ),
      },
      {
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) => <StatusBadge value={value} />,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: () => can.canView,
        onClick: (record) => onView(record),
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
        onClick: (record) => onDelete(record),
      },
    ],
    [can.canView, can.canUpdate, can.canDelete, onView, onEdit, onDelete],
  )

  return { columns, actions }
}

export default useVendorTableConfig
