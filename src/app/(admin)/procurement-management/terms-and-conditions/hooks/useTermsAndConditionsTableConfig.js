import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

export const useTermsAndConditionsTableConfig = ({ onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'title',
        label: 'Terms & Conditions Title',
        underlineOnHover: true,
        width: 250,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '250px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 200,
        render: (value) => (
          <div className="text-wrap fs-12 text-muted" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        key: 'created_at',
        label: 'Created At',
        width: 130,
        render: (value) => (
          <div className="text-wrap fs-12 text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
            {value ? formatDate(value) : '—'}
          </div>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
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
    [onView, onDelete, onHistory],
  )

  return { columns, actions }
}
