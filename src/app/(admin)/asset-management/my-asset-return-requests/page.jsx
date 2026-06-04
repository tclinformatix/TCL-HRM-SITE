'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetReturnRequestApi } from './utils/assetReturnRequestApi'
import MyAssetReturnRequestFilters from './components/MyAssetReturnRequestFilters'
import MyAssetReturnRequestTableSection from './components/MyAssetReturnRequestTableSection'
import { useMyAssetReturnRequestTableConfig } from './hooks/useMyAssetReturnRequestTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useTimedState from '@/hooks/useTimedState'
import AssetReturnRequestModal from './modals/AssetReturnRequestModal'

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const toStatusOptionsFromUtils = (utils) => {
  const raw = utils?.status || utils?.statuses || utils?.asset_status || utils?.asset_statuses
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw.map((item) => ({ value: item, label: toStatusLabel(item) }))
  }
  if (typeof raw === 'object') {
    return Object.entries(raw).map(([value, label]) => ({ value: String(value), label: String(label || toStatusLabel(value)) }))
  }
  return []
}

const MyAssetReturnRequestsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('my-asset-return-requests', [
    'view',
    'create',
    'update',
    'delete',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
    }),
    [hasPermission],
  )

  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const assignmentId = searchParams.get('assignment_id') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [requests, setRequests] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [assignmentOptions, setAssignmentOptions] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])

  const fetchRequests = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetReturnRequestApi.list(companyId, size, page, filters)
        setRequests(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch asset return requests.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
  )

  const loadOptions = useCallback(
    async (companyId, categoryId = null, subCategoryId = null) => {
      if (!companyId) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        setStatusFilterOptions([])
        setAssignmentOptions([])
        return
      }

      try {
        const utils = await assetReturnRequestApi.getUtils(companyId, categoryId, subCategoryId)
        if (!categoryId) {
          setCategoryOptions(Array.isArray(utils?.categories) ? utils.categories : [])
          setStatusFilterOptions(toStatusOptionsFromUtils(utils))
        }
        setSubCategoryOptions(Array.isArray(utils?.sub_categories) ? utils.sub_categories : [])
        setAssignmentOptions(subCategoryId && Array.isArray(utils?.assignments) ? utils.assignments : [])
      } catch (err) {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    },
    [],
  )

  useEffect(() => {
    document.title = companyName ? `My Asset Return Requests - ${companyName} - NEXORA` : 'My Asset Return Requests - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetReturnRequestApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          const urlCategoryId = searchParams.get('category_id')
          const urlSubCategoryId = searchParams.get('sub_category_id')
          let targetCompanyId = urlCompanyId
          
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId, urlCategoryId, urlSubCategoryId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (categoryId) filters.category_id = categoryId
    if (subCategoryId) filters.sub_category_id = subCategoryId
    if (assignmentId) filters.assignment_id = assignmentId
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, categoryId, subCategoryId, assignmentId, searchTextFromUrl])

  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchRequests(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchRequests, initLoading])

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
      setRequests([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'assignment_id', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(async (key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id', 'assignment_id'])
      await loadOptions(company, value)
    } else if (key === 'sub_category_id') {
      patchUrl({ sub_category_id: value, page: '1' }, ['assignment_id'])
      await loadOptions(company, categoryId, value)
    } else {
      patchUrl({ [key]: value, page: '1' })
    }
  }, [patchUrl, company, categoryId, loadOptions])

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'assignment_id', 'search', 'page'])
    await loadOptions(company)
  }, [patchUrl, company, loadOptions])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categoryOptions, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategoryOptions, 'id', 'name')
  const filterAssignmentOptions = useMemo(() => {
    return (assignmentOptions || []).map((item) => ({
      value: String(item.pk),
      label: `${item.asset_name} (${item.asset_code})`,
    }))
  }, [assignmentOptions])

  // ── Modals ────────────────────────────────────────────────────────────────
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')

  const requestModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()

  const handleSave = async (data) => {
    setSubmitting(true)
    setModalError('')
    try {
      const response = await assetReturnRequestApi.create(data)
      showToast('Asset return request created successfully.', 'success')
      requestModal.hide()
      const pk = response?.pk || response?.id
      if (pk) {
        router.push(`/asset-management/my-asset-return-requests/${pk}?company=${company}`)
      } else {
        fetchRequests(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      setModalError(err.message || 'Failed to create asset return request.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedRequest?.pk) return
    setDeleting(true)
    setDeleteError('')
    try {
      await assetReturnRequestApi.delete(selectedRequest.pk)
      showToast('Asset return request deleted successfully.', 'success')
      deleteModal.hide()
      setSelectedRequest(null)
      fetchRequests(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset return request.')
    } finally {
      setDeleting(false)
    }
  }

  const { columns, actions } = useMyAssetReturnRequestTableConfig({
    can,
    onDelete: (row) => {
      setSelectedRequest(row)
      deleteModal.show()
    },
    onView: (row) => {
      router.push(`/asset-management/my-asset-return-requests/${row.pk}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedRequest(row)
      recordHistory.show()
    },
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="My Asset Return Requests" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="my-asset-return-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="My Asset Return Requests" />
        <Row>
          <Col xl={12}>
            <MyAssetReturnRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              assignmentOptions={filterAssignmentOptions}
              filters={{
                status,
                category_id: categoryId,
                sub_category_id: subCategoryId,
                assignment_id: assignmentId,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(status || categoryId || subCategoryId || assignmentId || searchTextFromUrl)}
              canCreate={can.create}
              onCreateRequest={requestModal.show}
              onOpenHistory={historyModal.show}
            />

            <MyAssetReturnRequestTableSection
              data={requests}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={(row) => router.push(`/asset-management/my-asset-return-requests/${row.pk}?company=${company}`)}
              rowClassName={() => 'entity-list-row'}
            />
          </Col>
        </Row>

        <AssetReturnRequestModal
          show={requestModal.open}
          onHide={requestModal.hide}
          onSave={handleSave}
          company={company}
          categoryOptions={filterCategoryOptions}
          submitting={submitting}
          error={modalError}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide()
            setSelectedRequest(null)
          }}
          onConfirm={handleDeleteConfirm}
          submitting={deleting}
          error={deleteError}
          title="Delete Asset Return Request"
          message={`Are you sure you want to delete asset return request #${selectedRequest?.pk}?`}
        />

        <RecordHistoryModal
          show={historyModal.open}
          onHide={historyModal.hide}
          fetchData={assetReturnRequestApi.getModelHistory}
          modelName="Asset Return Requests"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={() => {
            recordHistory.hide()
            setSelectedRequest(null)
          }}
          fetchData={() => assetReturnRequestApi.getHistory(selectedRequest?.pk)}
          modelName={`Asset Return Request #${selectedRequest?.pk}`}
        />

        <style jsx global>{`
          .entity-list-row:hover .entity-name-link {
            text-decoration: underline;
            text-decoration-thickness: 1px;
            text-underline-offset: 2px;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default MyAssetReturnRequestsPage
