'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { itemCategoryApi, itemCategoryBulkApi } from './utils/itemCategoryApi'
import ItemCategoryFilters from './components/ItemCategoryFilters'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useItemCategoryTableConfig } from './hooks/useItemCategoryTableConfig'
import CategoryAnalyticsStrip from './components/CategoryAnalyticsStrip'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateCategoryModal from './modals/CreateCategoryModal'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import useModuleFilters from '@/hooks/useModuleFilters'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModulePermissions from '@/hooks/useModulePermissions'

const ItemCategoryPage = () => {
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()

  const { loading: permissionsLoading, can } = useModulePermissions('item-category', [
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
    valuation_method: valuationMethodOptions = {},
  } = useModuleUtils(
    itemCategoryApi.getUtils,
    {
      companies: [],
      valuation_method: {},
    },
    { companyId: company, setCompanyId: setCompany, useParamsObject: true }
  )

  // Paginated, server-searchable pickers (MetadataBuilder keys)
  const parentField = useUtilsOptions(itemCategoryApi.getUtils, 'item_categories', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: 'name',
  })
  const accountField = useUtilsOptions(itemCategoryApi.getUtils, 'accounts', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (acc) => `${acc.name} (${acc.code})`,
    searchParam: 'account_search',
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList: categories,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchCategories,
  } = useFetchList(itemCategoryApi.list, {
    errorMessage: 'Failed to fetch item categories.',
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
    filterKeys: ['parent_id', 'valuation_method', 'is_active'],
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchCategories(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchCategories, initLoading])

  const createModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()

  // Row actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Item Category',
    basePath: '/inventory-management/item-category',
    selectedCompany: company,
    deleteApiFn: itemCategoryApi.delete,
    historyApiFn: itemCategoryApi.getHistory,
    modelHistoryApiFn: itemCategoryApi.getModelHistory,
    onDeleteSuccess: () => {
      refetchUtils()
      fetchCategories(company, pageNo, pageSize, activeFilters)
    },
  })

  // Form Submission for Create Category
  const handleCreateCategory = async (data) => {
    setSubmitting(true)
    try {
      const res = await itemCategoryApi.create(data)
      showToast('Item Category created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/item-category/${res.id}?company=${company}`)
      } else {
        refetchUtils()
        fetchCategories(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create item category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const parentOptions = parentField.options
  const valuationOptions = useOpt(valuationMethodOptions)
  const accountOptionsList = accountField.options

  const { columns, actions, searchPlaceholder } = useItemCategoryTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  return (
    <PageAccessGuard featureName="item-category" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Item Category"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Item Category" />
        <Row>
          <Col xl={12}>
            <ItemCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              parentCategoryOptions={parentOptions}
              parentCategoryDropdown={parentField.dropdownProps}
              valuationMethodOptions={valuationOptions}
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
              title="Category Analytics"
              open={showStats}
              onToggle={() => setShowStats(!showStats)}
              onClose={() => setShowStats(false)}
              onCategorySelect={(categoryId) => handleFilterChange('parent_id', categoryId)}
            />

            <SmartTableSection
              data={categories}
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
              emptyText="No Item Categories Found."
              selectCompanyText="Select A Company To Load Item Categories."
            />
          </Col>
        </Row>

        <CreateCategoryModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateCategory}
          company={company}
          parentCategoryOptions={parentOptions}
          parentCategoryDropdown={parentField.dropdownProps}
          valuationMethodOptions={valuationOptions}
          accountOptions={accountOptionsList}
          accountDropdown={accountField.dropdownProps}
          submitting={submitting}
          initialFilters={activeFilters}
        />

        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={itemCategoryBulkApi}
          company={company}
          title="Bulk Upload Item Categories"
          onCompleted={() => {
            // Imported categories become parent options, so refresh the lookups too.
            refetchUtils()
            fetchCategories(company, pageNo, pageSize, activeFilters)
          }}
        />

        <BulkJobHistoryModal
          show={bulkHistoryModal.open}
          onHide={bulkHistoryModal.hide}
          api={itemCategoryBulkApi}
          company={company}
          title="Item Category Bulk Upload History"
        />

        {/* Reusable Action Modals (Delete / History / Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ItemCategoryPage
