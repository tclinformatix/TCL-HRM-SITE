'use client'

import LoadingComponent from '@/components/LoadingComponent'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { usePagePermissions } from '@/hooks/usePermissions'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import AssetSubCategoryFilters from './components/AssetSubCategoryFilters'
import { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { assetSubCategoryApi } from './utils/assetSubCategoryApi'
import AssetSubCategoryTableSection from './components/AssetSubCategoryTableSection'

const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }
const SEARCH_KEYS = ['name', 'code_prefix']

const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: valFn(item), label: labelFn(item) }))

function AssetSubCategoryPage() {
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-sub-category', [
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
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const rowsRef = useRef([])
  const pageSizeRef = useRef(DEFAULT_PAGE_SIZE)
  const activeBackendSearch = useRef('')
  const searchTimerRef = useRef(null)

  const [searchText, setSearchText] = useState('')
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [categories, setCategories] = useState([])
  const [tableLoading, setTableLoading] = useState(false)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [rows, setRows] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const categoryMap = useMemo(() => {
    const map = {}
    categories.forEach((c) => {
      map[c.id] = c.name
    })
    return map
  }, [categories])

  useEffect(() => {
    rowsRef.current = rows
  }, [rows])
  console.log(rowsRef.current)

  const displayRows = useMemo(() => {
    if (!searchText) return rows
    const lowerSearch = searchText.toLowerCase()
    const filtered = rows.filter((row) => {
      return SEARCH_KEYS.some((key) =>
        String(row[key] ?? '')
          .toLowerCase()
          .includes(lowerSearch),
      )
    })
    return filtered
  }, [rows, searchText])

  const companyName = useMemo(
    () => companies.find((c) => c.id === company)?.company_name ?? companies.find((c) => c.id === company)?.name ?? '',
    [companies, company],
  )

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (c) => c.id,
        (c) => c.company_name ?? c.name ?? '',
      ),
    [companies],
  )

  const columns = useMemo(
    () => [
      {
        key: 'code_prefix',
        label: 'Code',
        render: (val) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {val ?? '-'}
          </Badge>
        ),
      },
      { key: 'name', label: 'Name' },
      {
        key: 'category',
        label: 'Category',
        render: (value) => <span>{categoryMap[value] ?? `#${value}`}</span>,
      },
    ],
    [categoryMap],
  )
  const fetchSubCategories = useCallback(
    async (companyId, page, size, search) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetSubCategoryApi.get(companyId, size, page, search || undefined)
        setRows(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showAlert(err.message || 'Failed to fetch asset sub-categories.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert],
  )

  const handlePageSizeChange = useCallback(
    (size) => {
      setPageSize(size)
      pageSizeRef.current = size
      activeBackendSearch.current = ''
      setSearchText('')
      fetchSubCategories(company, 1, size, '')
    },
    [company, fetchSubCategories],
  )

  useEffect(() => {
    clearTimeout(searchTimerRef.current)

    if (!searchText) {
      if (activeBackendSearch.current !== '') {
        activeBackendSearch.current = ''
        fetchSubCategories(company, 1, pageSizeRef.current, '')
      }
      return
    }

    const q = searchText.toLowerCase()
    const clientHasMatch = rowsRef.current.some((row) =>
      SEARCH_KEYS.some((key) =>
        String(row[key] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )

    if (clientHasMatch) return

    searchTimerRef.current = setTimeout(() => {
      activeBackendSearch.current = searchText
      fetchSubCategories(company, 1, pageSizeRef.current, searchText)
    }, 500)

    return () => clearTimeout(searchTimerRef.current)
  }, [searchText, fetchSubCategories, company])

  const loadCategories = useCallback(
    async (companyId) => {
      if (!companyId) {
        setCategories([])
        return
      }
      try {
        const data = await assetSubCategoryApi.getUtils(companyId)
        setCategories(data.categories || [])
      } catch (err) {
        setCategories([])
        showAlert(err.message || 'Failed to load asset categories.', 'danger')
      }
    },
    [showAlert],
  )

  const handleCompanyChange = useCallback(
    async (companyId) => {
      setCompany(companyId)
      setSearchText('')
      setRows([])
      setPagination(EMPTY_PAGINATION)
      await Promise.all([loadCategories(companyId), fetchSubCategories(companyId, 1, DEFAULT_PAGE_SIZE, '')])
    },
    [fetchSubCategories, loadCategories],
  )

  useEffect(() => {
    document.title = companyName ? `Asset Sub Categories - ${companyName} - NEXORA` : 'Asset Sub Categories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetSubCategoryApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const firstCompanyId = companyList[0].id
          setCompany(firstCompanyId)
          await Promise.all([loadCategories(firstCompanyId), fetchSubCategories(firstCompanyId, 1, DEFAULT_PAGE_SIZE, '')])
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Sub Categories"
        message={permissionsLoading ? 'Checking permissions...' : 'Loading data...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-sub-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Sub Categories" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((prev) => ({ ...prev, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}
        <Row>
          <Col xl={12}>
            <AssetSubCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              // onCreateSubCategory={() => openModal('create')}
              // onOpenHistory={historyModal.show}
            />
            <AssetSubCategoryTableSection
              data={displayRows}
              columns={columns}
              // actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => fetchSubCategories(company, page, pageSizeRef.current, activeBackendSearch.current)}
              company={company}
              onRowClick={(row) => openModal('view', row)}
            />
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategoryPage
