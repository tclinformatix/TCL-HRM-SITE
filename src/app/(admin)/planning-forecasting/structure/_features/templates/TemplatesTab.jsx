'use client'

import { useEffect, useState, useMemo } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { useModal } from '@/hooks/useModalView'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { templateApi } from '../../utils/structureApi'
import { showToast } from '@/utils/toast'
import TemplateModal from './components/TemplateModal'
import TemplateDetailModal from './components/TemplateDetailModal'
import TemplateItemModal from './components/TemplateItemModal'
import TemplateItemManagementModal from './components/TemplateItemManagementModal'
import { useTemplatesTableConfig } from './hooks/useTemplatesTableConfig'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

export default function TemplatesTab({ companyId }) {
  const { loading: permissionsLoading, can } = useModulePermissions('portfolio-templates')

  const {
    page,
    pageSize,
    searchText,
    setSearchText,
    handlePageChange,
    handlePageSizeChange,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
  })

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchTemplates,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return templateApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
      })
    },
    {
      errorMessage: 'Failed to load templates.',
    }
  )

  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const editModal = useModal()
  const detailModal = useModal()
  const itemMgmtModal = useModal()
  const addItemModal = useModal()
  const deleteItemModal = useModal()
  const [itemToDelete, setItemToDelete] = useState(null)
  const [deletingItem, setDeletingItem] = useState(false)

  const recordActions = useRecordActions({
    modelName: 'Template',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: templateApi.remove,
    historyApiFn: templateApi.history,
    modelHistoryApiFn: templateApi.modelHistory,
    onDeleteSuccess: () => {
      setSelected(null)
      setDetail(null)
      load()
    },
    recordLabel: (r) => r.name || `#${r.id}`,
  })

  const fetchDetails = async () => {
    if (!selected?.id) return
    setDetailLoading(true)
    try {
      const d = await templateApi.get(selected.id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message || 'Failed to load template details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => {
    if (selected?.id) {
      fetchDetails()
    } else {
      setDetail(null)
    }
  }, [selected])

  const items = useMemo(() => detail?.items || detail?.template_items || [], [detail])

  const itemOptions = useMemo(() => items.map((it) => ({
    value: String(it.id),
    label: `${it.wbs_code ? it.wbs_code + ' ' : ''}${it.name}`,
  })), [items])

  useEffect(() => {
    if (companyId) {
      fetchTemplates(companyId, page, pageSize, activeFilters)
    }
  }, [
    companyId,
    page,
    pageSize,
    activeFilters,
    fetchTemplates,
  ])

  const load = () => fetchTemplates(companyId, page, pageSize, activeFilters)

  const onCreate = () => {
    setSelected(null)
    editModal.show()
  }
  const onEdit = (row) => {
    setSelected(row)
    editModal.show()
  }
  const onViewDetails = (row) => {
    setSelected(row)
    detailModal.show()
  }
  const onViewItems = (row) => {
    setSelected(row)
    itemMgmtModal.show()
  }

  const { columns, actions } = useTemplatesTableConfig({
    onView: onViewItems,
    onViewDetails,
    onEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  const handleTriggerDeleteItem = (item) => {
    setItemToDelete(item)
    deleteItemModal.show()
  }

  const confirmDeleteItem = async () => {
    if (!itemToDelete) return
    setDeletingItem(true)
    try {
      await templateApi.deleteItem(selected.id, itemToDelete.id)
      showToast('Template item removed successfully.', 'success')
      deleteItemModal.hide()
      setItemToDelete(null)
      fetchDetails()
      load()
    } catch (err) {
      showToast(err.message || 'Failed to remove template item.', 'danger')
    } finally {
      setDeletingItem(false)
    }
  }

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Templates" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Templates"
      message="Checking permissions…"
    >
      <div className="d-flex justify-content-end align-items-center gap-2 mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            disabled={!companyId}
            onClick={onCreate}
          >
            New Template
          </AppButton>
        )}

        {can.auditViewModel && (
          <ModelHistoryButton
            show={can.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
          />
        )}
      </div>

      <SmartTableSection
        label="Templates List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search templates…"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewItems}
        emptyText="No templates yet."
        selectCompanyText="Select a company first."
      />

      <TemplateModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        record={selected}
        onSuccess={load}
      />

      <TemplateDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        templateId={selected?.id}
      />

      <TemplateItemManagementModal
        show={itemMgmtModal.open && !addItemModal.open && !deleteItemModal.open}
        onHide={itemMgmtModal.hide}
        template={selected}
        items={items}
        loading={detailLoading}
        can={can}
        onAddItem={addItemModal.show}
        onDeleteItem={handleTriggerDeleteItem}
      />

      <TemplateItemModal
        show={addItemModal.open}
        onHide={addItemModal.hide}
        companyId={companyId}
        templateId={selected?.id}
        itemOptions={itemOptions}
        onSuccess={fetchDetails}
      />

      <DeleteConfirmModal
        show={deleteItemModal.open}
        onHide={deleteItemModal.hide}
        onConfirm={confirmDeleteItem}
        title="Delete Template Item"
        message="Are you sure you want to remove this item from the template?"
        itemName={itemToDelete?.name}
        submitting={deletingItem}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}
