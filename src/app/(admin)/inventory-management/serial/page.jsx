'use client'

import { useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { serialApi } from './utils/serialApi'
import SerialFilters from './components/SerialFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useSerialTableConfig } from './hooks/useSerialTableConfig'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import useOpt from '@/hooks/useOpt'
import CreateSerialModal from './modals/CreateSerialModal'
import UpdateSerialModal from './modals/UpdateSerialModal'

const SerialPage = () => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('serial', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Utils fetch hook for lookup dropdowns (loads companies, status options, and items)
  const {
    initLoading,
    companies = [],
    status = {},
  } = useModuleUtils(
    serialApi.getUtils,
    {
      companies: [],
      status: {},
    },
    { companyId: company, setCompanyId: setCompany, useParamsObject: true }
  )

  // Format companies, statuses and items using useOpt helper hook
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(status)
  const itemField = useUtilsOptions(serialApi.getUtils, 'items', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.sku || 'N/A'})`,
    searchParam: 'item_search',
  })
  const itemOptions = itemField.options

  // 3. Fetch list hook
  const {
    dataList: serials,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchSerials,
  } = useFetchList(serialApi.list, {
    errorMessage: 'Failed to fetch serial numbers.',
  })

  // 4. URL filters sync hook
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['item_id', 'status'],
  })

  // Selection & modal states
  const [selectedSerial, setSelectedSerial] = useState(null)
  const createModal = useModal()
  const editModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Inline editing states
  const [editingId, setEditingId] = useState(null)
  const [editingSerialNo, setEditingSerialNo] = useState('')
  const [editingStatus, setEditingStatus] = useState('AVAILABLE')
  const [editingIsActive, setEditingIsActive] = useState(true)
  const [submittingInline, setSubmittingInline] = useState(false)

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchSerials(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchSerials, initLoading])

  // Form Submission for Create Serial
  const handleCreateSerial = async (data) => {
    setSubmitting(true)
    try {
      await serialApi.create(data)
      showToast('Serial number created successfully.', 'success')
      createModal.hide()
      fetchSerials(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create serial number.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Form Submission for Edit Serial (modal)
  const handleUpdateSerial = async (data) => {
    if (!selectedSerial?.id) return
    setSubmitting(true)
    try {
      await serialApi.update(selectedSerial.id, data)
      showToast('Serial number updated successfully.', 'success')
      editModal.hide()
      setSelectedSerial(null)
      fetchSerials(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update serial number.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Form Submission for Inline Edit
  const handleSaveInline = async (id) => {
    if (!editingSerialNo.trim()) {
      showToast('Serial number cannot be empty.', 'warning')
      return
    }
    setSubmittingInline(true)
    try {
      await serialApi.update(id, {
        serial_no: editingSerialNo.trim(),
        status: editingStatus,
        is_active: editingIsActive,
      })
      showToast('Serial number updated successfully.', 'success')
      setEditingId(null)
      fetchSerials(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update serial number.', 'danger')
    } finally {
      setSubmittingInline(false)
    }
  }

  // Delete Serial confirmation
  const handleDeleteSerial = async () => {
    if (!selectedSerial?.id) return
    setSubmitting(true)
    try {
      await serialApi.delete(selectedSerial.id)
      showToast('Serial number deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedSerial(null)
      fetchSerials(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete serial number.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions, searchPlaceholder } = useSerialTableConfig({
    hideItemColumn: false,
    statusOptions,
    editingId,
    setEditingId,
    editingSerialNo,
    setEditingSerialNo,
    editingStatus,
    setEditingStatus,
    editingIsActive,
    setEditingIsActive,
    onSaveInline: handleSaveInline,
    submittingInline,
    onEdit: (row) => {
      setSelectedSerial(row)
      editModal.show()
    },
    onHistory: (row) => {
      setSelectedSerial(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedSerial(row)
      deleteConfirmModal.show()
    },
  })

  return (
    <PageAccessGuard featureName="serial" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Serial"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Serial Number Management" />
        <Row>
          <Col xl={12}>
            <SerialFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              itemOptions={itemOptions}
              itemDropdown={itemField.dropdownProps}
              statusOptions={statusOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />

            <SmartTableSection
              data={serials}
              columns={columns}
              actions={actions}
              can={can}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              emptyText="No Serial Numbers Found."
              selectCompanyText="Select A Company To Load Serial Numbers."
            />
          </Col>
        </Row>

        <CreateSerialModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateSerial}
          itemOptions={itemOptions}
          itemDropdown={itemField.dropdownProps}
          submitting={submitting}
          initialFilters={activeFilters}
        />

        <UpdateSerialModal
          show={editModal.open}
          onHide={() => {
            editModal.hide()
            setSelectedSerial(null)
          }}
          onSubmit={handleUpdateSerial}
          serial={selectedSerial}
          submitting={submitting}
        />

        <ActionConfirmModal
          show={deleteConfirmModal.open}
          onHide={() => {
            deleteConfirmModal.hide()
            setSelectedSerial(null)
          }}
          onConfirm={handleDeleteSerial}
          actionName="Delete"
          variant="danger"
          icon="solar:trash-bin-trash-broken"
          message="Are you sure you want to delete this serial number?"
          itemName={selectedSerial?.serial_no}
          submitting={submitting}
        />

        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={serialApi.getModelHistory}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={() => {
            recordHistoryModal.hide()
            setSelectedSerial(null)
          }}
          fetchData={() => serialApi.getHistory(selectedSerial?.id)}
          modelName={`Serial Number: ${selectedSerial?.serial_no}`}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default SerialPage
