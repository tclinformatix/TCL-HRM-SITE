'use client'

import { useEffect, useState } from 'react'
import SmartTableSection from '@/components/table/SmartTableSection'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { templateApi } from '../../utils/structureApi'
import TemplateModal from './components/TemplateModal'
import TemplateDetailModal from './components/TemplateDetailModal'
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
  const editModal = useModal()
  const detailModal = useModal()
  const itemMgmtModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Template',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: templateApi.remove,
    historyApiFn: templateApi.history,
    modelHistoryApiFn: templateApi.modelHistory,
    onDeleteSuccess: () => {
      setSelected(null)
      load()
    },
    recordLabel: (r) => r.name || `#${r.id}`,
  })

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
        show={itemMgmtModal.open}
        onHide={itemMgmtModal.hide}
        template={selected}
        companyId={companyId}
        can={can}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}
