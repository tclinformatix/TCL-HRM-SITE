import { useState, useEffect, useMemo, useCallback } from 'react'
import { Badge, Card, CardHeader, CardBody, Form, InputGroup, Modal, Spinner, Row, Col } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import FilterContainer from '@/components/FilterContainer'
import TableSearch from '@/components/TableSearch'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useChequeBookTableConfig } from '../hooks/useChequeBookTableConfig'
import ChequeBookModal from '../modals/ChequeBookModal'
import ChequeLeavesModal from '../modals/ChequeLeavesModal'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'

const BOOK_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CLOSED', label: 'Closed' },
]

/** Cheque books for the selected bank account (pick one in the scope bar). */
const ChequeBookTableSection = ({ companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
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
    if (!companyId) return
    try {
      setLoading(true)
      const res = await chequeApi.books.fetch({
        bank_account: bankAccount || undefined,
        company_id: companyId,
      })
      setItems(toArray(res?.results ?? res?.data ?? res))
    } catch (e) {
      showAlert(`Failed to load cheque books: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [bankAccount, companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (uiPermissions.canView) fetchData()
  }, [fetchData, uiPermissions.canView])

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

  const { columns, actions } = useChequeBookTableConfig({
    uiPermissions,
    setLeavesBook,
    setEditBook,
    setBookToClose,
  })

  return (
    <>
      <div className="px-3 pt-3">
        <FilterContainer activeFilterCount={statusFilter ? 1 : 0}>
          <Row className="g-2 align-items-end">
            <Col md={3}>
              <UniversalSearchableDropdown
                label="Status"
                options={BOOK_STATUSES}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="All statuses"
                showIcon={false}
              />
            </Col>
          </Row>
          {uiPermissions.canCreate && (
            <Row className="mt-2">
              <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditBook(null)
                    setShowModal(true)
                  }}
                >
                  <IconifyIcon icon="solar:plus-broken" className="me-1" /> Add Cheque Book
                </Button>
              </Col>
            </Row>
          )}
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <Card className="border mb-2">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <small className="text-muted">Showing {filtered.length} cheque book(s)</small>
              <TableSearch value={search} onChange={setSearch} placeholder="Search by Book Number, Book Name, Prefix" />
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              actions={actions}
              loading={loading}
              emptyText={bankAccount ? 'No cheque books found.' : 'Pick a bank account above to view cheque books.'}
              onRowClick={(r) => setLeavesBook(r)}
              rowClassName={() => 'cursor-pointer'}
            />
          </CardBody>
        </Card>
      </div>

      <ChequeBookModal
        show={showModal || !!editBook}
        book={editBook}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => {
          setShowModal(false)
          setEditBook(null)
        }}
        onSaved={() => {
          setShowModal(false)
          setEditBook(null)
          fetchData()
        }}
        showAlert={showAlert}
      />

      <ChequeLeavesModal book={leavesBook} onHide={() => setLeavesBook(null)} showAlert={showAlert} />

      {/* Close confirmation */}
      <Modal show={!!bookToClose} onHide={() => setBookToClose(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <IconifyIcon icon="solar:lock-keyhole-broken" className="me-2" />
            Close Cheque Book
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Close cheque book <strong>{bookToClose?.cheque_book_no}</strong>? Remaining available leaves ({bookToClose?.available_count ?? 0}) will no
          longer be usable for new cheques. This cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setBookToClose(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={confirmClose} disabled={busy}>
            {busy ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Closing…
              </>
            ) : (
              'Close Book'
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default ChequeBookTableSection
