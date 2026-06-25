'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemCategoryApi } from './utils/itemCategoryApi'
import ItemCategoryFilters from './components/ItemCategoryFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useItemCategoryTableConfig } from './hooks/useItemCategoryTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateCategoryModal from './modals/CreateCategoryModal'

const ItemCategoryPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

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

  const parentId = searchParams.get('parent_id') || ''
  const valuationMethod = searchParams.get('valuation_method') || ''
  const isActive = searchParams.get('is_active') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [parentCategoryOptions, setParentCategoryOptions] = useState([])
  const [valuationMethodOptions, setValuationMethodOptions] = useState([])
  const [accountOptions, setAccountOptions] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedCategory, setSelectedCategory] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])

  const fetchCategories = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await itemCategoryApi.list(companyId, size, pageNum, filters)
      setCategories(data.results || [])
      setPagination({
        currentPage: data.current_page ?? 1,
        totalPage: data.total_pages ?? 1,
        previousPage: data.previous,
        nextPage: data.next,
        totalRecords: data.count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch item categories.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setParentCategoryOptions([])
      setValuationMethodOptions([])
      setAccountOptions([])
      return
    }

    try {
      const utils = await itemCategoryApi.getUtils(companyId)
      setParentCategoryOptions(Array.isArray(utils?.item_categories) ? utils.item_categories : [])

      if (utils?.valuation_method) {
        const methods = Object.entries(utils.valuation_method).map(([value, label]) => ({
          value,
          label,
        }))
        setValuationMethodOptions(methods)
      } else {
        setValuationMethodOptions([])
      }

      setAccountOptions(Array.isArray(utils?.accounts) ? utils.accounts : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  // Load companies and initial state
  useEffect(() => {
    ; (async () => {
      try {
        const data = await itemCategoryApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        if (err.status === 404 || err.status === 500) {
          setApiError(err)
        } else {
          showToast(err.message || 'Failed to load companies.', 'danger')
        }
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (parentId) filters.parent_id = parentId
    if (valuationMethod) filters.valuation_method = valuationMethod
    if (isActive) filters.is_active = isActive
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [parentId, valuationMethod, isActive, searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchCategories(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchCategories, initLoading])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setCategories([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['parent_id', 'valuation_method', 'is_active', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['parent_id', 'valuation_method', 'is_active', 'search', 'page'])
  }, [patchUrl])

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
        // Refresh options to include the new category in parents list, and refresh list
        await loadOptions(company)
        fetchCategories(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create item category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Category confirmation
  const handleDeleteCategory = async () => {
    if (!selectedCategory?.id) return
    setSubmitting(true)
    try {
      await itemCategoryApi.delete(selectedCategory.id)
      showToast('Item Category deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedCategory(null)
      await loadOptions(company)
      fetchCategories(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete item category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const parentOptions = useOpt(parentCategoryOptions, 'id', 'name')
  const valuationOptions = useOpt(valuationMethodOptions, 'value', 'label')
  const accountOptionsList = useOpt(accountOptions, 'id', (acc) => `${acc.name} (${acc.code})`)

  const { columns, actions, searchPlaceholder } = useItemCategoryTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/item-category/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedCategory(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedCategory(row)
      deleteConfirmModal.show()
    },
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
            filters={{
              parent_id: parentId,
              valuation_method: valuationMethod,
              is_active: isActive,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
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
            onRowClick={(row) => router.push(`/inventory-management/item-category/${row.id}?company=${company}`)}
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
        initialFilters={{
          parent_id: parentId,
          valuation_method: valuationMethod,
          is_active: isActive,
        }}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedCategory(null)
        }}
        onConfirm={handleDeleteCategory}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this item category?"
        itemName={selectedCategory?.name}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={itemCategoryApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedCategory(null)
        }}
        fetchData={() => itemCategoryApi.getHistory(selectedCategory?.id)}
        modelName={`Item Category: ${selectedCategory?.name}`}
      />
    </PageAccessGuard>
  )
}

export default ItemCategoryPage
