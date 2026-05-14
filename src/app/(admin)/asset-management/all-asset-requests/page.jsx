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
import { allAssetRequestApi } from './utils/allAssetRequestApi'
import AllAssetRequestFilters from './components/AllAssetRequestFilters'
import AllAssetRequestTableSection from './components/AllAssetRequestTableSection'
import { useAllAssetRequestTableConfig } from './hooks/useAllAssetRequestTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useTimedState from '@/hooks/useTimedState'
import AssetAssignModal from './modals/AssetAssignModal'

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const toStatusOptionsFromUtils = (utils) => {
  const raw = utils?.asset_status || utils?.asset_statuses || utils?.status || utils?.statuses || utils?.asset_status_options || utils?.status_options

  if (!raw) return []

  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (!item) return null
        if (typeof item === 'string') return { value: item, label: toStatusLabel(item) }
        if (typeof item === 'object' && item.value) return { value: String(item.value), label: item.label || toStatusLabel(item.value) }
        return null
      })
      .filter(Boolean)
  }

  if (typeof raw === 'object') {
    return Object.entries(raw).map(([value, label]) => ({ value: String(value), label: String(label || toStatusLabel(value)) }))
  }

  return []
}

const AllAssetRequestsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('all-asset-requests', [
    'view',
    'create',
    'update',
    'delete',
    'assign',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      assign: hasPermission('assign'),
    }),
    [hasPermission],
  )

  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const requestType = searchParams.get('request_type') || ''
  const projectId = searchParams.get('project_code') || ''
  const employeeId = searchParams.get('employee_id') || ''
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
  const [projectOptions, setProjectOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [assetOptions, setAssetOptions] = useState([])
  const [locationOptions, setLocationOptions] = useState([])
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useTimedState('')

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])

  const fetchRequests = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await allAssetRequestApi.list(companyId, size, page, filters)
        setRequests(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch asset requests.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
  )

  const loadOptions = useCallback(
    async (companyId, categoryId = null) => {
      if (!companyId) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        setStatusFilterOptions([])
        setProjectOptions([])
        setEmployeeOptions([])
        return
      }

      try {
        const utils = await allAssetRequestApi.getUtils(companyId, categoryId)
        if (!categoryId) {
          setCategoryOptions(Array.isArray(utils?.categories) ? utils.categories : [])
          setProjectOptions(Array.isArray(utils?.projects) ? utils.projects : [])
          setEmployeeOptions(Array.isArray(utils?.employees) ? utils.employees : [])
          setStatusFilterOptions(toStatusOptionsFromUtils(utils))
        }
        setSubCategoryOptions(Array.isArray(utils?.sub_categories) ? utils.sub_categories : [])
      } catch (err) {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    },
    [],
  )

  useEffect(() => {
    document.title = companyName ? `All Asset Requests - ${companyName} - NEXORA` : 'All Asset Requests - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await allAssetRequestApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          const urlCategoryId = searchParams.get('category_id')
          let targetCompanyId = urlCompanyId
          
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId, urlCategoryId)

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
    if (requestType) filters.request_type = requestType
    if (projectId) filters.project_code = projectId
    if (employeeId) filters.employee_id = employeeId
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, categoryId, subCategoryId, requestType, projectId, employeeId, searchTextFromUrl])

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
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'request_type', 'project_code', 'employee_id', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(async (key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
      await loadOptions(company, value)
    } else {
      patchUrl({ [key]: value, page: '1' })
    }
  }, [patchUrl, company, loadOptions])

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'request_type', 'project_code', 'employee_id', 'search', 'page'])
    await loadOptions(company)
  }, [patchUrl, company, loadOptions])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categoryOptions, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategoryOptions, 'id', 'sub_category_name')
  const filterProjectOptions = useOpt(projectOptions, 'project_code', 'project_name')
  const filterEmployeeOptions = useOpt(employeeOptions, 'employee_id', (emp) => `${emp.employee_full_name} (${emp.employee_id})`)
  const requestTypeOptions = [
    { value: 'PERSONAL', label: 'Personal' },
    { value: 'PROJECT', label: 'Project' },
  ]

  // ── Modals ────────────────────────────────────────────────────────────────
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')

  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const assignModal = useModal()

  const handleAssignOpen = useCallback(async (row) => {
    setSelectedRequest(row)
    assignModal.show()
    setAssignError('')
    
    // Load assets and locations for the selected request's category
    try {
      const companyId = company
      const categoryId = row.category?.id || row.category_id
      const utils = await allAssetRequestApi.getUtils(companyId, categoryId)
      setAssetOptions(Array.isArray(utils?.assets) ? utils.assets : [])
      setLocationOptions(Array.isArray(utils?.locations) ? utils.locations : [])
    } catch (err) {
      showToast('Failed to load assignment options.', 'danger')
    }
  }, [company, assignModal])

  const handleAssign = async (data) => {
    if (!selectedRequest?.id) return
    setAssigning(true)
    setAssignError('')
    try {
      await allAssetRequestApi.assign(selectedRequest.id, data)
      showToast('Asset assigned successfully.', 'success')
      assignModal.hide()
      setSelectedRequest(null)
      fetchRequests(company, page, pageSize, activeFilters)
    } catch (err) {
      setAssignError(err.message || 'Failed to assign asset.')
    } finally {
      setAssigning(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedRequest?.id) return
    setDeleting(true)
    setDeleteError('')
    try {
      // Assuming allAssetRequestApi has a delete method if needed, but the user didn't provide one.
      // If it's the same as my-asset-request, we might need to add it.
      // For now, I'll just check if it exists.
      if (allAssetRequestApi.delete) {
        await allAssetRequestApi.delete(selectedRequest.id)
        showToast('Asset request deleted successfully.', 'success')
        deleteModal.hide()
        setSelectedRequest(null)
        fetchRequests(company, page, pageSize, activeFilters)
      } else {
        throw new Error('Delete functionality not implemented for All Asset Requests.')
      }
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset request.')
    } finally {
      setDeleting(false)
    }
  }

  const { columns, actions } = useAllAssetRequestTableConfig({
    can,
    onAssign: handleAssignOpen,
    onDelete: (row) => {
      setSelectedRequest(row)
      deleteModal.show()
    },
    onView: (row) => {
      router.push(`/asset-management/all-asset-requests/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedRequest(row)
      recordHistory.show()
    },
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="All Asset Requests" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="all-asset-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="All Asset Requests" />
        <Row>
          <Col xl={12}>
            <AllAssetRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              projectOptions={filterProjectOptions}
              employeeOptions={filterEmployeeOptions}
              requestTypeOptions={requestTypeOptions}
              filters={{
                status,
                category_id: categoryId,
                sub_category_id: subCategoryId,
                request_type: requestType,
                project_code: projectId,
                employee_id: employeeId,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(status || categoryId || subCategoryId || requestType || projectId || employeeId || searchTextFromUrl)}
              canCreate={false} // Typically "All Requests" is read-only or managed, not for creating new ones.
              onOpenHistory={historyModal.show}
            />

            <AllAssetRequestTableSection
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
              onRowClick={(row) => router.push(`/asset-management/all-asset-requests/${row.id}?company=${company}`)}
            />
          </Col>
        </Row>

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide()
            setSelectedRequest(null)
          }}
          onConfirm={handleDeleteConfirm}
          submitting={deleting}
          error={deleteError}
          title="Delete Asset Request"
          message={`Are you sure you want to delete asset request #${selectedRequest?.id}?`}
        />

        <RecordHistoryModal
          show={historyModal.open}
          onHide={historyModal.hide}
          fetchData={allAssetRequestApi.getModelHistory}
          modelName="Asset Requests"
        />

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={() => {
            recordHistory.hide()
            setSelectedRequest(null)
          }}
          fetchData={() => allAssetRequestApi.getHistory(selectedRequest?.id)}
          modelName={`Asset Request #${selectedRequest?.id}`}
        />

        <AssetAssignModal
          show={assignModal.open}
          onHide={() => {
            assignModal.hide()
            setSelectedRequest(null)
          }}
          onAssign={handleAssign}
          company={company}
          assetOptions={assetOptions}
          locationOptions={locationOptions}
          submitting={assigning}
          error={assignError}
        />
      </>
    </PageAccessGuard>
  )
}

export default AllAssetRequestsPage
