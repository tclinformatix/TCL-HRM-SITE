import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'


export const useTaxBracketTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'bracket_name',
        label: 'Bracket Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'gender',
        label: 'Gender',
        width: 100,
        render: (value) => (
          <span className="text-capitalize fw-semibold text-secondary">
            {value || '—'}
          </span>
        ),
      },
      {
        key: 'min_amount',
        label: 'Min Amount',
        width: 140,
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark">
            {value != null ? Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
          </span>
        ),
      },
      {
        key: 'max_amount',
        label: 'Max Amount',
        width: 140,
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark">
            {value != null ? Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : 'Rest of Income'}
          </span>
        ),
      },
      {
        key: 'tax_rate',
        label: 'Tax Rate',
        width: 100,
        align: 'center',
        render: (value) => (
          <span className="fw-bold text-primary">
            {value != null ? `${Number(value).toFixed(2)}%` : '0.00%'}
          </span>
        ),
      },
      {
        key: 'effective_from',
        label: 'Effective From',
        width: 130,
        render: (value) => (
          <span className="text-muted font-monospace">
            {value || '—'}
          </span>
        ),
      },
      {
        key: 'effective_to',
        label: 'Effective To',
        width: 130,
        render: (value) => (
          <span className="text-muted font-monospace">
            {value || '—'}
          </span>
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

  return { columns, actions, searchPlaceholder: 'search by bracket name, gender' }
}
