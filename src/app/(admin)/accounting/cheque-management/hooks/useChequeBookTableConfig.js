import { useMemo } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useChequeBookTableConfig = ({
  uiPermissions,
  setLeavesBook,
  setEditBook,
  setBookToClose,
}) => {
  return useMemo(
    () => [
      { key: 'cheque_book_no', label: 'Book No', underlineOnHover: true, render: (v, r) => <strong>{r.cheque_book_no}</strong> },
      { key: 'prefix', label: 'Prefix', render: (v, r) => r.prefix || '—' },
      { key: 'range', label: 'Page Range', render: (v, r) => `${r.first_page_number} – ${r.last_page_number}` },
      { key: 'available_count', label: 'Available', align: 'center', render: (v, r) => <Badge bg={r.available_count > 0 ? 'success' : 'secondary'}>{r.available_count}/{r.leaf_count}</Badge> },
      { key: 'status', label: 'Status', align: 'center', render: (v, r) => <Badge bg={r.status === 'ACTIVE' ? 'success' : 'secondary'}>{r.status}</Badge> },
      {
        key: 'actions', label: 'Actions', align: 'end',
        render: (v, r) => (
          <div className="d-flex gap-1 justify-content-end" onClick={(e) => e.stopPropagation()}>
            <Button variant="soft-secondary" size="sm" title="Leaves" onClick={() => setLeavesBook(r)}>
              <IconifyIcon icon="solar:list-broken" />
            </Button>
            {uiPermissions.canUpdate && (
              <Button variant="soft-primary" size="sm" title="Edit" onClick={() => setEditBook(r)}>
                <IconifyIcon icon="solar:pen-2-broken" />
              </Button>
            )}
            {uiPermissions.canUpdate && r.status === 'ACTIVE' && (
              <Button variant="soft-danger" size="sm" title="Close book" onClick={() => setBookToClose(r)}>
                <IconifyIcon icon="solar:lock-keyhole-broken" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    [uiPermissions, setLeavesBook, setEditBook, setBookToClose]
  )
}
