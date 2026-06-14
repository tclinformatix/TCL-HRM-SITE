import { useState, useEffect, useCallback } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DataTablePanel from '../../accounting-configuration/shared/DataTablePanel'
import ChequeBookModal from '../modals/ChequeBookModal'
import ChequeLeavesModal from '../modals/ChequeLeavesModal'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'

/** Cheque books for the selected bank account (pick one in the scope bar). */
const ChequeBookTableSection = ({ bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [leavesBook, setLeavesBook] = useState(null)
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

  const filtered = search.trim()
    ? items.filter((b) => [b.cheque_book_no, b.cheque_book_name, b.prefix].some((v) => v?.toLowerCase?.().includes(search.trim().toLowerCase())))
    : items

  const closeBook = async (b) => {
    try {
      setBusy(true)
      await chequeApi.books.close(b.id)
      showAlert('Cheque book closed', 'success')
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
      key: 'actions', header: 'Actions', style: { width: 150 },
      render: (r) => (
        <div className="d-flex gap-1">
          <Button variant="soft-secondary" size="sm" title="Leaves" onClick={() => setLeavesBook(r)}>
            <IconifyIcon icon="solar:list-broken" />
          </Button>
          {uiPermissions.canUpdate && r.status === 'ACTIVE' && (
            <Button variant="soft-danger" size="sm" title="Close book" disabled={busy} onClick={() => closeBook(r)}>
              <IconifyIcon icon="solar:lock-keyhole-broken" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTablePanel
        loading={loading}
        items={filtered}
        columns={columns}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search by book no, name or prefix…"
        canCreate={uiPermissions.canCreate}
        onCreate={() => setShowModal(true)}
        createLabel="Add Cheque Book"
        emptyIcon="solar:notebook-broken"
        emptyTitle="No cheque books"
        emptySubtitle={bankAccount ? 'Register a cheque book to issue cheques from it.' : 'Pick a bank account above, or add a book for any account.'}
        footerNote={`Showing ${filtered.length} cheque book(s)`}
      />

      <ChequeBookModal
        show={showModal}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => setShowModal(false)}
        onSaved={() => { setShowModal(false); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeLeavesModal book={leavesBook} onHide={() => setLeavesBook(null)} showAlert={showAlert} />
    </>
  )
}

export default ChequeBookTableSection
