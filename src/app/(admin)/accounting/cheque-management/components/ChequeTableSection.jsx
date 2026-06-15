import { useState, useEffect, useMemo, useCallback } from 'react'
import { Badge, Button, Card, CardHeader, CardBody, Dropdown, Form, InputGroup, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import FilterContainer from '@/components/FilterContainer'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useChequeTableConfig } from '../hooks/useChequeTableConfig'
import ChequeModal from '../modals/ChequeModal'
import ChequeActionModal from '../modals/ChequeActionModal'
import ChequeDetailModal from '../modals/ChequeDetailModal'
import ChequePrintModal from '../modals/ChequePrintModal'
import ChequeReprintModal from '../modals/ChequeReprintModal'
import { chequeApi } from '../utils/chequeApi'
import { chequePrintApi } from '../utils/chequePrintApi'
import { toArray, parsePagination, fmt, STATUS_COLORS, allowedActions, DIRECTIONS, CHEQUE_STATUSES } from '../utils/helper'

/**
 * Cheque register (mode="register") and post-dated-cheque register (mode="pdc").
 * Owns create, lifecycle transitions, and a detail drill-down with cross-links.
 */
const ChequeTableSection = ({ mode = 'register', companyId, bankAccount, bankAccounts, uiPermissions, showAlert }) => {
  const isPdc = mode === 'pdc'

  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [direction, setDirection] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [subsidiaryEntity, setSubsidiaryEntity] = useState('')
  const [payeeName, setPayeeName] = useState('')
  const [drawerName, setDrawerName] = useState('')
  const [subsidiaryEntities, setSubsidiaryEntities] = useState([])

  const [showModal, setShowModal] = useState(false)
  const [createDirection, setCreateDirection] = useState('ISSUED')
  const [editCheque, setEditCheque] = useState(null)

  const [action, setAction] = useState(null) // { cheque, key, needs, label }
  const [detailId, setDetailId] = useState(null)
  const [printCheque, setPrintCheque] = useState(null)
  const [reprintCheque, setReprintCheque] = useState(null)
  const [templates, setTemplates] = useState([])
  const [busy, setBusy] = useState(false)

  // Load subsidiary entities whenever the company changes.
  useEffect(() => {
    if (!companyId) {
      setSubsidiaryEntities([])
      return
    }
    ;(async () => {
      try {
        const res = await chequeApi.lookups.subsidiaryEntities(companyId)
        setSubsidiaryEntities(toArray(res?.results ?? res?.data ?? res))
      } catch (err) {
        setSubsidiaryEntities([])
      }
    })()
  }, [companyId])

  const subsidiaryOptions = useMemo(() => {
    return [
      { value: '', label: 'All entities' },
      ...subsidiaryEntities.map((e) => ({
        value: String(e.id),
        label: e.name || e.entity_name || e.id
      }))
    ]
  }, [subsidiaryEntities])

  const fetchData = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      if (isPdc) {
        const res = await chequeApi.cheques.pdcRegister({ company_id: companyId, direction })
        setItems(toArray(res?.results ?? res?.data ?? res))
        setPagination({ currentPage: 1, totalPage: 1, totalRecords: 0 })
      } else {
        const res = await chequeApi.cheques.fetch({
          company_id: companyId,
          direction,
          status,
          bank_account: bankAccount,
          search,
          subsidiary_entity: subsidiaryEntity,
          payee_name: payeeName,
          drawer_name: drawerName,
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
  }, [companyId, bankAccount, direction, status, search, subsidiaryEntity, payeeName, drawerName, page, pageSize, isPdc]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPage(1) }, [companyId, bankAccount, direction, status, search, subsidiaryEntity, payeeName, drawerName])
  useEffect(() => { if (uiPermissions.canView) fetchData() }, [fetchData, uiPermissions.canView])

  // Templates power the print/reprint dialogs (loaded once per company).
  useEffect(() => {
    if (!companyId) return
    chequePrintApi.templates.fetch(companyId)
      .then((res) => setTemplates(toArray(res?.data ?? res?.results ?? res)))
      .catch(() => setTemplates([]))
  }, [companyId])

  const openPrint = (cheque) => {
    if ((cheque.print_count || 0) > 0) setReprintCheque(cheque)
    else setPrintCheque(cheque)
  }

  // Unposted cheques (DRAFT issued / RECEIVED incoming) can be edited.
  const isEditable = (r) => (r.direction === 'ISSUED' && r.status === 'DRAFT') || (r.direction === 'RECEIVED' && r.status === 'RECEIVED')

  const openEdit = async (r) => {
    if (!uiPermissions.canUpdate) return showAlert('You do not have permission to edit cheques', 'warning')
    try {
      setBusy(true)
      const detail = await chequeApi.cheques.get(r.id)
      setEditCheque(detail?.data ?? detail)
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const filtered = items

  const openCreate = (dir) => {
    if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cheques', 'warning')
    setCreateDirection(dir); setShowModal(true)
  }

  const runSimpleAction = async (cheque, key) => {
    try {
      setBusy(true)
      await chequeApi.cheques[key](cheque.id)
      showAlert('Done', 'success')
      await fetchData()
    } catch (e) {
      showAlert(e.message, 'danger')
    } finally {
      setBusy(false)
    }
  }

  const handleAction = (cheque, act) => {
    if (act.needs) setAction({ cheque, ...act })
    else runSimpleAction(cheque, act.key)
  }

  const columns = useChequeTableConfig({
    uiPermissions,
    busy,
    setDetailId,
    openPrint,
    openEdit,
    isEditable,
    handleAction,
  })

  const activeFilters = (direction ? 1 : 0) + (status ? 1 : 0) + (subsidiaryEntity ? 1 : 0) + (payeeName ? 1 : 0) + (drawerName ? 1 : 0)

  return (
    <>
      <div className="px-3 pt-3">
        <FilterContainer activeFilterCount={activeFilters}>
          <Row className="g-2 align-items-end">
            <Col md={2}>
              <UniversalSearchableDropdown
                label="Direction"
                options={DIRECTIONS}
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
                placeholder="All directions"
                showIcon={false}
              />
            </Col>
            {!isPdc && (
              <Col md={2}>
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
            <Col md={isPdc ? 3 : 4}>
              <UniversalSearchableDropdown
                label="Subsidiary Entity"
                options={subsidiaryOptions}
                value={subsidiaryEntity}
                onChange={(e) => setSubsidiaryEntity(e.target.value)}
                placeholder="All entities"
                showIcon={false}
              />
            </Col>
            <Col md={2}>
              <Form.Group>
                <Form.Label className="small fw-semibold text-muted">Payee Name</Form.Label>
                <Form.Control
                  size="sm"
                  type="text"
                  placeholder="Payee name..."
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                />
              </Form.Group>
            </Col>
            <Col md={2}>
              <Form.Group>
                <Form.Label className="small fw-semibold text-muted">Drawer Name</Form.Label>
                <Form.Control
                  size="sm"
                  type="text"
                  placeholder="Drawer name..."
                  value={drawerName}
                  onChange={(e) => setDrawerName(e.target.value)}
                />
              </Form.Group>
            </Col>
            {isPdc && (
              <Col md={3}>
                <Badge bg="info" className="p-2 w-100 text-start">
                  <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                  Showing un-cleared post-dated cheques
                </Badge>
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
                    <IconifyIcon icon="solar:plus-broken" className="me-1" /> New Cheque
                  </Dropdown.Toggle>
                  <Dropdown.Menu align="end" className="w-100">
                    <Dropdown.Item onClick={() => openCreate('ISSUED')}>
                      <IconifyIcon icon="solar:arrow-right-up-broken" className="me-2" />Issued (outgoing)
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
                  </>
                )}
              </small>

              <div className="d-flex gap-2 align-items-center">
                <div style={{ maxWidth: 350, width: '100%' }}>
                  <InputGroup size="sm">
                    <InputGroup.Text className="bg-light border-end-0">
                      <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                    </InputGroup.Text>
                    <Form.Control
                      className="border-start-0 bg-light"
                      placeholder="Search by cheque no, party or bank A/C…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                      <Button variant="outline-secondary" size="sm" onClick={() => setSearch('')}>
                        <IconifyIcon icon="solar:close-circle-broken" />
                      </Button>
                    )}
                  </InputGroup>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardBody className="p-0">
            <TableView
              data={filtered}
              columns={columns}
              loading={loading}
              emptyText={isPdc ? 'No post-dated cheques' : 'No cheques'}
              onRowClick={(r) => setDetailId(r.id)}
              rowClassName={() => 'cursor-pointer'}
              srStartsFrom={Number((pagination.currentPage - 1) * pageSize)}
            />

            {!isPdc && !loading && pagination.totalPage > 0 && (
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
        templates={templates}
        onHide={() => setPrintCheque(null)}
        onPrinted={() => { setPrintCheque(null); fetchData() }}
        showAlert={showAlert}
      />

      <ChequeReprintModal
        cheque={reprintCheque}
        templates={templates}
        onHide={() => setReprintCheque(null)}
        onReprinted={() => { setReprintCheque(null); fetchData() }}
        showAlert={showAlert}
      />
    </>
  )
}

export default ChequeTableSection
