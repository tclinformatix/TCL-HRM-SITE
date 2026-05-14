'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { assetReturnRequestApi } from './utils/assetReturnRequestApi'
import AssetReturnRequestFilters from './components/AssetReturnRequestFilters'
import AssetReturnRequestTableSection from './components/AssetReturnRequestTableSection'
import { useAssetReturnRequestTableConfig } from './hooks/useAssetReturnRequestTableConfig'
import { EMPTY_PAGINATION, DEFAULT_PAGE_SIZE } from '@/utils/pagination'
import { toPositiveInt } from '@/utils/query'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'

const AllAssetReturnRequestsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const historyModal = useModal()
  const recordHistoryModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-return-request', [
    'view',
    'update',
    'delete',
    'audit-view',
    'audit-view-model'
  ])

  const can = useMemo(() => ({
    view: hasPermission('view'),
    update: hasPermission('update'),
    delete: hasPermission('delete'),
    auditView: hasPermission('audit-view'),
    auditViewModel: hasPermission('audit-view-model'),
  }), [hasPermission])

  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const assignmentId = searchParams.get('assignment_id') || ''
  const search = searchParams.get('search') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [assignmentOptions, setAssignmentOptions] = useState([])

  const [requests, setRequests] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [localSearchText, setLocalSearchText] = useState(search)
  const [selectedRequest, setSelectedRequest] = useState(null)

  const fetchRequests = useCallback(async (companyId, page, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await assetReturnRequestApi.getAllRequests({
        company_id: companyId,
        page,
        page_size: size,
        ...filters,
      })
      setRequests(data.results || [])
      setPagination({
        currentPage: data.current_page || 1,
        totalPage: data.total_pages || 1,
        totalRecords: data.count || 0,
        nextPage: data.next,
        previousPage: data.previous,
      })
    } catch (err) {
      setRequests([])
      setPagination(EMPTY_PAGINATION)
      showToast(err.message || 'Failed to fetch return requests.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId, catId = null) => {
    if (!companyId) {
      setCategoryOptions([])
      setSubCategoryOptions([])
      setStatusFilterOptions([])
      setAssignmentOptions([])
      return
    }
    try {
      if (!catId) {
        const data = await assetReturnRequestApi.getUtils({ company_id: companyId })
        setCategoryOptions(data.categories || [])
        const statusList = Object.entries(data.status || {}).map(([id, name]) => ({ value: id, label: name }))
        setStatusFilterOptions(statusList)
        
        const urlCatId = searchParams.get('category_id')
        if (urlCatId) {
          const subData = await assetReturnRequestApi.getUtils({ company_id: companyId, category_id: urlCatId })
          setSubCategoryOptions(subData.sub_categories || [])
          setAssignmentOptions(subData.assignments || [])
        } else {
          setSubCategoryOptions([])
          setAssignmentOptions([])
        }
      } else {
        const data = await assetReturnRequestApi.getUtils({ company_id: companyId, category_id: catId })
        setSubCategoryOptions(data.sub_categories || [])
        setAssignmentOptions(data.assignments || [])
      }
    } catch (err) {
      showToast(err.message || 'Failed to load options.', 'danger')
    }
  }, [searchParams])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetReturnRequestApi.getUtils({})
        const list = data.companies || []
        setCompanies(list)
        
        if (list.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !list.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = list[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl({ company: targetCompanyId })
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, [loadOptions, patchUrl, searchParams])

  useEffect(() => {
    if (!company || initLoading) return
    const filters = {
      status,
      category_id: categoryId,
      sub_category_id: subCategoryId,
      assignment_id: assignmentId,
      search,
    }
    const debounce = setTimeout(() => {
      fetchRequests(company, page, pageSize, filters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [company, page, pageSize, status, categoryId, subCategoryId, assignmentId, search, fetchRequests, initLoading])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (localSearchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: localSearchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [localSearchText, patchUrl, searchParams])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categoryOptions, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategoryOptions, 'id', 'name')
  const filterAssignmentOptions = useMemo(() => {
    return (assignmentOptions || []).map((item) => ({
      value: String(item.pk),
      label: `${item.asset_name} (${item.asset_code})`,
    }))
  }, [assignmentOptions])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'assignment_id', 'search', 'page'])
    },
    [loadOptions, patchUrl],
  )

  const handleFilterChange = useCallback(async (key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id', 'assignment_id'])
      await loadOptions(company, value)
    } else {
      patchUrl({ [key]: value, page: '1' })
    }
  }, [patchUrl, company, loadOptions])

  const handleResetFilter = useCallback(async () => {
    setLocalSearchText('')
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'assignment_id', 'search', 'page'])
    await loadOptions(company)
  }, [patchUrl, company, loadOptions])

  const { columns, actions } = useAssetReturnRequestTableConfig({
    can,
    onView: (row) => router.push(`/asset-management/all-asset-return-requests/${row.pk}?company=${company}`),
    onEdit: (row) => router.push(`/asset-management/all-asset-return-requests/${row.pk}/edit?company=${company}`),
    onDelete: (row) => {
      showToast('Delete functionality to be implemented.', 'info')
    },
    onHistory: (row) => {
      setSelectedRequest(row)
      recordHistoryModal.show()
    },
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="All Asset Return Requests"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="All Asset Return Requests" />
        <Row>
          <Col xl={12}>
            <AssetReturnRequestFilters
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
              canResetFilter={Boolean(status || categoryId || subCategoryId || assignmentId || search)}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={historyModal.show}
            />

            <AssetReturnRequestTableSection
              data={requests}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={localSearchText}
              onSearchChange={setLocalSearchText}
              onClearSearch={() => {
                setLocalSearchText('')
                patchUrl({ search: '' })
              }}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={(row) => router.push(`/asset-management/all-asset-return-requests/${row.pk}?company=${company}`)}
              rowClassName={() => 'entity-list-row'}
            />
          </Col>
        </Row>

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={() => {
            recordHistoryModal.hide()
            setSelectedRequest(null)
          }}
          fetchData={() => assetReturnRequestApi.getRequestHistory(selectedRequest?.pk)}
          modelName={`Asset Return Request #${selectedRequest?.pk}`}
        />

        <HistoryViewModal
          show={historyModal.open}
          onHide={historyModal.hide}
          fetchData={assetReturnRequestApi.getRequestModelHistory}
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

export default AllAssetReturnRequestsPage
