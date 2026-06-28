'use client'

import { useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import ModuleStateGuard from '@/components/ModuleStateGuard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { batchApi } from './utils/batchApi'
import BatchFilters from './components/BatchFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useBatchTableConfig } from './hooks/useBatchTableConfig'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import CreateBatchModal from './modals/CreateBatchModal'
import UpdateBatchModal from './modals/UpdateBatchModal'

const BatchPage = () => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('batch', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Utils fetch hook for lookup dropdowns (loads companies and items)
  const {
    initLoading,
    companies = [],
    items = [],
  } = useModuleUtils(
    batchApi.getUtils,
    {
      companies: [],
      items: { default: [], deps: [company] },
    },
    { companyId: company, setCompanyId: setCompany }
  )

  // Format companies and items using useOpt helper hook
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const itemOptions = useOpt(items, 'id', (item) => `${item.name} (${item.sku || 'N/A'})`)

  // 3. Fetch list hook
  const {
    dataList: batches,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchBatches,
  } = useFetchList(batchApi.list, {
    errorMessage: 'Failed to fetch batch records.',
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
    filterKeys: ['item_id'],
  })

  // Selection & modal states
  const [selectedBatch, setSelectedBatch] = useState(null)
  const createModal = useModal()
  const editModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchBatches(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchBatches, initLoading])

  // Form Submission for Create Batch
  const handleCreateBatch = async (data) => {
    setSubmitting(true)
    try {
      await batchApi.create(data)
      showToast('Batch record created successfully.', 'success')
      createModal.hide()
      fetchBatches(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create batch record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Form Submission for Edit Batch (modal)
  const handleUpdateBatch = async (data) => {
    if (!selectedBatch?.id) return
    setSubmitting(true)
    try {
      await batchApi.update(selectedBatch.id, data)
      showToast('Batch record updated successfully.', 'success')
      editModal.hide()
      setSelectedBatch(null)
      fetchBatches(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update batch record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Batch confirmation
  const handleDeleteBatch = async () => {
    if (!selectedBatch?.id) return
    setSubmitting(true)
    try {
      await batchApi.delete(selectedBatch.id)
      showToast('Batch record deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedBatch(null)
      fetchBatches(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete batch record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions, searchPlaceholder } = useBatchTableConfig({
    can,
    onEdit: (row) => {
      setSelectedBatch(row)
      editModal.show()
    },
    onHistory: (row) => {
      setSelectedBatch(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedBatch(row)
      deleteConfirmModal.show()
    },
  })

  return (
    <PageAccessGuard featureName="batch" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Batch"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Batch Management" />
        <Row>
          <Col xl={12}>
            <BatchFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              itemOptions={itemOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />

            <SmartTableSection
              data={batches}
              columns={columns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              emptyText="No Batch Records Found."
              selectCompanyText="Select A Company To Load Batch Records."
            />
          </Col>
        </Row>

        <CreateBatchModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateBatch}
          itemOptions={itemOptions}
          submitting={submitting}
          initialFilters={activeFilters}
        />

        <UpdateBatchModal
          show={editModal.open}
          onHide={() => {
            editModal.hide()
            setSelectedBatch(null)
          }}
          onSubmit={handleUpdateBatch}
          batch={selectedBatch}
          submitting={submitting}
        />

        <ActionConfirmModal
          show={deleteConfirmModal.open}
          onHide={() => {
            deleteConfirmModal.hide()
            setSelectedBatch(null)
          }}
          onConfirm={handleDeleteBatch}
          actionName="Delete"
          variant="danger"
          icon="solar:trash-bin-trash-broken"
          message="Are you sure you want to delete this batch record?"
          itemName={selectedBatch?.batch_number}
          submitting={submitting}
        />

        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={batchApi.getModelHistory}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={() => {
            recordHistoryModal.hide()
            setSelectedBatch(null)
          }}
          fetchData={() => batchApi.getHistory(selectedBatch?.id)}
          modelName={`Batch Number: ${selectedBatch?.batch_number}`}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BatchPage
