'use client'

import React, { useEffect, useState } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import { batchApi } from '../utils/batchApi'
import { useBatchTableConfig } from '../hooks/useBatchTableConfig'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import CreateBatchModal from '../modals/CreateBatchModal'
import UpdateBatchModal from '../modals/UpdateBatchModal'

const BatchManager = ({
  companyId,
  setCompanyId,
  itemId = null,
  can,
  itemOptions = [],
  itemDropdown = {},
  hideItemColumn = false,
  isActive = true,
  renderSearchActions = null,
  children,
}) => {
  const [submitting, setSubmitting] = useState(false)

  // 1. Fetch list hook
  const {
    dataList: batches,
    pagination,
    loading: tableLoading,
    fetchList: fetchBatches,
  } = useFetchList(batchApi.list, {
    errorMessage: 'Failed to fetch batch records.',
  })

  // 2. URL filters sync hook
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
    selectedCompany: companyId,
    setSelectedCompany: setCompanyId,
    filterKeys: ['item_id'],
  })

  // Selection & modal states
  const [selectedBatch, setSelectedBatch] = useState(null)
  const createModal = useModal()
  const editModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Fetch list whenever company, item, pagination or active filter parameters change
  useEffect(() => {
    if (isActive && companyId) {
      const filters = { ...activeFilters }
      if (itemId) {
        filters.item_id = itemId
      }
      fetchBatches(companyId, pageNo, pageSize, filters)
    }
  }, [isActive, companyId, itemId, pageNo, pageSize, activeFilters, fetchBatches])

  // Form Submission for Create Batch
  const handleCreateBatch = async (data) => {
    setSubmitting(true)
    try {
      await batchApi.create(data)
      showToast('Batch record created successfully.', 'success')
      createModal.hide()
      const filters = { ...activeFilters }
      if (itemId) filters.item_id = itemId
      fetchBatches(companyId, pageNo, pageSize, filters)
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
      const filters = { ...activeFilters }
      if (itemId) filters.item_id = itemId
      fetchBatches(companyId, pageNo, pageSize, filters)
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
      const filters = { ...activeFilters }
      if (itemId) filters.item_id = itemId
      fetchBatches(companyId, pageNo, pageSize, filters)
    } catch (err) {
      showToast(err.message || 'Failed to delete batch record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions, searchPlaceholder } = useBatchTableConfig({
    hideItemColumn,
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
    <>
      {/* Render filters / header slot */}
      {typeof children === 'function'
        ? children({
            activeFilters,
            handleFilterChange,
            handleResetFilter,
            searchText,
            setSearchText,
            createModal,
            modelHistoryModal,
            handleCompanyChange,
          })
        : children}

      <SmartTableSection
        data={batches}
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
        company={companyId}
        emptyText="No Batch Records Found."
        selectCompanyText="Select A Company To Load Batch Records."
        searchActions={renderSearchActions?.({ createModal, modelHistoryModal })}
        label="Batch List"
      />

      <CreateBatchModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateBatch}
        itemOptions={itemOptions}
        itemDropdown={itemDropdown}
        submitting={submitting}
        fixedItemId={itemId}
        initialFilters={itemId ? {} : activeFilters}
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
    </>
  )
}

export default BatchManager
