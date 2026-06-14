import { useState, useEffect, useMemo, useCallback } from 'react'
import { Badge, Button, Modal, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import ChequeBookModal from '../modals/ChequeBookModal'
import ChequeLeavesModal from '../modals/ChequeLeavesModal'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'

const BOOK_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CLOSED', label: 'Closed' },
]

/** Cheque books for the selected bank account (pick one in the scope bar). */
const ChequeBookTableSection = ({ bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editBook, setEditBook] = useState(null)
  const [leavesBook, setLeavesBook] = useState(null)
  const [bookToClose, setBookToClose] = useState(null)
  const [busy, setBusy] = useState(false)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await chequeApi.books.fetch(bankAccount || undefined)
      setItems(toArray(res?.results ?? res?.data ?? res))
    } catch (e) {
      showAlert(`Failed to load cheque books: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [bankAccount]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  const filtered = useMemo(() => {
    let list = items
    if (statusFilter) list = list.filter((b) => b.status === statusFilter)
    const q = search.trim().toLowerCase()
    if (q) list = list.filter((b) => [b.cheque_book_no, b.cheque_book_name, b.prefix].some((v) => v?.toLowerCase?.().includes(q)))
    return list
  }, [items, search, statusFilter])

  const confirmClose = async () => {
    try {
      setBusy(true)
      await chequeApi.books.close(bookToClose.id)
      showAlert('Cheque book closed', 'success')
      setBookToClose(null)
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'cheque_book_no', header: 'Book No', render: (r) => <strong>{r.cheque_book_no}</strong> },
    { key: 'prefix', header: 'Prefix', render: (r) => r.prefix || '—' },
    { key: 'range', header: 'Page Range', render: (r) => `${r.first_page_number} – ${r.last_page_number}` },
    { key: 'available_count', header: 'Available', render: (r) => <Badge bg={r.available_count > 0 ? 'success' : 'secondary'}>{r.available_count}/{r.leaf_count}</Badge> },
    { key: 'status', header: 'Status', render: (r) => <Badge bg={r.status === 'ACTIVE' ? 'success' : 'secondary'}>{r.status}</Badge> },
    {
      key: 'actions', header: 'Actions', style: { width: 170 },
      render: (r) => (
        <div className="d-flex gap-1">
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
  ]

  return (
    <>
      <div className="px-3 pt-3">
        <select className="form-select form-select-sm w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {BOOK_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by book no, name or prefix…"
        canCreate={uiPermissions.canCreate}
        onCreate={() => { setEditBook(null); setShowModal(true) }}
        createLabel="Add Cheque Book"
        emptyIcon="solar:notebook-broken"
        emptyTitle="No cheque books"
        emptySubtitle={bankAccount ? 'Register a cheque book to issue cheques from it.' : 'Pick a bank account above, or add a book for any account.'}
        footerNote={`Showing ${filtered.length} cheque book(s)`}
      />

      <ChequeBookModal
        show={showModal || !!editBook}
        book={editBook}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => { setShowModal(false); setEditBook(null) }}
        onSaved={() => { setShowModal(false); setEditBook(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeLeavesModal book={leavesBook} onHide={() => setLeavesBook(null)} showAlert={showAlert} />

      {/* Close confirmation */}
      <Modal show={!!bookToClose} onHide={() => setBookToClose(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title><IconifyIcon icon="solar:lock-keyhole-broken" className="me-2" />Close Cheque Book</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Close cheque book <strong>{bookToClose?.cheque_book_no}</strong>? Remaining available leaves
          ({bookToClose?.available_count ?? 0}) will no longer be usable for new cheques. This cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setBookToClose(null)} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={confirmClose} disabled={busy}>
            {busy ? <><Spinner animation="border" size="sm" className="me-1" />Closing…</> : 'Close Book'}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default ChequeBookTableSection
