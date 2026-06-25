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
import { itemSubcategoryApi } from './utils/itemSubcategoryApi'
import ItemSubCategoryFilters from './components/ItemSubCategoryFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useItemSubCategoryTableConfig } from './hooks/useItemSubCategoryTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateSubCategoryModal from './modals/CreateSubCategoryModal'

const ItemSubCategoryPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'item-sub-category': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item-sub-category', 'view'),
      create: hasPermission('item-sub-category', 'create'),
      update: hasPermission('item-sub-category', 'update'),
      delete: hasPermission('item-sub-category', 'delete'),
      auditView: hasPermission('item-sub-category', 'audit-view'),
      auditViewModel: hasPermission('item-sub-category', 'audit-view-model'),
    }),
    [hasPermission],
  )

  const categoryId = searchParams.get('category_id') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [subcategories, setSubcategories] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [categoryOptionsList, setCategoryOptionsList] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedSubcategory, setSelectedSubcategory] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchSubcategories = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await itemSubcategoryApi.list(companyId, size, pageNum, filters)
      setSubcategories(data.results || [])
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
        showToast(err.message || 'Failed to fetch item subcategories.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setCategoryOptionsList([])
      return
    }

    try {
      const utils = await itemSubcategoryApi.getUtils(companyId)
      setCategoryOptionsList(Array.isArray(utils?.item_categories) ? utils.item_categories : [])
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
        const data = await itemSubcategoryApi.getUtils()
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
    if (categoryId) filters.category_id = categoryId
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [categoryId, searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchSubcategories(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchSubcategories, initLoading])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Auto-open create modal if create=true is in URL
  useEffect(() => {
    if (!initLoading && searchParams.get('create') === 'true') {
      createModal.show()
      patchUrl({}, ['create'])
    }
  }, [initLoading, searchParams, createModal, patchUrl])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setSubcategories([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['category_id', 'search', 'page'])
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
    patchUrl({}, ['category_id', 'search', 'page'])
  }, [patchUrl])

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
        fetchSubcategories(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create item subcategory.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Subcategory confirmation
  const handleDeleteSubcategory = async () => {
    if (!selectedSubcategory?.id) return
    setSubmitting(true)
    try {
      await itemSubcategoryApi.delete(selectedSubcategory.id)
      showToast('Item Subcategory deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedSubcategory(null)
      fetchSubcategories(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete item subcategory.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categoryOptionsList, 'id', 'name')

  const { columns, actions, searchPlaceholder } = useItemSubCategoryTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/item-sub-category/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedSubcategory(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedSubcategory(row)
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
        title="Item Subcategory"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="item-sub-category" requiredAction="view">
      <PageTitle title="Item Subcategory" />
      <Row>
        <Col xl={12}>
          <ItemSubCategoryFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            categoryOptions={categoryOptions}
            filters={{
              category_id: categoryId,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
          />

          <SmartTableSection
            data={subcategories}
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
            onRowClick={(row) => router.push(`/inventory-management/item-sub-category/${row.id}?company=${company}`)}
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
        submitting={submitting}
        initialFilters={{
          category_id: categoryId,
        }}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedSubcategory(null)
        }}
        onConfirm={handleDeleteSubcategory}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this item subcategory?"
        itemName={selectedSubcategory?.name}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={itemSubcategoryApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedSubcategory(null)
        }}
        fetchData={() => itemSubcategoryApi.getHistory(selectedSubcategory?.id)}
        modelName={`Item Subcategory: ${selectedSubcategory?.name}`}
      />
    </PageAccessGuard>
  )
}

export default ItemSubCategoryPage
