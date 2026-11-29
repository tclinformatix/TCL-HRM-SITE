'use client'

import { useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemSubcategoryApi, itemSubcategoryBulkApi } from './utils/itemSubcategoryApi'
import ItemSubCategoryFilters from './components/ItemSubCategoryFilters'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useItemSubCategoryTableConfig } from './hooks/useItemSubCategoryTableConfig'
import CategoryAnalyticsStrip from '../item-category/components/CategoryAnalyticsStrip'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateSubCategoryModal from './modals/CreateSubCategoryModal'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import useModuleFilters from '@/hooks/useModuleFilters'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'

const ItemSubCategoryPage = () => {
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()

  const { loading: permissionsLoading, can } = useModulePermissions('item-sub-category', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'
  ])
  const { can: reportsCan } = useModulePermissions('inventory-reports', ['export'])

  const [company, setCompany] = useState(() => searchParams.get('company') || '')
  const [showStats, setShowStats] = useState(false)

  // Utils (Options) Fetch
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
  } = useModuleUtils(
    itemSubcategoryApi.getUtils,
    {
      companies: [],
    },
    { companyId: company, setCompanyId: setCompany, useParamsObject: true }
  )

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList: subcategories,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchSubcategories,
  } = useFetchList(itemSubcategoryApi.list, {
    errorMessage: 'Failed to fetch item subcategories.',
  })

  // Filters and URL state using global hook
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
    filterKeys: ['category_id'],
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchSubcategories(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchSubcategories, initLoading])

  const createModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()

  // Auto-open create modal if create=true is in URL
  useEffect(() => {
    if (!initLoading && searchParams.get('create') === 'true') {
      createModal.show()
      patchUrl({}, ['create'])
    }
  }, [initLoading, searchParams, createModal, patchUrl])

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Item Subcategory',
    basePath: '/inventory-management/item-sub-category',
    selectedCompany: company,
    deleteApiFn: itemSubcategoryApi.delete,
    historyApiFn: itemSubcategoryApi.getHistory,
    modelHistoryApiFn: itemSubcategoryApi.getModelHistory,
    onDeleteSuccess: () => {
      refetchUtils()
      fetchSubcategories(company, pageNo, pageSize, activeFilters)
    },
  })

  // Form Submission for Create Subcategory
  const handleCreateSubcategory = async (data) => {
    setSubmitting(true)
    try {
      const res = await itemSubcategoryApi.create(data)
      showToast('Item Subcategory created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/item-sub-category/${res.id}?company=${company}`)
      } else {
        refetchUtils()
        fetchSubcategories(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create item subcategory.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryField = useUtilsOptions(itemSubcategoryApi.getUtils, 'item_categories', {
    params: { company_id: company },
    enabled: !!company,
    valueKey: 'id',
    labelKey: (c) => c.code ? `${c.name} (${c.code})` : c.name,
  })
  const categoryOptions = categoryField.options

  const { columns, actions, searchPlaceholder } = useItemSubCategoryTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName="item-sub-category" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Item Subcategory"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Item Subcategory" />
        <Row>
          <Col xl={12}>
            <ItemSubCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              categoryOptions={categoryOptions}
              categoryDropdown={categoryField.dropdownProps}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              can={can}
              onBulkUpload={bulkUploadModal.show}
              onBulkHistory={bulkHistoryModal.show}
              canExport={Boolean(reportsCan?.export)}
              preActions={
                <AnalyticsButton
                  show={showStats}
                  onClick={() => setShowStats(!showStats)}
                />
              }
            />

            <CategoryAnalyticsStrip
              companyId={company}
              title="Catalogue Analytics"
              open={showStats}
              onToggle={() => setShowStats(!showStats)}
              onClose={() => setShowStats(false)}
            />

            <SmartTableSection
              data={subcategories}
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
              onRowClick={recordActions.handleView}
              emptyText="No Item Subcategories Found."
              selectCompanyText="Select A Company To Load Item Subcategories."
            />
          </Col>
        </Row>

        <CreateSubCategoryModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateSubcategory}
          company={company}
          categoryOptions={categoryOptions}
          categoryDropdown={categoryField.dropdownProps}
          submitting={submitting}
          initialFilters={activeFilters}
        />

        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={itemSubcategoryBulkApi}
          company={company}
          title="Bulk Upload Item Subcategories"
          onCompleted={() => {
            refetchUtils()
            fetchSubcategories(company, pageNo, pageSize, activeFilters)
          }}
        />

        <BulkJobHistoryModal
          show={bulkHistoryModal.open}
          onHide={bulkHistoryModal.hide}
          api={itemSubcategoryBulkApi}
          company={company}
          title="Item Subcategory Bulk Upload History"
        />

        {/* Reusable Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ItemSubCategoryPage
