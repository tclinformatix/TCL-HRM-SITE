import { useMemo } from 'react'
import { Form } from 'react-bootstrap'

export const usePayPeriodTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
  isSelectionMode = false,
  selectedIds = [],
  onSelectRow = () => {},
  isAllSelected = false,
  onSelectAll = () => {},
}) => {
  const columns = useMemo(
    () => [
      ...(isSelectionMode
        ? [
            {
              key: 'checkbox',
              label: (
                <Form.Check
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={(e) => onSelectAll(e.target.checked)}
                  className="mb-0"
                />
              ),
              width: 40,
              render: (value, record) => (
                <Form.Check
                  type="checkbox"
                  checked={selectedIds.includes(record.id)}
                  onChange={(e) => onSelectRow(record.id, e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="mb-0"
                />
              ),
            },
          ]
        : []),
      {
        key: 'period_name',
        label: 'Period Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'start_date',
        label: 'Start Date',
        width: 120,
        render: (value) => (
          <div className="text-muted font-monospace" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'end_date',
        label: 'End Date',
        width: 120,
        render: (value) => (
          <div className="text-muted font-monospace" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'payment_date',
        label: 'Payment Date',
        width: 120,
        render: (value) => (
          <div className="text-muted font-monospace" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 120,
        // StatusBadge is rendered automatically by TableView when key ends with 'status'
      },
      {
        key: 'days_count',
        label: 'Days Count',
        width: 100,
        align: 'center',
        render: (value) => (
          <span className="fw-semibold text-secondary">
            {value != null ? value : '—'}
          </span>
        ),
      },
    ],
    [isSelectionMode, isAllSelected, onSelectAll, selectedIds, onSelectRow]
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
        visibleWhen: (record) => record.can_delete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by period name' }
}
