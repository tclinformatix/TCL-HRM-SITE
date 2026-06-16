import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { Badge, Button, Card, CardHeader, CardBody, Dropdown, Form, InputGroup, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import FilterContainer from '@/components/FilterContainer'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import TableSearch from '@/components/TableSearch'
import { useChequeTableConfig } from '../hooks/useChequeTableConfig'
import ChequeModal from '../modals/ChequeModal'
import ChequeActionModal from '../modals/ChequeActionModal'
import ChequeDetailModal from '../modals/ChequeDetailModal'
import ChequePrintModal from '../modals/ChequePrintModal'
import ChequeReprintModal from '../modals/ChequeReprintModal'
import DepositChoiceModal from '../modals/DepositChoiceModal'
import AppButton from '@/components/AppButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { chequeApi } from '../utils/chequeApi'
import { toArray, parsePagination, fmt, STATUS_COLORS, DIRECTIONS, CHEQUE_STATUSES } from '../utils/helper'

/**
 * Cheque register (mode="register") and post-dated-cheque register (mode="pdc").
 * Owns create, lifecycle transitions, and a detail drill-down with cross-links.
 */
const ChequeTableSection = ({ mode = 'register', companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const isPdc = mode === 'pdc'
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const direction = searchParams.get('direction') || ''
  const status = searchParams.get('status') || ''
  const setDirection = useCallback((val) => patchUrl({ direction: val }), [patchUrl])
  const setStatus = useCallback((val) => patchUrl({ status: val }), [patchUrl])

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [createDirection, setCreateDirection] = useState('ISSUED')
  const [editCheque, setEditCheque] = useState(null)

  const [action, setAction] = useState(null) // { cheque, key, needs, label }
  const [detailId, setDetailId] = useState(null)
  const [printCheque, setPrintCheque] = useState(null)
  const [reprintCheque, setReprintCheque] = useState(null)
  const [actionLoading, setActionLoading] = useState(null) // { id, key }
  const [depositChoiceCheque, setDepositChoiceCheque] = useState(null)
  const [showModelHistory, setShowModelHistory] = useState(false)
  const [selectedHistoryCheque, setSelectedHistoryCheque] = useState(null)

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
    }, 450)
    return () => clearTimeout(handler)
  }, [search])

  const fetchData = useCallback(async () => {
    if (!companyId || companyId === 'undefined' || companyId === 'null') return
    try {
      setLoading(true)
      if (isPdc) {
        const res = await chequeApi.cheques.pdcRegister({
          company_id: companyId,
          direction,
          search: debouncedSearch,
          page,
          pageSize
        })
        setItems(toArray(res?.results ?? res?.data ?? res))
        setPagination(parsePagination(res))
      } else {
        const res = await chequeApi.cheques.fetch({
          company_id: companyId,
          direction,
          status,
          bank_account: bankAccount,
          search: debouncedSearch,
          page,
          pageSize
        })
        setItems(toArray(res?.results ?? res?.data ?? res))
        setPagination(parsePagination(res))
      }
    } catch (e) {
      showAlert(`Failed to load cheques: ${e.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, bankAccount, direction, status, debouncedSearch, page, pageSize, isPdc]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPage(1) }, [companyId, bankAccount, direction, status, debouncedSearch])
  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])



  const openPrint = (cheque) => {
    if ((cheque.print_count || 0) > 0) setReprintCheque(cheque)
    else setPrintCheque(cheque)
  }

  // Unposted cheques (DRAFT issued / RECEIVED incoming) can be edited.
  const isEditable = (r) => (r.direction === 'ISSUED' && r.status === 'DRAFT') || (r.direction === 'RECEIVED' && r.status === 'RECEIVED')

  const openEdit = async (r) => {
    if (!uiPermissions.canUpdate) return showAlert('You do not have permission to edit cheques', 'warning')
    try {
      setActionLoading({ id: r.id, key: 'edit' })
      const detail = await chequeApi.cheques.get(r.id)
      setEditCheque(detail?.data ?? detail)
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setActionLoading(null)
    }
  }

  const filtered = items

  const openCreate = (dir) => {
    if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cheques', 'warning')
    setCreateDirection(dir); setShowModal(true)
  }

  const runSimpleAction = async (cheque, key) => {
    try {
      setActionLoading({ id: cheque.id, key })
      await chequeApi.cheques[key](cheque.id)
      showAlert('Done', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setActionLoading(null)
    }
  }

  const handleAction = (cheque, act) => {
    if (act.key === 'deposit') {
      setDepositChoiceCheque(cheque)
    } else if (act.key === 'history') {
      setSelectedHistoryCheque(cheque)
    } else if (act.needs) {
      setAction({ cheque, ...act })
    } else {
      runSimpleAction(cheque, act.key)
    }
  }

  const { columns, actions } = useChequeTableConfig({
    uiPermissions,
    actionLoading,
    setDetailId,
    openPrint,
    openEdit,
    isEditable,
    handleAction,
  })

  const activeFilters = (direction ? 1 : 0) + (status ? 1 : 0)

  return (
    <>
      <div className="px-3 pt-3">
        <FilterContainer activeFilterCount={activeFilters}>
          <Row className="g-2 align-items-end">
            <Col md={3}>
              <UniversalSearchableDropdown
                label="Direction"
                options={DIRECTIONS}
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
                placeholder="All Directions"
                showIcon={false}
              />
            </Col>
            {!isPdc && (
              <Col md={3}>
                <UniversalSearchableDropdown
                  label="Status"
                  options={CHEQUE_STATUSES}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  placeholder="All statuses"
                  showIcon={false}
                />
              </Col>
            )}

          </Row>
          {!isPdc && uiPermissions.canCreate && (
            <Row className="mt-2 justify-content-end">
              <Col md={2} className="text-end">
                <Dropdown className="w-100">
                  <Dropdown.Toggle
                    variant="primary"
                    size="sm"
                    className=" d-inline-flex align-items-center justify-content-center"
                    style={{ height: '31px' }}
                  >
                   <div className="d-flex align-items-center gap-1">
                      <span className="fw-medium">New Cheque</span>
                      <IconifyIcon icon="solar:alt-arrow-down-linear" className=" fs-5" /> 
                    </div>
                  </Dropdown.Toggle>
                  <Dropdown.Menu align="end" className="w-100">
                    <Dropdown.Item onClick={() => openCreate('ISSUED')}>
                      <IconifyIcon icon="solar:arrow-right-down-broken" className="me-2" />Issued (outgoing)
                    </Dropdown.Item>
                    <Dropdown.Item onClick={() => openCreate('RECEIVED')}>
                      <IconifyIcon icon="solar:arrow-left-down-broken" className="me-2" />Received (incoming)
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </Col>
            </Row>
          )}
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
                    {isPdc && (
                      <span className="text-info fw-semibold ms-2 d-inline-flex align-items-center gap-1">
                        • <IconifyIcon icon="solar:info-circle-broken" className="fs-6" />
                        Showing un-cleared post-dated cheques
                      </span>
                    )}
                  </>
                )}
              </small>

              <div className="d-flex align-items-center gap-2">
                {uiPermissions.canAuditViewModel && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    className="d-flex align-items-center gap-1"
                    style={{ height: '38px' }}
                    onClick={() => setShowModelHistory(true)}
                  >
                    <IconifyIcon icon="solar:history-broken" />
                    History
                  </AppButton>
                )}
                <TableSearch
                  value={search}
                  onChange={setSearch}
                  placeholder="Search by Cheque Number, Bank Account, Subsidiary Entity Display"
                  disabled={!companyId}
                />
              </div>
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              actions={actions}
              loading={loading}
              emptyText={isPdc ? 'No post-dated cheques' : 'No cheques'}
              onRowClick={(r) => setDetailId(r.id)}
              rowClassName={() => 'cursor-pointer'}
              srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
            />

            {!loading && pagination.totalPage > 0 && (
              <div className="p-3 border-top">
                <PaginationBar
                  info={pagination}
                  onPage={setPage}
                  pageSize={pageSize}
                  onPageSizeChange={(sz) => { setPageSize(sz); setPage(1) }}
                  disabled={loading}
                />
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <ChequeModal
        show={showModal || !!editCheque}
        direction={editCheque ? editCheque.direction : createDirection}
        cheque={editCheque}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => { setShowModal(false); setEditCheque(null) }}
        onSaved={() => { setShowModal(false); setEditCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => { setAction(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeDetailModal
        chequeId={detailId}
        onHide={() => setDetailId(null)}
        showAlert={showAlert}
      />

      <ChequePrintModal
        cheque={printCheque}
        onHide={() => setPrintCheque(null)}
        onPrinted={() => { setPrintCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeReprintModal
        cheque={reprintCheque}
        onHide={() => setReprintCheque(null)}
        onReprinted={() => { setReprintCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <DepositChoiceModal
        show={!!depositChoiceCheque}
        cheque={depositChoiceCheque}
        companyId={companyId}
        onHide={() => setDepositChoiceCheque(null)}
      />

      <HistoryViewModal
        show={showModelHistory}
        fetchData={() => chequeApi.cheques.getModelHistory()}
        onHide={() => setShowModelHistory(false)}
        modelName={isPdc ? 'PDC Register' : 'Cheque Register'}
      />

      <RecordHistoryModal
        show={!!selectedHistoryCheque}
        fetchData={() => chequeApi.cheques.getHistory(selectedHistoryCheque?.id)}
        onHide={() => setSelectedHistoryCheque(null)}
        modelName={isPdc ? 'PDC Register' : 'Cheque Register'}
      />
    </>
  )
}

export default ChequeTableSection
