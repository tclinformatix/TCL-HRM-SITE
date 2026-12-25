import { useMemo } from 'react'
import { defineColumn, makeStatusColumn, makeTextColumn } from '@/core'

export const useChequeBookTableConfig = ({
  canUpdate,
  canAuditView,
  setLeavesBook,
  setEditBook,
  setBookToClose,
  handleShowRecordHistory,
}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'cheque_book_no',
        label: 'Book No',
        weight: 'bold',
        tone: 'emphasis',
        underlineOnHover: true,
      }),
      makeTextColumn({
        key: 'prefix',
        label: 'Prefix',
      }),
      defineColumn({
        key: 'range',
        label: 'Page Range',
        render: (v, r) => `${r.first_page_number} – ${r.last_page_number}`,
      }),
      defineColumn({
        key: 'available_count',
        label: 'Available',
        align: 'end',
        render: (v, r) => (
          <span className="fw-semibold">
            {r.available_count}/{r.leaf_count}
          </span>
        ),
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
      }),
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
        onClick: (r) => setEditBook(r),
      },
      {
        key: 'close',
        label: 'Close book',
        icon: 'solar:lock-keyhole-broken',
        variant: 'soft-danger',
        visible: canUpdate,
        visibleWhen: (r) => r.status === 'ACTIVE',
        onClick: (r) => setBookToClose(r),
      },
      {
        key: 'history',
        onClick: (r) => handleShowRecordHistory(r),
      },
    ],
    [canUpdate, canAuditView, setLeavesBook, setEditBook, setBookToClose, handleShowRecordHistory],
  )

  return { columns, actions }
}

