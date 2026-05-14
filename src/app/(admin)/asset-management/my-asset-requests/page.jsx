'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { assetApi } from '../asset/utils/assetApi'
import { assetRequestApi } from './utils/assetRequestApi'
import MyAssetRequestFilters from './components/MyAssetRequestFilters'
import MyAssetRequestTableSection from './components/MyAssetRequestTableSection'
import { useMyAssetRequestTableConfig } from './hooks/useMyAssetRequestTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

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

const MyAssetRequestsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('my-asset-requests', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      submit: hasPermission('submit'),
    }),
    [hasPermission],
  )

  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const requestType = searchParams.get('request_type') || ''
  const projectId = searchParams.get('project_id') || ''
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
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])

  const fetchRequests = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetRequestApi.list(companyId, size, page, filters)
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
        return
      }

      try {
        const utils = await assetApi.getUtils(companyId, categoryId)
        if (!categoryId) {
          setCategoryOptions(Array.isArray(utils?.asset_categories) ? utils.asset_categories : [])
          setProjectOptions(Array.isArray(utils?.projects) ? utils.projects : [])
        }
        setSubCategoryOptions(Array.isArray(utils?.asset_sub_categories) ? utils.asset_sub_categories : [])
        setStatusFilterOptions(toStatusOptionsFromUtils(utils))
      } catch (err) {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    },
    [],
  )

  useEffect(() => {
    document.title = companyName ? `My Asset Requests - ${companyName} - NEXORA` : 'My Asset Requests - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetApi.getUtils()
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
    if (projectId) filters.project_id = projectId
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, categoryId, subCategoryId, requestType, projectId, searchTextFromUrl])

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
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'request_type', 'project_id', 'search', 'page'])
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
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'request_type', 'project_id', 'search', 'page'])
    await loadOptions(company)
  }, [patchUrl, company, loadOptions])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categoryOptions, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategoryOptions, 'id', 'name')
  const filterProjectOptions = useOpt(projectOptions, 'id', (p) => `${p.name} (${p.code})`)
  const requestTypeOptions = [
    { value: 'PERSONAL', label: 'Personal' },
    { value: 'PROJECT', label: 'Project' },
  ]

  const { columns, actions } = useMyAssetRequestTableConfig({
    can,
    onDelete: (row) => {
      // TODO: Open Delete Modal
    },
    onView: (row) => {
      router.push(`/asset-management/my-asset-requests/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      // TODO: Open History Modal for specific request
    },
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="My Asset Requests" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="my-asset-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="My Asset Requests" />
        <Row>
          <Col xl={12}>
            <MyAssetRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              projectOptions={filterProjectOptions}
              requestTypeOptions={requestTypeOptions}
              filters={{
                status,
                category_id: categoryId,
                sub_category_id: subCategoryId,
                request_type: requestType,
                project_id: projectId,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(status || categoryId || subCategoryId || requestType || projectId || searchTextFromUrl)}
              canCreate={can.create}
              onCreateRequest={() => {
                // TODO: Open Create Modal
              }}
            />

            <MyAssetRequestTableSection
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
              onRowClick={(row) => router.push(`/asset-management/my-asset-requests/${row.id}?company=${company}`)}
            />
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default MyAssetRequestsPage



