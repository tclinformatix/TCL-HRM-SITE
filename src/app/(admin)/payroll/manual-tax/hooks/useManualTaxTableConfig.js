import { useMemo } from 'react'
import formatDate from '@/utils/formatDate'

export const useManualTaxTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee Name',
        underlineOnHover: true,
        width: 220,
        render: (value, row) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'employee',
        label: 'Employee ID',
        width: 130,
        render: (value) => (
          <span className="font-monospace fw-semibold text-secondary">
            {value || '—'}
          </span>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 250,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'amount',
        label: 'Tax Amount',
        width: 140,
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark">
            {value != null ? Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
          </span>
        ),
      },
      {
        key: 'created_at',
        label: 'Created At',
        width: 160,
        render: (value) => (
          <span className="text-muted font-monospace">
            {value ? formatDate(value, '—') : '—'}
          </span>
        ),
      },
      {
        key: 'updated_at',
        label: 'Updated At',
        width: 160,
        render: (value) => (
          <span className="text-muted font-monospace">
            {value ? formatDate(value, '—') : '—'}
          </span>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
        isNavigation: false,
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

  return { columns, actions, searchPlaceholder: 'search by employee name, id' }
}
