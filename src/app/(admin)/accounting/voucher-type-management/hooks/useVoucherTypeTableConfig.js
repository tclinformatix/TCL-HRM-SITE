import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useVoucherTypeTableConfig = ({
  selectedCompany,
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        copyable: true,
        render: (value) => <span className="font-monospace text-secondary">{value || '—'}</span>,
      },
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-semibold text-dark">{value || '—'}</span>,
      },
      {
        key: 'category',
        label: 'Type',
        align: 'center',
        render: (value, record) => (
          <Badge
            bg="primary"
            className="bg-opacity-10 text-primary fw-semibold text-decoration-underline"
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation()
              window.open(`/accounting/voucher-management?company=${selectedCompany}&journal_id=${record.id}`, '_blank')
            }}
            title="Filter vouchers by this type"
          >
            {value}
          </Badge>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
      },
      {
        key: 'default_currency_name',
        label: 'Currency',
        align: 'center',
      },
    ],
    [selectedCompany]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
        isNavigation: false
      },
      {
        key: 'edit',
        onClick: onEdit,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}
