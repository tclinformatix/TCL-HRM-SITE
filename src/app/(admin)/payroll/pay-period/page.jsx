'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'

import { payPeriodApi } from './utils/payPeriodApi'
import { usePayPeriodTableConfig } from './hooks/usePayPeriodTableConfig'
import PayPeriodFilters from './components/PayPeriodFilters'
import CreatePayPeriodModal from './modals/CreatePayPeriodModal'
import EditPayPeriodModal from './modals/EditPayPeriodModal'
import GeneratePeriodsModal from './modals/GeneratePeriodsModal'
import BulkStatusUpdateModal from './modals/BulkStatusUpdateModal'
import ViewPayPeriodModal from './modals/ViewPayPeriodModal'

const PayPeriodPage = () => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('pay-period', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Company state & choices loading
  const [company, setCompany] = useState(() => searchParams.get('company') || '')
  const [choices, setChoices] = useState({
    status: {},
  })

  // 2. Global Company Filter
  const {
    companies,
    loading: initLoading,
  } = useCompanyFilter(
    async () => {
      try {
        const res = await payPeriodApi.getUtils('true')
        if (res) {
          if (res.status) {
            setChoices({ status: res.status })
          }
          return res.companies || []
        }
      } catch (err) {
        console.error('Error fetching pay period utils:', err)
      }
      return []
    },
    {
      onCompanySelected: (id) => {
        setCompany(id)
      },
    }
  )

  // 3. Module filters (search, status) sync
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange: handleCompanyFilterChange,
    handlePageChange,
    handlePageSizeChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['status'],
    defaultPageSize: 20,
  })

  // 4. Fetch list hook
  const {
    dataList: payPeriods,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchPayPeriods,
  } = useFetchList(payPeriodApi.list, {
    errorMessage: 'Failed to fetch pay periods.',
  })

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchPayPeriods(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchPayPeriods, initLoading])

  // Selection state for selection mode
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])

  // Reset selection when changing selection mode or company context
  useEffect(() => {
    setSelectedIds([])
  }, [isSelectionMode, company])

  // Selection handlers
  const handleSelectRow = useCallback((id, checked) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id])
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id))
    }
  }, [])

  const handleSelectAll = useCallback(
    (checked) => {
      if (checked) {
        const allIds = payPeriods.map((p) => p.id)
        setSelectedIds((prev) => Array.from(new Set([...prev, ...allIds])))
      } else {
        const currentIds = payPeriods.map((p) => p.id)
        setSelectedIds((prev) => prev.filter((id) => !currentIds.includes(id)))
      }
    },
    [payPeriods]
  )

  const isAllSelected = useMemo(() => {
    if (!payPeriods || payPeriods.length === 0) return false
    return payPeriods.every((p) => selectedIds.includes(p.id))
  }, [payPeriods, selectedIds])

  // Modals state
  const createModal = useModal()
  const generateModal = useModal()
  const bulkStatusModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const [editingRecord, setEditingRecord] = useState(null)
  const [viewingRecordId, setViewingRecordId] = useState(null)

  // Clicking a period opens its detail page — the period is payroll's entry point, and the
  // dashboard there shows the runs, totals and disbursement state the modal never could.
  const handleOpenDetail = (record) => {
    router.push(`/payroll/pay-period/${record.id}`)
  }

  // The modal stays, reachable from the row's View action, for a quick look at the
  // period's own fields without leaving the list.
  const handleOpenView = (record) => {
    setViewingRecordId(record.id)
    viewModal.show()
  }

  const handleCloseView = () => {
    viewModal.hide()
    setViewingRecordId(null)
  }

  const handleOpenEdit = (record) => {
    setEditingRecord(record)
    editModal.show()
  }

  const handleCloseEdit = () => {
    editModal.hide()
    setEditingRecord(null)
  }

  // 5. Standard Record Actions (Delete, Auditing)
  const recordActions = useRecordActions({
    modelName: 'Pay Period',
    selectedCompany: company,
    deleteApiFn: payPeriodApi.delete,
    historyApiFn: payPeriodApi.getHistory,
    modelHistoryApiFn: payPeriodApi.getModelHistory,
    recordLabel: (row) => row?.period_name || `#${row?.id}`,
    onDeleteSuccess: () => {
      fetchPayPeriods(company, pageNo, pageSize, activeFilters)
    },
  })

  // 6. Table configuration
  const { columns, actions, searchPlaceholder } = usePayPeriodTableConfig({
    onView: handleOpenView,
    onEdit: handleOpenEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    isSelectionMode,
    selectedIds,
    onSelectRow: handleSelectRow,
    isAllSelected,
    onSelectAll: handleSelectAll,
  })

  // Form Submissions
  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      await payPeriodApi.create(data)
      showToast('Pay period created successfully.', 'success')
      createModal.hide()
      fetchPayPeriods(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create pay period.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (id, data) => {
    setSubmitting(true)
    try {
      await payPeriodApi.update(id, data)
      showToast('Pay period updated successfully.', 'success')
      handleCloseEdit()
      fetchPayPeriods(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update pay period.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGenerate = async (data) => {
    setSubmitting(true)
    try {
      await payPeriodApi.generatePeriods(data)
      showToast('Pay periods generated successfully.', 'success')
      generateModal.hide()
      fetchPayPeriods(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to generate pay periods.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBulkStatusUpdate = async (status) => {
    setSubmitting(true)
    try {
      await payPeriodApi.bulkStatusUpdate({
        period_ids: selectedIds,
        status: status,
      })
      showToast('Selected pay periods updated successfully.', 'success')
      bulkStatusModal.hide()
      setSelectedIds([])
      setIsSelectionMode(false)
      fetchPayPeriods(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to bulk update status.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Parse status choices to key-value options list
  const statusOptions = useMemo(() => {
    return Object.entries(choices.status || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [choices.status])

  return (
    <PageAccessGuard featureName="pay-period" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Payroll Management"
        title="Pay Period"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title="Pay Periods" />

        <Row>
          <Col xl={12}>
            <PayPeriodFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyFilterChange}
              statusOptions={statusOptions}
              status={activeFilters.status || ''}
              onStatusChange={(value) => handleFilterChange('status', value)}
              onResetFilters={handleClearFilters}
              isResetDisabled={!searchText && activeFilterCount === 0}
              canCreate={can.create}
              onCreateClick={createModal.show}
              onGenerateClick={generateModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              isSelectionMode={isSelectionMode}
              onToggleSelectionMode={() => setIsSelectionMode((prev) => !prev)}
              selectedCount={selectedIds.length}
              onBulkStatusUpdateClick={bulkStatusModal.show}
            />

            <SmartTableSection
              data={payPeriods}
              columns={columns}
              actions={actions}
              can={can}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={handlePageChange}
              company={company}
              onRowClick={handleOpenDetail}
              emptyText="No Pay Period Records Found."
              selectCompanyText="Select A Company To Load Pay Period Records."
            />
          </Col>
        </Row>

        <CreatePayPeriodModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          companyId={company}
          statusOptions={statusOptions}
          submitting={submitting}
        />

        <EditPayPeriodModal
          show={editModal.open}
          onHide={handleCloseEdit}
          onSubmit={handleUpdate}
          record={editingRecord}
          companies={companies}
          statusOptions={statusOptions}
          submitting={submitting}
        />

        <GeneratePeriodsModal
          show={generateModal.open}
          onHide={generateModal.hide}
          onSubmit={handleGenerate}
          companies={companies}
          companyId={company}
          submitting={submitting}
        />

        <BulkStatusUpdateModal
          show={bulkStatusModal.open}
          onHide={bulkStatusModal.hide}
          onSubmit={handleBulkStatusUpdate}
          selectedCount={selectedIds.length}
          statusOptions={statusOptions}
          submitting={submitting}
        />

        <ViewPayPeriodModal
          show={viewModal.open}
          onHide={handleCloseView}
          recordId={viewingRecordId}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default PayPeriodPage
