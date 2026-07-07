'use client'

import { useEffect, useState } from 'react'
import { CardHeader } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi'
import { useUomTableConfig } from '@/app/(admin)/inventory-management/unit-of-measurement/hooks/useUomTableConfig'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import CreateUomModal from '@/app/(admin)/inventory-management/unit-of-measurement/modals/CreateUomModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const ItemUomsTab = ({ companyId, isActive = true }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('unit-of-measurement', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Fetch list hook
  const {
    dataList: uoms,
    pagination,
    loading: tableLoading,
    fetchList: fetchUoms,
  } = useFetchList(uomApi.list, {
    errorMessage: 'Failed to fetch UOMs.',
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
    filterKeys: [],
  })

  // Selection & modal states
  const [selectedUom, setSelectedUom] = useState(null)
  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (isActive && companyId) {
      fetchUoms(companyId, pageNo, pageSize, activeFilters)
    }
  }, [isActive, companyId, pageNo, pageSize, activeFilters, fetchUoms])

  // Form Submission for Create UOM
  const handleCreateUom = async (data) => {
    setSubmitting(true)
    try {
      const res = await uomApi.create(data)
      showToast('UOM created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/unit-of-measurement/${res.id}?company=${companyId}`)
      } else {
        fetchUoms(companyId, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete UOM confirmation
  const handleDeleteUom = async () => {
    if (!selectedUom?.id) return
    setSubmitting(true)
    try {
      await uomApi.delete(selectedUom.id)
      showToast('UOM deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedUom(null)
      fetchUoms(companyId, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions, searchPlaceholder } = useUomTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/unit-of-measurement/${row.id}?company=${companyId}`)
    },
    onHistory: (row) => {
      setSelectedUom(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedUom(row)
      deleteConfirmModal.show()
    },
  })

  if (permissionsLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking UOM Permissions...
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Unit of Measurement" onBack={() => {}} />
  }

  return (
    <>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between bg-light-subtle">
        <h6 className="mb-0 text-muted fs-13">Unit of Measurement</h6>
        <div className="d-flex align-items-center gap-2">
          {can.create && (
            <AppButton
              variant="soft-primary"
              size="sm"
              onClick={createModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create UOM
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
        data={uoms}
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
        onRowClick={(row) => router.push(`/inventory-management/unit-of-measurement/${row.id}?company=${companyId}`)}
        emptyText="No UOMs Found."
        selectCompanyText="No Company Selected."
      />

      <CreateUomModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateUom}
        company={companyId}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedUom(null)
        }}
        onConfirm={handleDeleteUom}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this UOM?"
        itemName={selectedUom?.name}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={uomApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedUom(null)
        }}
        fetchData={() => uomApi.getHistory(selectedUom?.id)}
        modelName={`UOM: ${selectedUom?.name}`}
      />
    </>
  )
}

export default ItemUomsTab
