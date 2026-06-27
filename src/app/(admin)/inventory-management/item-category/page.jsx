'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemCategoryApi } from './utils/itemCategoryApi'
import ItemCategoryFilters from './components/ItemCategoryFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useItemCategoryTableConfig } from './hooks/useItemCategoryTableConfig'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateCategoryModal from './modals/CreateCategoryModal'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'

const ItemCategoryPage = () => {
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'item-category': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item-category', 'view'),
      create: hasPermission('item-category', 'create'),
      update: hasPermission('item-category', 'update'),
      delete: hasPermission('item-category', 'delete'),
      auditView: hasPermission('item-category', 'audit-view'),
      auditViewModel: hasPermission('item-category', 'audit-view-model'),
    }),
    [hasPermission],
  )

  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  // Utils (Options) Fetch
  const {
    initLoading,
    selectedCompany: company,
    setSelectedCompany: setCompany,
    refetch: refetchUtils,
    companies = [],
    item_categories: parentCategoryOptions = [],
    valuation_method: valuationMethodOptions = {},
    accounts: accountOptions = [],
  } = useModuleUtils(itemCategoryApi.getUtils, {
    companies: [],
    item_categories: { default: [], deps: [company] },
    valuation_method: { default: {}, deps: [company] },
    accounts: { default: [], deps: [company] },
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
    mapPagination: (data) => ({
      currentPage: data?.current_page ?? 1,
      totalPage: data?.total_pages ?? 1,
      previousPage: data?.previous,
      nextPage: data?.next,
      totalRecords: data?.count ?? 0,
    }),
  })

  // Filters and URL state using global hook
  const {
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
      fetchCategories(company, page, pageSize, activeFilters)
    }
  }, [company, page, pageSize, activeFilters, fetchCategories, initLoading])

  const createModal = useModal()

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
      fetchCategories(company, page, pageSize, activeFilters)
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
        fetchCategories(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create item category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const parentOptions = useOpt(parentCategoryOptions, 'id', 'name')
  const valuationOptions = useOpt(valuationMethodOptions)
  const accountOptionsList = useOpt(accountOptions, 'id', (acc) => `${acc.name} (${acc.code})`)

  const { columns, actions, searchPlaceholder } = useItemCategoryTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  })

  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Item Category"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="item-category" requiredAction="view">
      <PageTitle title="Item Category" />
      <Row>
        <Col xl={12}>
          <ItemCategoryFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            parentCategoryOptions={parentOptions}
            valuationMethodOptions={valuationOptions}
            filters={activeFilters}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          <SmartTableSection
            data={categories}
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
        valuationMethodOptions={valuationOptions}
        accountOptions={accountOptionsList}
        submitting={submitting}
        initialFilters={activeFilters}
      />

      {/* Reusable Action Modals (Delete / History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </PageAccessGuard>
  )
}

export default ItemCategoryPage
