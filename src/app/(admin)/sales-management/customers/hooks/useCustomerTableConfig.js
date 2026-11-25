'use client'

import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import { balanceText, money } from '../utils/helper'

/** Columns + row actions for the customers list (`{ columns, actions }` for SmartTableSection). */
export const useCustomerTableConfig = ({ can, onView, onEdit, onDelete }) => {
  const columns = useMemo(
    () => [
      {
        key: 'customer_code',
        label: 'Code',
        width: 130,
        render: (value) => <span className="font-monospace">{value}</span>,
      },
      {
        key: 'customer_name',
        label: 'Customer',
        width: 260,
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark d-flex align-items-center gap-1 flex-wrap">
              {value}
              {record.credit_hold && <Badge bg="soft-danger" className="text-danger fs-11">Credit hold</Badge>}
            </div>
            <div className="text-muted fs-12">{record.customer_type_display}{record.customer_group_name ? ` · ${record.customer_group_name}` : ''}</div>
          </div>
        ),
      },
      { key: 'contact_no', label: 'Phone', width: 130 },
      { key: 'payment_term_name', label: 'Terms', width: 120 },
      { key: 'salesperson_name', label: 'Salesperson', width: 160 },
      {
        key: 'credit_limit',
        label: 'Credit Limit',
        width: 130,
        align: 'end',
        render: (value) => <span className="font-monospace">{money(value)}</span>,
      },
      {
        key: 'balance',
        label: 'Balance',
        width: 140,
        align: 'end',
        render: (value, record) => {
          const over = Number(value || 0) > Number(record.credit_limit || 0)
          return <span className={`font-monospace ${over ? 'text-danger fw-semibold' : ''}`}>{balanceText(value)}</span>
        },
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
      { key: 'view', label: 'View', visible: () => can.canView, onClick: onView },
      { key: 'edit', label: 'Edit', visible: () => can.canUpdate, onClick: onEdit },
      { key: 'delete', label: 'Delete', visible: () => can.canDelete, onClick: onDelete },
    ],
    [can.canView, can.canUpdate, can.canDelete, onView, onEdit, onDelete],
  )

  return { columns, actions }
}

export default useCustomerTableConfig
