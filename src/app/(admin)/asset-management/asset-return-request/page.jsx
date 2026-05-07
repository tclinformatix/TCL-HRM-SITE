'use client'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { Col, Row } from 'react-bootstrap'
import AssetReturnrequestFilters from './components/AssetReturnrequestFilters'
import { useCallback, useEffect, useMemo, useState } from 'react'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import { assetReturnRequestApi } from './utils/assetReturnRequestApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { usePagePermissions } from '@/hooks/usePermissions'
import LoadingComponent from '@/components/LoadingComponent'
import { useModal } from '@/hooks/useModalView'
import AssetReturnRequestTableSelection from './components/AssetReturnRequestTableSelection'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { useAssetReturnRequestTableConfig } from './hooks/useAssetReturnRequestTableConfig'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { useRouter } from 'next/navigation'
import AssetReturnRequestCreateModal from './modals/AssetReturnRequestCreateModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import useTimedState from '@/hooks/useTimedState'

function AssetReturnRequestPage() {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState(searchParams.get('category'))
  const [subcategories, setSubcategories] = useState([])
  const [subcategory, setSubcategory] = useState(searchParams.get('subcategory'))
  const [statuses, setStatuses] = useState([])
  const [status, setStatus] = useState(searchParams.get('status'))
  const [initLoading, setInitLoading] = useState(true)
  const [modelHistoryData, setModelHistoryData] = useState(null)
  const [tableLoading, setTableLoading] = useState(false)
  const [localSearchText, setLocalSearchText] = useState(searchParams.get('search') || '')
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [pageSize, setPageSize] = useState(Number(searchParams.get('page_size')) || 20)
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)
  const [returnRequestList, setReturnRequestList] = useState([])
  const [assignments, setAssignments] = useState([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createSubmitting, setCreateSubmitting] = useState(false)
  const [loadingModalAssignments, setLoadingModalAssignments] = useState(false)
  const [createError, setCreateError] = useTimedState('')
  const [selected, setSelected] = useState(null)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const loadUtilsData = useCallback(async (companyId, categoryId = null) => {
    if (!companyId) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
      setCategory(null)
      setSubcategory(null)
      setStatus(null)
      setLocalSearchText('')
      return
    }
    try {
      const data = await assetReturnRequestApi.getUtils(companyId, categoryId)
      setCategories(data.categories || [])
      setSubcategories(data.sub_categories || [])
      setAssignments(data.assignments || [])
      const statusMap = data.status || {}
      const statusArray = Object.entries(statusMap).map(([key, value]) => ({
        id: key, // This becomes "PENDING", "APPROVED", etc.
        name: value, // This becomes "Pending", "Approved", etc.
      }))

      setStatuses(statusArray)
    } catch (err) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
      showToast(err.message || 'Failed to load filter options', 'error')
    }
  }, [])

  const loadModalAssignmentsData = useCallback(async (companyId, categoryId = null) => {
    if (!companyId) {
      setAssignments([])
      return
    }
    try {
      const data = await assetReturnRequestApi.getUtils(companyId, categoryId)
      setAssignments(data.assignments || [])
    } catch (err) {
      showToast(err.message || 'Failed to load assignments', 'error')
    }
  }, [])

  const {
    companies,
    companyId: company,
    handleCompanyChange,
  } = useCompanyFilter(
    async () => {
      const data = await assetReturnRequestApi.getUtils()
      setInitLoading(false)
      return data?.companies || []
    },
    {
      onCompanySelected: (id) => {
        loadUtilsData(id)
      },
    },
  )

  const modelHistoryModal = useModal()
  const deleteConfirmModal = useModal()
  const recordHistoryModal = useModal()
  const router = useRouter()

  const fetchReturnRequests = useCallback(async (companyId, page, size, filters) => {
    if (!companyId) {
      setReturnRequestList([])
      setPagination(EMPTY_PAGINATION)
      return
    }
    setTableLoading(true)
    try {
      const data = await assetReturnRequestApi.getList(companyId, page, size, filters)
      setReturnRequestList(data.results || [])
      setPagination({
        currentPage: data.current_page || 1,
        totalPage: data.total_pages || 1,
        totalRecords: data.count || 0,
      })
    } catch (error) {
      showToast(error.message || 'Failed to load asset return requests', 'error')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-return-request', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const handleCategoryChange = useCallback(
    async (categoryId) => {
      setCategory(categoryId)
      setSubcategories([]) // Clear subcategories when category changes
      setSubcategory(null) // Clear selected subcategory
      setLocalSearchText('') // Clear search text when category changes
      setPage(1)
      patchUrl({ category: categoryId || '', page: 1 }, ['subcategory']) // Update URL and remove subcategory param
      await loadUtilsData(company, categoryId) // Reload utils to get subcategories for the selected category
    },
    [company, loadUtilsData, patchUrl],
  )

  const handleSubcategoryChange = useCallback((subcategoryId) => {
    setSubcategory(subcategoryId)
    setLocalSearchText('') // Clear search text when subcategory changes
    setPage(1)
    patchUrl({ subcategory: subcategoryId || '', page: 1 })
  }, [patchUrl])

  const handleStatusChange = useCallback((status) => {
    setStatus(status)
    setPage(1)
    patchUrl({ status: status || '', page: 1 })
  }, [patchUrl])

  const handleResetFilter = useCallback(async () => {
    setCategory(null)
    setSubcategory(null)
    setStatus(null)
    setLocalSearchText('')
    setPage(1)
    patchUrl({}, ['category', 'subcategory', 'status', 'search', 'page'])
    await loadUtilsData(company)
  }, [company, loadUtilsData, patchUrl])

  const handleReturnAsset = useCallback(async () => {
    setShowCreateModal(true)
    setCreateError('')
    if (company) {
      setLoadingModalAssignments(true)
      try {
        await loadModalAssignmentsData(company)
      } finally {
        setLoadingModalAssignments(false)
      }
    }
  }, [company, loadModalAssignmentsData])

  const handleCreateReturnRequest = useCallback(
    async (payload) => {
      setCreateSubmitting(true)
      setCreateError('')
      try {
        await assetReturnRequestApi.create(payload)
        setShowCreateModal(false)
        showToast('Asset return request created successfully', 'success')
        fetchReturnRequests(company, page, pageSize, {
          category: category || '',
          subcategory: subcategory || '',
          status: status || '',
          search: searchParams.get('search') || '',
        })
      } catch (error) {
        setCreateError(error.message || 'Failed to create return request')
      } finally {
        setCreateSubmitting(false)
      }
    },
    [company, page, pageSize, category, subcategory, status, searchParams, fetchReturnRequests],
  )

  const handleModalCategoryChange = useCallback(
    async (categoryId) => {
      if (!company) return
      setLoadingModalAssignments(true)
      try {
        await loadModalAssignmentsData(company, categoryId)
      } finally {
        setLoadingModalAssignments(false)
      }
    },
    [company, loadModalAssignmentsData],
  )

  const handleOpenModelHistory = useCallback(async () => {
    try {
      const data = await assetReturnRequestApi.getModelHistory()
      setModelHistoryData(data)
      modelHistoryModal.open()
    } catch (error) {
      showToast('Failed to load model history', 'error')
    }
  }, [])

  const handleOpenRecordHistory = useCallback(async () => {
    if (!selected) return
    try {
      return await assetReturnRequestApi.getHistory(selected.pk)
    } catch (error) {
      showToast('Failed to load record history', 'error')
    }
  }, [selected])

  const handleSearchChange = useCallback((text) => {
    setLocalSearchText(text)
  }, [])

  const handleClearSearch = useCallback(() => {
    setLocalSearchText('')
    patchUrl({ search: '', page: 1 })
  }, [patchUrl])

  useEffect(() => {
    const timeout = setTimeout(() => {
      const searchInUrl = searchParams.get('search') || ''
      if (localSearchText !== searchInUrl) {
        patchUrl({ search: localSearchText, page: 1 })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [localSearchText, patchUrl, searchParams])

  const handleDeleteConfirm = useCallback(async () => {
    if (!selected) return
    setDeleting(true)
    setDeleteError('')
    try {
      await assetReturnRequestApi.delete(selected.pk)
      deleteConfirmModal.hide()
      showToast('Asset return request deleted successfully', 'success')
      fetchReturnRequests(company, page, pageSize, {
        category: category || '',
        subcategory: subcategory || '',
        status: status || '',
        search: searchParams.get('search') || '',
      })
    } catch (error) {
      setDeleteError(error.message || 'Failed to delete request')
    } finally {
      setDeleting(false)
    }
  }, [selected, company, page, pageSize, category, subcategory, status, searchParams, fetchReturnRequests, deleteConfirmModal])

  useEffect(() => {
    if (!company) return
    const filters = {
      category: category || '',
      subcategory: subcategory || '',
      status: status || '',
      search: searchParams.get('search') || '',
    }
    fetchReturnRequests(company, page, pageSize, filters)
  }, [company, category, subcategory, status, searchParams, pageSize, page, fetchReturnRequests])

  const handlePageChange = useCallback((newPage) => {
    setPage(newPage)
    patchUrl('page', newPage)
  }, [])

  const handlePageSizeChange = useCallback((newPageSize) => {
    setPageSize(newPageSize)
    patchUrl({ page: 1, page_size: newPageSize })
  }, [])

  const { columns, actions } = useAssetReturnRequestTableConfig({
    router,
    company,
    can,
    setSelected,
    setDeleteError,
    deleteConfirmModal,
    recordHistoryModal,
  })

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const subcategoryOptions = useOpt(subcategories, 'id', 'name')
  const statusOptions = useOpt(statuses, 'id', 'name')
  const assignmentOptions = useOpt(
    assignments,
    'pk',
    (item) => `${item.asset_name} (${item.asset_code}) - ${item.operator_information?.employee_full_name || ''}`,
  )

  const canResetFilter = useMemo(() => {
    return !!(category || subcategory || status)
  }, [category, subcategory, status])

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Return Requests"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Return Request" title="Asset Return Request" />
        <Row>
          <Col md={12}>
            <AssetReturnrequestFilters
              companyOptions={companyOptions}
              company={company}
              handleCompanyChange={handleCompanyChange}
              disabled={showCreateModal}
              categoryOptions={categoryOptions}
              category={category}
              handleCategoryChange={handleCategoryChange}
              subcategoryOptions={subcategoryOptions}
              subcategory={subcategory}
              handleSubcategoryChange={handleSubcategoryChange}
              statusOptions={statusOptions}
              status={status}
              handleStatusChange={handleStatusChange}
              handleResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              handleReturnAsset={handleReturnAsset}
              canAuditViewModel={can.auditViewModel}
              handleOpenModelHistory={handleOpenModelHistory}
              modelHistoryData={modelHistoryData}
              modelHistoryOpen={modelHistoryModal.open}
              modelHistoryShow={modelHistoryModal.show}
              modelHistoryHide={modelHistoryModal.hide}
            />
          </Col>

          <Col md={12}>
            <AssetReturnRequestTableSelection
              company={company}
              tableLoading={tableLoading}
              pagination={pagination}
              searchText={localSearchText}
              handleSearchChange={handleSearchChange}
              handleClearSearch={handleClearSearch}
              data={returnRequestList} // Pass the actual data here
              columns={columns} // Define and pass the actual columns here
              actions={actions} // Define and pass the actual actions here
              onRowClick={(row) => router.push(`/asset-management/asset-return-request/${row.pk}${company ? `?company=${company}` : ''}`)} // Navigate to details page on row click
              rowClassName={() => 'entity-list-row'}
              pageSize={pageSize}
              searchDisabled={showCreateModal}
              handlePageChange={handlePageChange}
              handlePageSizeChange={handlePageSizeChange}
            />
          </Col>
        </Row>

        <DeleteConfirmModal
          show={deleteConfirmModal.open}
          onHide={deleteConfirmModal.hide}
          onConfirm={handleDeleteConfirm}
          loading={deleting}
          error={deleteError}
          title="Delete Return Request"
          message={`Are you sure you want to delete this return request? This action cannot be undone.`}
        />

        <AssetReturnRequestCreateModal
          show={showCreateModal}
          onHide={() => setShowCreateModal(false)}
          onSave={handleCreateReturnRequest}
          submitting={createSubmitting}
          error={createError}
          companyName={companyOptions.find((item) => item.value === company)?.label || ''}
          categoryOptions={categoryOptions}
          assignments={assignments}
          onCategoryChange={handleModalCategoryChange}
          loadingAssignments={loadingModalAssignments}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          fetchData={handleOpenRecordHistory}
          onHide={recordHistoryModal.hide}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetReturnRequestPage
