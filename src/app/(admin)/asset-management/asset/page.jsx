'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetSubCategoryApi } from '../asset-sub-category/utils/assetSubCategoryApi'
import { assetApi } from './utils/assetApi'
import AssetFilters from './components/AssetFilters'
import AssetTableSection from './components/AssetTableSection'
import AssetModal from './modals/AssetModal'

const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }
const EMPTY_FILTERS = {
  status: '',
  category_id: '',
  sub_category_id: '',
  current_location_id: '',
  project_code: '',
  custodian_employee_id: '',
}

const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: String(valFn(item)), label: String(labelFn(item)) }))
const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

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

const AssetPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))
  const autoOpenCreateHandledRef = useRef(false)

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset', [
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

  const historyModal = useModal()
  const recordHistory = useModal()
  const alertTimeoutRef = useRef(null)

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [locationFilterOptions, setLocationFilterOptions] = useState([])
  const [projectFilterOptions, setProjectFilterOptions] = useState([])
  const [employeeFilterOptions, setEmployeeFilterOptions] = useState([])
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    category_id: searchParams.get('category_id') || '',
    sub_category_id: searchParams.get('sub_category_id') || '',
    current_location_id: searchParams.get('current_location_id') || '',
    project_code: searchParams.get('project_code') || '',
    custodian_employee_id: searchParams.get('custodian_employee_id') || '',
  })
  const [appliedFilters, setAppliedFilters] = useState({})
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const createModalCategoryId = searchParams.get('create_category_id') || searchParams.get('category_id') || ''
  const createModalSubCategoryId = searchParams.get('create_sub_category_id') || searchParams.get('sub_category_id') || ''

  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })

    if (alertTimeoutRef.current) {
      clearTimeout(alertTimeoutRef.current)
    }

    setAlert({ show: true, message, type })
    alertTimeoutRef.current = setTimeout(() => {
      setAlert((prev) => ({ ...prev, show: false }))
      alertTimeoutRef.current = null
    }, 5000)
  }, [])

  useEffect(
    () => () => {
      if (alertTimeoutRef.current) {
        clearTimeout(alertTimeoutRef.current)
      }
    },
    [],
  )

  const updateQuery = useCallback(
    (page, size, filtersData, compId) => {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('page_size', String(size))
      if (compId) params.set('company', String(compId))

      const filterKeys = ['search', 'status', 'category_id', 'sub_category_id', 'current_location_id', 'project_code', 'custodian_employee_id']
      filterKeys.forEach((k) => {
        if (filtersData[k]) params.set(k, filtersData[k])
      })

      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router],
  )

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  useEffect(() => {
    document.title = companyName ? `Assets - ${companyName} - NEXORA` : 'Assets - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  const fetchAssets = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetApi.get(companyId, size, page, filters)
        const resolvedPage = data.current_page ?? 1
        setAssets(data.results || [])
        setPagination({
          currentPage: resolvedPage,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
        updateQuery(resolvedPage, size, filters, companyId)
      } catch (err) {
        showAlert(err.message || 'Failed to fetch assets.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert, updateQuery],
  )

  const loadCreateOptions = useCallback(
    async (companyId) => {
      if (!companyId) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        setStatusFilterOptions([])
        setLocationFilterOptions([])
        setProjectFilterOptions([])
        setEmployeeFilterOptions([])
        return
      }

      try {
        const [categoryData, subCategoryData, utils] = await Promise.all([
          assetCategoryApi.get(companyId, 200, 1),
          assetSubCategoryApi.get(companyId, 200, 1),
          assetApi.getUtils(companyId),
        ])

        setCategoryOptions(categoryData.results || [])
        setSubCategoryOptions(subCategoryData.results || [])
        setStatusFilterOptions(toStatusOptionsFromUtils(utils))
        setLocationFilterOptions(
          Array.isArray(utils?.locations) ? utils.locations.map((item) => ({ value: String(item.id), label: item.location_name })) : [],
        )
        setProjectFilterOptions(
          Array.isArray(utils?.projects) ? utils.projects.map((item) => ({ value: String(item.code), label: `${item.name} (${item.code})` })) : [],
        )
        setEmployeeFilterOptions(
          Array.isArray(utils?.employees)
            ? utils.employees.map((item) => ({ value: String(item.employee_id), label: `${item.employee_full_name} (${item.employee_id})` }))
            : [],
        )
      } catch (err) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        setStatusFilterOptions([])
        setLocationFilterOptions([])
        setProjectFilterOptions([])
        setEmployeeFilterOptions([])
        showAlert(err.message || 'Failed to load asset options.', 'danger')
      }
    },
    [showAlert],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetCategoryApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          // URL as source of truth
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId
          
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)

          const initialSearch = searchParams.get('search') || ''
          const initialFilterObj = {
            search: initialSearch,
            status: searchParams.get('status') || '',
            category_id: searchParams.get('category_id') || '',
            sub_category_id: searchParams.get('sub_category_id') || '',
            current_location_id: searchParams.get('current_location_id') || '',
            project_code: searchParams.get('project_code') || '',
            custodian_employee_id: searchParams.get('custodian_employee_id') || '',
          }

          await Promise.all([
            loadCreateOptions(targetCompanyId),
            fetchAssets(targetCompanyId, initialPageRef.current, initialPageSizeRef.current, initialFilterObj),
          ])

          // Sync URL if needed
          if (!urlCompanyId) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const shouldOpenCreate = searchParams.get('open_create') === '1'
    if (!shouldOpenCreate || autoOpenCreateHandledRef.current) return
    if (!can.create || permissionsLoading || initLoading) return

    autoOpenCreateHandledRef.current = true
    setShowCreateModal(true)

    const params = new URLSearchParams(searchParams.toString())
    params.delete('open_create')
    params.delete('create_category_id')
    params.delete('create_sub_category_id')
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }, [can.create, permissionsLoading, initLoading, pathname, router, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setAssets([])
      setPagination(EMPTY_PAGINATION)
      setFilters(EMPTY_FILTERS)
      setAppliedFilters({})
      setSearchText('')
      await Promise.all([loadCreateOptions(id), fetchAssets(id, 1, pageSize, {})])
    },
    [fetchAssets, loadCreateOptions, pageSize],
  )

  const activeFilters = useMemo(() => {
    const filters = {}
    const search = String(searchText || '').trim()

    Object.assign(filters, appliedFilters)

    if (search) {
      filters.search = search
    }

    return filters
  }, [appliedFilters, searchText])

  const filterCategoryOptions = useMemo(() => categoryOptions.map((item) => ({ value: String(item.id), label: item.name })), [categoryOptions])

  const filterSubCategoryOptions = useMemo(() => {
    if (!filters.category_id) {
      return subCategoryOptions.map((item) => ({ value: String(item.id), label: item.name }))
    }

    return subCategoryOptions
      .filter((item) => String(item.category) === String(filters.category_id))
      .map((item) => ({ value: String(item.id), label: item.name }))
  }, [subCategoryOptions, filters.category_id])

  useEffect(() => {
    if (!filters.sub_category_id) return

    // Wait until options are available to avoid clearing query-based defaults on first render.
    if (subCategoryOptions.length === 0) return

    const selectedSubCategory = subCategoryOptions.find((item) => String(item.id) === String(filters.sub_category_id))
    if (!selectedSubCategory) {
      setFilters((prev) => ({ ...prev, sub_category_id: '' }))
      return
    }

    if (filters.category_id && String(selectedSubCategory.category) !== String(filters.category_id)) {
      setFilters((prev) => ({ ...prev, sub_category_id: '' }))
    }
  }, [filters.sub_category_id, filters.category_id, subCategoryOptions])

  const handleResetFilter = useCallback(async () => {
    setFilters(EMPTY_FILTERS)
    setAppliedFilters({})
    setSearchText('')
    await fetchAssets(company, 1, pageSize, {})
  }, [fetchAssets, company, pageSize])

  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => {
      if (key === 'category_id') {
        return { ...prev, category_id: value, sub_category_id: '' }
      }
      return { ...prev, [key]: value }
    })
  }, [])

  const canResetFilter = useMemo(() => Object.values(filters).some(Boolean) || Boolean(String(searchText || '').trim()), [filters, searchText])

  useEffect(() => {
    const nextAppliedFilters = Object.entries(filters).reduce((acc, [key, value]) => {
      if (!value) return acc
      acc[key] = value
      return acc
    }, {})
    setAppliedFilters(nextAppliedFilters)
  }, [filters])

  useEffect(() => {
    if (!company) return

    const debounce = setTimeout(() => {
      fetchAssets(company, 1, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, pageSize, activeFilters, fetchAssets])

  const handlePageSizeChange = useCallback(
    (size) => {
      setPageSize(size)
      fetchAssets(company, 1, size, activeFilters)
    },
    [company, fetchAssets, activeFilters],
  )

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')

      try {
        const created = await assetApi.create(payload)
        const createdAssetId = created?.id ?? created?.asset?.id ?? created?.data?.id

        setShowCreateModal(false)

        if (createdAssetId) {
          router.push(`/asset-management/asset/${createdAssetId}?company=${company}`)
          return
        }

        showAlert('Asset created successfully.', 'success')
        await fetchAssets(company, pagination.currentPage, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to create asset.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, fetchAssets, pagination.currentPage, pageSize, showAlert, activeFilters, router],
  )

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedAsset?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      const result = await assetApi.delete(selectedAsset.id)
      setShowDeleteModal(false)
      setSelectedAsset(null)
      showAlert(result?.message || 'Asset deleted successfully.', 'success')
      await fetchAssets(company, pagination.currentPage, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset.')
    } finally {
      setDeleting(false)
    }
  }, [selectedAsset, showAlert, fetchAssets, company, pagination.currentPage, pageSize, activeFilters])

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (item) => item.id,
        (item) => item.company_name,
      ),
    [companies],
  )

  const columns = useMemo(
    () => [
      {
        key: 'asset_code',
        label: 'Code',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="asset-name-link fw-medium text-dark">{value ?? '—'}</span>,
      },
      { key: 'category_name', label: 'Category' },
      { key: 'sub_category_name', label: 'Sub Category' },
      {
        key: 'status',
        label: 'Status',
        render: (value) => {
          if (!value) return '—'
          return String(value)
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())
        },
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (asset) => {
          setSelectedAsset(asset)
          setDeleteError('')
          setShowDeleteModal(true)
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (asset) => {
          setSelectedAsset(asset)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, recordHistory],
  )

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="Assets" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Assets" />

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
            <AssetFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              locationOptions={locationFilterOptions}
              projectOptions={projectFilterOptions}
              custodianOptions={employeeFilterOptions}
              filters={filters}
              onFilterChange={handleFilterChange}
              searchText={searchText}
              onSearchTextChange={setSearchText}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateAsset={() => setShowCreateModal(true)}
              onOpenHistory={historyModal.show}
            />

            <AssetTableSection
              data={assets}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => fetchAssets(company, page, pageSize, activeFilters)}
              company={company}
              onRowClick={(row) => router.push(`/asset-management/asset/${row.id}?company=${company}`)}
              rowClassName={() => 'asset-list-row'}
              emptyAction={
                can.create
                  ? {
                      label: 'Create Asset',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => setShowCreateModal(true),
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <AssetModal
          show={showCreateModal}
          company={company}
          companyName={companyName}
          categoryOptions={categoryOptions}
          subCategoryOptions={subCategoryOptions}
          initialCategoryId={createModalCategoryId}
          initialSubCategoryId={createModalSubCategoryId}
          onHide={() => {
            setShowCreateModal(false)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
        />

        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setSelectedAsset(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Asset"
          message="Are you sure you want to delete this asset?"
          itemName={selectedAsset?.name}
          submitting={deleting}
          error={deleteError}
        />

        <HistoryViewModal show={historyModal.open} fetchData={assetApi.getHistory} onHide={historyModal.hide} />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetApi.getHistory(selectedAsset?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedAsset(null)
          }}
          modelName="Asset"
        />

        <style jsx global>{`
          .asset-list-row:hover .asset-name-link {
            text-decoration: underline;
            text-decoration-thickness: 1px;
            text-underline-offset: 2px;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AssetPage
