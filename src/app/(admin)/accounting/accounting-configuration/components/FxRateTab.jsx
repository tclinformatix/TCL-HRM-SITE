import { useState, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { keepSameCompanyData } from '../shared/normalize'
import { InputGroup, Form, Col, Row, Alert, Card, CardHeader, CardBody } from 'react-bootstrap'
import {
  ActionConfirmModal,
  AppButton as Button,
  HistoryViewModal,
  IconifyIcon,
  PaginationBar,
  RecordHistoryModal,
  TableView,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
} from '@/core'
import { fxRateApi, currencyApi } from '../utils/accountingConfigApi'
import FxRateModal from '../modals/FxRateModal'
import { useFxRateTableConfig } from '../hooks/useFxRateTableConfig'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const FxRateTab = ({ uiPermissions, showAlert, companyId, onChanged }) => {
  // State Management
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCurrency, setFilterCurrency] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')

  // Pagination State
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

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

  const { data: currenciesData } = useQuery({
    queryKey: ['accounting-config-fx-currencies', companyId],
    queryFn: () => currencyApi.getAll(companyId, 100, 1),
    enabled: Boolean(uiPermissions.canView && companyId),
  })

  const {
    data: fxRatesData,
    isLoading: loading,
    error: queryError,
    refetch: refetchFxRates,
  } = useQuery({
    queryKey: ['accounting-config-fx-rates', companyId, page, pageSize],
    queryFn: () => fxRateApi.getAll(companyId, pageSize, page),
    enabled: Boolean(uiPermissions.canView && companyId),
    placeholderData: keepSameCompanyData(companyId),
  })

  useEffect(() => {
    if (queryError) {
      showAlert(`Failed to load FX rates: ${queryError.message}`, 'danger')
    }
  }, [queryError, showAlert])

  const currencies = useMemo(() => currenciesData?.results || [], [currenciesData])
  const fxRates = useMemo(() => fxRatesData?.results || [], [fxRatesData])
  const pagination = useMemo(() => ({
    currentPage: fxRatesData?.current_page || 1,
    totalPage: fxRatesData?.total_pages || 1,
    totalRecords: fxRatesData?.count || 0,
  }), [fxRatesData])

  const fetchHistory = async (historyId = null) => {
    return historyId ? await fxRateApi.getHistory(historyId) : await fxRateApi.getHistory()
  }

  useEffect(() => {
    setPage(1)
  }, [companyId])

  const filteredFxRates = useMemo(() => {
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

    return filtered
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

  const handleSave = async (formData, form) => {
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
      await refetchFxRates()
      onChanged?.()
      handleCloseModal()
    } catch (error) {
      const msg = handleFormError(error, form, {
        fallbackMessage: 'Failed to save FX rate',
        toast: false,
      })
      setModalError(msg)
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
      await refetchFxRates()
      onChanged?.()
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

  const appliedFilters = useMemo(() => {
    const list = []
    if (filterCurrency) {
      const currLabel = currencyOptions.find((o) => o.value === filterCurrency)?.label || filterCurrency
      list.push({ key: 'currency', label: 'Currency', value: currLabel })
    }
    return list
  }, [filterCurrency, currencyOptions])

  const activeFilterCount = (filterCurrency ? 1 : 0);
  const canResetFilter = filterCurrency || searchTerm

  const handleRemoveFilter = (key) => {
    if (key === 'currency') {
      setFilterCurrency('')
    }
  }

  const handleResetFilters = () => {
    setFilterCurrency('')
    setSearchTerm('')
  }

  return (
    <>
      {/* Filters and Actions */}
      <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={handleRemoveFilter}
        onClearFilters={handleResetFilters}
      >
        <Row className="g-2 align-items-stretch">
          {/* Currency */}
          <Col xs={12} sm={6} md={4} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={currencyOptions}
              value={filterCurrency}
              label="Currency"
              onChange={(e) => setFilterCurrency(readEventValue(e))}
              placeholder="All Currencies"
              showIcon={false}
              disabled={!companyId}
            />
          </Col>
        </Row>

        <FilterActionButtons
          showCreate={uiPermissions.canCreate}
          onCreate={() => handleShowModal('create')}
          createLabel="Add FX Rate"
          createDisabled={submitting || !companyId || currencies.length < 2}
          showReset={true}
          onReset={handleResetFilters}
          resetDisabled={!canResetFilter || !companyId}
          showHistory={uiPermissions.canAuditViewModel}
          onHistory={handleShowHistoryModal}
          historyDisabled={submitting || !companyId}
        />
      </FilterContainer>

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

            <div style={{ maxWidth: 320, width: '100%' }}>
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
      <ActionConfirmModal
        show={showDeleteModal}
        onHide={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        actionTimeName="Deleting..."
        variant="danger"
        icon="solar:trash-bin-minimalistic-broken"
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
