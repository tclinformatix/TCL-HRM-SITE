import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useChequeBookTableConfig = ({
  uiPermissions,
  setLeavesBook,
  setEditBook,
  setBookToClose,
  handleShowRecordHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'cheque_book_no',
        label: 'Book No',
        underlineOnHover: true,
        render: (v, r) => <strong>{r.cheque_book_no}</strong>,
      },
      {
        key: 'prefix',
        label: 'Prefix',
        render: (v, r) => r.prefix || '—',
      },
      {
        key: 'range',
        label: 'Page Range',
        render: (v, r) => `${r.first_page_number} – ${r.last_page_number}`,
      },
      {
        key: 'available_count',
        label: 'Available',
        align: 'end',
        render: (v, r) => (
          <span className="fw-semibold">
            {r.available_count}/{r.leaf_count}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, r) => {
          const statusVal = r.status || ''
          const formatted = statusVal.charAt(0).toUpperCase() + statusVal.slice(1).toLowerCase()
          return (
            <Badge bg={r.status === 'ACTIVE' ? 'success' : 'secondary'} className="fw-semibold">
              {formatted}
            </Badge>
          )
        },
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'leaves',
        label: 'Leaves',
        icon: 'solar:list-broken',
        variant: 'soft-secondary',
        visible: true,
        onClick: (r) => setLeavesBook(r),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: uiPermissions.canUpdate,
        onClick: (r) => setEditBook(r),
      },
      {
        key: 'close',
        label: 'Close book',
        icon: 'solar:lock-keyhole-broken',
        variant: 'soft-danger',
        visible: uiPermissions.canUpdate,
        visibleWhen: (r) => r.status === 'ACTIVE',
        onClick: (r) => setBookToClose(r),
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: uiPermissions.canAuditView,
        onClick: (r) => handleShowRecordHistory(r),
      },
    ],
    [uiPermissions, setLeavesBook, setEditBook, setBookToClose, handleShowRecordHistory],
  )

  return { columns, actions }
}

