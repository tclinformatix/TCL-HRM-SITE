import { useState, useEffect, useMemo, useCallback } from 'react'
import { Badge, Card, CardHeader, CardBody, Form, InputGroup, Modal, Spinner, Row, Col } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import FilterContainer from '@/components/FilterContainer'
import TableSearch from '@/components/TableSearch'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useChequeBookTableConfig } from '../hooks/useChequeBookTableConfig'
import ChequeBookModal from '../modals/ChequeBookModal'
import ChequeLeavesModal from '../modals/ChequeLeavesModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { chequeApi } from '../utils/chequeApi'
import { toArray, parsePagination, EMPTY_PAGINATION } from '../utils/helper'

const BOOK_STATUSES = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'CLOSED', label: 'Closed' },
]

/** Cheque books for the selected bank account (pick one in the scope bar). */
const ChequeBookTableSection = ({ companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const page = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '20')
  const statusFilter = searchParams.get('status') || ''
  const searchParam = searchParams.get('search') || ''

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [searchText, setSearchText] = useState(searchParam)

  const [showModal, setShowModal] = useState(false)
  const [editBook, setEditBook] = useState(null)
  const [leavesBook, setLeavesBook] = useState(null)
  const [bookToClose, setBookToClose] = useState(null)
  const [busy, setBusy] = useState(false)
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [selectedHistoryBook, setSelectedHistoryBook] = useState(null)

  const setStatusFilter = useCallback((val) => patchUrl({ status: val, page: '1' }), [patchUrl])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const fetchData = useCallback(async () => {
    if (!companyId || companyId === 'undefined' || companyId === 'null') return
    try {
      setLoading(true)
      const res = await chequeApi.books.fetch({
        bank_account: bankAccount || undefined,
        company_id: companyId,
        status: statusFilter || undefined,
        search: searchParam || undefined,
        page,
        page_size: pageSize,
      })
      setItems(toArray(res?.results ?? res?.data ?? res))
      setPagination(parsePagination(res))
    } catch (e) {
      showAlert(`Failed to load cheque books: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, bankAccount, statusFilter, searchParam, page, pageSize]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (uiPermissions.canView) fetchData()
  }, [fetchData, uiPermissions.canView])

  const filtered = items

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
    setHistoryBook: setSelectedHistoryBook,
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
          <Row className="mt-2">
            <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
              {uiPermissions.canCreate && (
                <Button
                  variant="primary"
                  size="sm"
                  style={{ height: 38 }}
                  onClick={() => {
                    setEditBook(null)
                    setShowModal(true)
                  }}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:plus-broken" className="me-1" /> Add Cheque Book
                </Button>
              )}
              {uiPermissions.canAuditViewModel && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowModelHistory(true)}
                  style={{ height: 38 }}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
                </Button>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <Card className="border mb-2">
          <CardHeader className="py-2 border-bottom">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <small className="text-muted">
                {companyId && !loading && (
                  <>
                    Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                    <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                    {pagination.totalRecords > 0 && (
                      <>
                        {' '}-{' '}
                        <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                        {pagination.totalRecords !== 1 ? 's' : ''}
                      </>
                    )}
                  </>
                )}
              </small>
              <TableSearch value={searchText} onChange={setSearchText} placeholder="Search by Book Number, Book Name, Prefix" />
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
              srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
            />

            {!loading && pagination.totalPage > 0 && (
              <div className="p-3 border-top">
                <PaginationBar
                  info={pagination}
                  onPage={(p) => patchUrl({ page: String(p) })}
                  pageSize={pageSize}
                  onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                  disabled={loading}
                />
              </div>
            )}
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

      <HistoryViewModal
        show={showModelHistory}
        fetchData={() => chequeApi.books.getModelHistory()}
        onHide={() => setShowModelHistory(false)}
        modelName="Cheque Book"
      />

      <RecordHistoryModal
        show={!!selectedHistoryBook}
        fetchData={() => chequeApi.books.getHistory(selectedHistoryBook?.id)}
        onHide={() => setSelectedHistoryBook(null)}
        modelName="Cheque Book"
      />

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
