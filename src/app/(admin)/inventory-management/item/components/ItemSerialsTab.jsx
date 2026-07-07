'use client'

import { useEffect, useMemo, useState } from 'react'
import { CardHeader } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { serialApi } from '@/app/(admin)/inventory-management/serial/utils/serialApi'
import { useSerialTableConfig } from '@/app/(admin)/inventory-management/serial/hooks/useSerialTableConfig'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import CreateSerialModal from '@/app/(admin)/inventory-management/serial/modals/CreateSerialModal'
import UpdateSerialModal from '@/app/(admin)/inventory-management/serial/modals/UpdateSerialModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const ItemSerialsTab = ({ companyId, itemId, isActive = true }) => {
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('serial', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Fetch status options dynamically from serial utils API response
  const {
    status = {},
  } = useModuleUtils(
    serialApi.getUtils,
    {
      status: {},
    },
    { skipMount: false }
  )

  const statusOptions = useMemo(() => {
    return Object.entries(status || {}).map(([value, label]) => ({
      value,
      label,
    }))
  }, [status])

  // 2. Fetch list hook
  const {
    dataList: serials,
    pagination,
    loading: tableLoading,
    fetchList: fetchSerials,
  } = useFetchList(serialApi.list, {
    errorMessage: 'Failed to fetch serial numbers.',
  })

  // 3. URL filters sync hook
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    filterKeys: ['item_id'],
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

  // Fetch list whenever company, item, pagination or active filter parameters change
  useEffect(() => {
    if (isActive && companyId && itemId) {
      fetchSerials(companyId, pageNo, pageSize, { ...activeFilters, item_id: itemId })
    }
  }, [isActive, companyId, itemId, pageNo, pageSize, activeFilters, fetchSerials])

  // Form Submission for Create Serial
  const handleCreateSerial = async (payload) => {
    setSubmitting(true)
    try {
      await serialApi.create(payload)
      showToast('Serial number created successfully.', 'success')
      createModal.hide()
      fetchSerials(companyId, pageNo, pageSize, { ...activeFilters, item_id: itemId })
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
      fetchSerials(companyId, pageNo, pageSize, { ...activeFilters, item_id: itemId })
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
      fetchSerials(companyId, pageNo, pageSize, { ...activeFilters, item_id: itemId })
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
      fetchSerials(companyId, pageNo, pageSize, { ...activeFilters, item_id: itemId })
    } catch (err) {
      showToast(err.message || 'Failed to delete serial number.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions, searchPlaceholder } = useSerialTableConfig({
    can,
    hideItemColumn: true,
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

  if (permissionsLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking Serial Permissions...
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Serial Number" onBack={() => {}} />
  }

  return (
    <>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between bg-light-subtle">
        <h6 className="mb-0 text-muted fs-13">Serial Numbers</h6>
        <div className="d-flex align-items-center gap-2">
          {can.create && (
            <AppButton
              variant="soft-primary"
              size="sm"
              onClick={createModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId || !itemId}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Serial
            </AppButton>
          )}
          {can.auditViewModel && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              onClick={modelHistoryModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId}>
              <IconifyIcon icon="solar:history-broken" className="fs-16" />
              History
            </AppButton>
          )}
        </div>
      </CardHeader>

      <SmartTableSection
        data={serials}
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
        company={companyId}
        emptyText="No Serial Numbers Found."
        selectCompanyText="No Company Selected."
      />

      <CreateSerialModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateSerial}
        fixedItemId={itemId}
        submitting={submitting}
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
    </>
  )
}

export default ItemSerialsTab
