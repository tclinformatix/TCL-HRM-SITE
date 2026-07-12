import { useState, useEffect } from 'react'
import { InputGroup, Form, Col, Row, Alert, Card, CardHeader, CardBody } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { fxRateApi, currencyApi } from '../utils/accountingConfigApi'
import FxRateModal from '../modals/FxRateModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useFxRateTableConfig } from '../hooks/useFxRateTableConfig'
import PaginationBar from '@/components/table/PaginationBar'


const FxRateTab = ({ uiPermissions, showAlert, companyId, companyOptions = [], onCompanyChange = () => {} }) => {
  // State Management
  const [loading, setLoading] = useState(true)
  const [fxRates, setFxRates] = useState([])
  const [filteredFxRates, setFilteredFxRates] = useState([])
  const [currencies, setCurrencies] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCurrency, setFilterCurrency] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  // Pagination State
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [pagination, setPagination] = useState({
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
})

  // Modal States
  const [showModal, setShowModal] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedFxRate, setSelectedFxRate] = useState(null)

  // Delete Modal States
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [fxRateToDelete, setFxRateToDelete] = useState(null)

  // History Modal States
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false)

  // Fetch currencies for dropdown
  const fetchCurrencies = async () => {
    if (!companyId) return

    try {
      const data = await currencyApi.getAll(companyId, 100, 1)
      setCurrencies(data?.results || [])
    } catch (error) {
      console.error('Failed to fetch currencies:', error)
    }
  }

  // Fetch FX rates
  const fetchFxRates = async () => {
    if (!companyId) return

    try {
      setLoading(true)
      const data = await fxRateApi.getAll(companyId, pageSize, page)
      setFxRates(data?.results || [])
      setPagination({
        currentPage: data?.current_page || 1,
        totalPage: data?.total_pages || 1,
        totalRecords: data?.count || 0
      })
    } catch (error) {
      showAlert(`Failed to load FX rates: ${error.message}`, 'danger')
    } finally {
      setLoading(false)
    }
  }

  const fetchHistory = async (historyId = null) => {
    return historyId ? await fxRateApi.getHistory(historyId) : await fxRateApi.getHistory()
  }

  useEffect(() => {
    setPage(1)
  }, [companyId])

  useEffect(() => {
    if (uiPermissions.canView && companyId) {
      fetchCurrencies()
      fetchFxRates()
    }
  }, [uiPermissions.canView, companyId, pageSize, page])

  // Filter FX rates
  useEffect(() => {
    let filtered = fxRates

    // Filter by currency
    if (filterCurrency) {
      filtered = filtered.filter((rate) => rate.from_currency_code === filterCurrency || rate.to_currency_code === filterCurrency)
    }

    // Filter by search
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (rate) =>
          rate.from_currency_code?.toLowerCase().includes(searchLower) ||
          rate.to_currency_code?.toLowerCase().includes(searchLower) ||
          rate.company_name?.toLowerCase().includes(searchLower) ||
          rate.rate?.toString().includes(searchLower),
      )
    }

    setFilteredFxRates(filtered)
  }, [fxRates, searchTerm, filterCurrency])

  // Modal Handlers
  const handleShowModal = (mode, fxRate = null) => {
    if (mode === 'create' && !uiPermissions.canCreate) {
      showAlert('You do not have permission to create FX rates', 'warning')
      return
    }
    if (mode === 'edit' && !uiPermissions.canUpdate) {
      showAlert('You do not have permission to update FX rates', 'warning')
      return
    }

    setModalMode(mode)
    setSelectedFxRate(fxRate)
    setModalError('')
    setShowModal(true)
  }

  const handleShowHistoryModal = () => {
    if (!uiPermissions.canAuditViewModel) {
      showAlert('You do not have permission to view history', 'warning')
      return
    }
    setShowHistoryModal(true)
  }

  const handleShowRecordHistoryModal = (fxRate = null) => {
    if (!uiPermissions.canAuditView) {
      showAlert('You do not have permission to view history', 'warning')
      return
    }
    setSelectedFxRate(fxRate)
    setModalError('')
    setShowRecordHistoryModal(true)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    setSelectedFxRate(null)
    setModalMode('create')
    setModalError('')
  }

  const handleSave = async (formData) => {
    try {
      setSubmitting(true)
      setModalError('')

      // Add company_id to formData
      const dataWithCompany = {
        ...formData,
        company: companyId,
      }

      if (modalMode === 'create') {
        await fxRateApi.create(dataWithCompany)
        showAlert('FX rate created successfully', 'success')
      } else if (modalMode === 'edit') {
        await fxRateApi.update(selectedFxRate.id, dataWithCompany)
        showAlert('FX rate updated successfully', 'success')
      }
      await fetchFxRates()
      handleCloseModal()
    } catch (error) {
      setModalError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Modal Handlers
  const handleShowDeleteModal = (fxRate) => {
    if (!uiPermissions.canDelete) {
      showAlert('You do not have permission to delete FX rates', 'warning')
      return
    }
    setFxRateToDelete(fxRate)
    setShowDeleteModal(true)
  }

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false)
    setFxRateToDelete(null)
  }

  const handleConfirmDelete = async () => {
    try {
      setSubmitting(true)
      await fxRateApi.delete(fxRateToDelete.id)
      showAlert('FX rate deleted successfully', 'success')
      await fetchFxRates()
      handleCloseDeleteModal()
    } catch (error) {
      showAlert(`Failed to delete FX rate: ${error.message}`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useFxRateTableConfig({
    canUpdate: uiPermissions.canUpdate,
    canDelete: uiPermissions.canDelete,
    canAuditView: uiPermissions.canAuditView,
    submitting,
    handleShowModal,
    handleShowDeleteModal,
    handleShowRecordHistoryModal
  })

  const tablePermissions = {
    view: uiPermissions.canView,
    create: uiPermissions.canCreate,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  }

  const currencyOptions = currencies.map((currency) => ({
    value: currency.code,
    label: `${currency.code} - ${currency.name}`
  }))

  const activeFilterCount = (filterCurrency ? 1 : 0);
  const canResetFilter = filterCurrency || searchTerm

  return (
    <>
      {/* Filters and Actions */}
      <Card className="mb-3 border">
        <CardHeader className="py-2 border-bottom bg-transparent">
          <div className="d-flex justify-content-between align-items-center">
            <span className="fw-medium d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
              Filters
              {activeFilterCount > 0 && (
                <span className="badge bg-primary rounded-pill">
                  {activeFilterCount}
                </span>
              )}
            </span>
          </div>
        </CardHeader>
        <CardBody className="py-2">
          <Row className="g-2 align-items-stretch">
            {/* Company */}
            <Col xs={12} sm={6} md={4} className="d-flex">
              <UniversalSearchableDropdown
                className="h-100 w-100 d-flex flex-column"
                options={companyOptions}
                value={companyId}
                label="Company"
                onChange={(e) => onCompanyChange(e.target.value)}
                placeholder="Select Company"
                showIcon={false}
                required
              />
            </Col>
            {/* Currency */}
            <Col xs={12} sm={6} md={4} className="d-flex">
              <UniversalSearchableDropdown
                className="h-100 w-100 d-flex flex-column"
                options={currencyOptions}
                value={filterCurrency}
                label="Currency"
                onChange={(e) => setFilterCurrency(e.target.value)}
                placeholder="All Currencies"
                showIcon={false}
                disabled={!companyId}
              />
            </Col>
          </Row>

          <Row className="mt-2">
            <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
              {uiPermissions.canCreate && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleShowModal('create')}
                  disabled={submitting || !companyId || currencies.length < 2}
                  className="d-inline-flex align-items-center gap-1"
                  style={{ height: 38 }}
                >
                  <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                  Add FX Rate
                </Button>
              )}
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => {
                  setFilterCurrency('')
                  setSearchTerm('')
                }}
                disabled={!canResetFilter || !companyId}
                style={{ height: 38 }}
                className="d-inline-flex align-items-center"
              >
                <IconifyIcon icon="solar:restart-broken" className="" /> Reset
              </Button>
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={handleShowHistoryModal}
                disabled={submitting || !companyId}
                style={{ height: 38 }}
              />
            </Col>
          </Row>
        </CardBody>
      </Card>

      {/* Warning if not enough currencies */}
      {companyId && currencies.length < 2 && !loading && (
        <div className="p-3">
          <Alert variant="warning">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
            You need at least 2 currencies to create FX rates. Please add currencies first.
          </Alert>
        </div>
      )}

      {/* Table Section */}
      <Card className="border">
        <CardHeader className="py-2 border-bottom bg-transparent">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <small className="text-muted">
              {companyId && !loading && (
                <>
                  Showing <span className="fw-semibold text-dark">{filteredFxRates.length}</span> of{' '}
                  <span className="fw-semibold text-dark">{pagination.totalRecords}</span> FX rates
                </>
              )}
            </small>

            <div style={{
 maxWidth: 320,
width: '100%' 
}}>
              <InputGroup>
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  placeholder="Search FX rates..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  disabled={!companyId}
                />
                {searchTerm && (
                  <Button variant="outline-secondary" onClick={() => setSearchTerm('')} disabled={!companyId}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </Button>
                )}
              </InputGroup>
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <TableView
            data={companyId ? filteredFxRates : []}
            columns={columns}
            actions={actions}
            can={tablePermissions}
            loading={companyId && loading}
            bordered
            underlineColumn="serial"
            onRowClick={(record) => handleShowModal('view', record)}
            emptyText={
              !companyId
                ? 'Please select a company to view FX rates.'
                : searchTerm || filterCurrency
                ? 'No FX rates match your search criteria.'
                : 'No foreign exchange rates have been configured yet.'
            }
            emptyAction={
              uiPermissions.canCreate && fxRates.length === 0 && currencies.length >= 2 && companyId
                ? {
                    label: 'Add First FX Rate',
                    icon: 'solar:plus-broken',
                    variant: 'primary',
                    onClick: () => handleShowModal('create')
                  }
                : null
            }
          />
          {companyId && !loading && pagination.totalRecords > 0 && (
            <div className="p-3 border-top">
              <PaginationBar
                info={pagination}
                onPage={setPage}
                pageSize={pageSize}
                onPageSizeChange={setPageSize}
              />
            </div>
          )}
        </CardBody>
      </Card>

      {/* FX Rate Modal */}
      <FxRateModal
        show={showModal}
        mode={modalMode}
        fxRate={selectedFxRate}
        currencies={currencies}
        onHide={handleCloseModal}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        show={showDeleteModal}
        onHide={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
        title="Delete FX Rate"
        message="Are you sure you want to delete this FX rate?"
        itemName={fxRateToDelete ? `${fxRateToDelete.from_currency_code}/${fxRateToDelete.to_currency_code}` : ''}
        submitting={submitting}
      />

      {/* History View Modal*/}
      <HistoryViewModal show={showHistoryModal} fetchData={fetchHistory} onHide={() => setShowHistoryModal(false)} />

      <RecordHistoryModal
        show={showRecordHistoryModal}
        fetchData={() => fetchHistory(selectedFxRate.id)}
        onHide={() => {
          setShowRecordHistoryModal(false)
          setSelectedFxRate(null)
        }}
        modelName="Fix Rate Configuration"
      />
    </>
  )
}

export default FxRateTab
