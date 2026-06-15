'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { normalizeQueryValue, isValidId, toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import { getItemId, getRecordId } from '@/utils/data'
import useOpt from '@/hooks/useOpt'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetApi } from './utils/assetApi'
import AssetFilters from './components/AssetFilters'
import AssetTableSection from './components/AssetTableSection'
import AssetModal from './modals/AssetModal'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'
import { useAssetTableConfig } from './hooks/useAssetTableConfig'



const EMPTY_FILTERS = {
  status: '',
  category_id: '',
  sub_category_id: '',
  current_location_id: '',
  project_code: '',
  custodian_employee_id: '',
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
  const patchUrl = useUrlFilter()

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

  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const locationId = searchParams.get('current_location_id') || ''
  const projectCode = searchParams.get('project_code') || ''
  const custodianId = searchParams.get('custodian_employee_id') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [locationFilterOptions, setLocationFilterOptions] = useState([])
  const [projectFilterOptions, setProjectFilterOptions] = useState([])
  const [employeeFilterOptions, setEmployeeFilterOptions] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const createModalCategoryId = searchParams.get('create_category_id') || categoryId || ''
  const createModalSubCategoryId = searchParams.get('create_sub_category_id') || subCategoryId || ''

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
        setAssets(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch assets.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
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
        const utils = await assetApi.getUtils(companyId)

        setCategoryOptions(Array.isArray(utils?.asset_categories) ? utils.asset_categories : [])
        setSubCategoryOptions(Array.isArray(utils?.asset_sub_categories) ? utils.asset_sub_categories : [])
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
        showToast(err.message || 'Failed to load asset options.', 'danger')
      }
    },
    [],
  )

  const fetchSubCategoryOptions = useCallback(
    async (companyId, categoryId) => {
      if (!companyId) return
      try {
        const utils = await assetApi.getUtils(companyId, categoryId || undefined)
        setSubCategoryOptions(Array.isArray(utils?.asset_sub_categories) ? utils.asset_sub_categories : [])
      } catch (err) {
        setSubCategoryOptions([])
        showToast(err.message || 'Failed to load subcategory options.', 'danger')
      }
    },
    [],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId
          
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadCreateOptions(targetCompanyId)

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
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const shouldOpenCreate = searchParams.get('open_create') === '1'
    if (!shouldOpenCreate || autoOpenCreateHandledRef.current) return
    if (!can.create || permissionsLoading || initLoading) return

    autoOpenCreateHandledRef.current = true
    setShowCreateModal(true)

    patchUrl({}, ['open_create', 'create_category_id', 'create_sub_category_id'])
  }, [can.create, permissionsLoading, initLoading, pathname, router, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setAssets([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadCreateOptions(id)
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'current_location_id', 'project_code', 'custodian_employee_id', 'search', 'page'])
    },
    [loadCreateOptions, patchUrl],
  )

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (categoryId) filters.category_id = categoryId
    if (subCategoryId) filters.sub_category_id = subCategoryId
    if (locationId) filters.current_location_id = locationId
    if (projectCode) filters.project_code = projectCode
    if (custodianId) filters.custodian_employee_id = custodianId
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, categoryId, subCategoryId, locationId, projectCode, custodianId, searchTextFromUrl])

  const filterCategoryOptions = useMemo(() => categoryOptions.map((item) => ({ value: String(item.id), label: item.name })), [categoryOptions])

  const filterSubCategoryOptions = useMemo(() => {
    if (!categoryId) {
      return subCategoryOptions.map((item) => ({ value: String(item.id), label: item.name }))
    }

    return subCategoryOptions
      .filter((item) => String(item.category_id ?? item.category) === String(categoryId))
      .map((item) => ({ value: String(item.id), label: item.name }))
  }, [subCategoryOptions, categoryId])

  useEffect(() => {
    if (!subCategoryId) return
    if (subCategoryOptions.length === 0) return

    const selectedSubCategory = subCategoryOptions.find((item) => String(item.id) === String(subCategoryId))
    if (!selectedSubCategory || (categoryId && String(selectedSubCategory.category_id ?? selectedSubCategory.category) !== String(categoryId))) {
      patchUrl({}, ['sub_category_id'])
    }
  }, [subCategoryId, categoryId, subCategoryOptions, patchUrl])

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'current_location_id', 'project_code', 'custodian_employee_id', 'search', 'page'])
    fetchSubCategoryOptions(company, undefined)
  }, [patchUrl, fetchSubCategoryOptions, company])

  const handleFilterChange = useCallback((key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
      fetchSubCategoryOptions(company, value)
    } else {
      patchUrl({ [key]: value, page: '1' })
    }
  }, [patchUrl, fetchSubCategoryOptions, company])

  const canResetFilter = useMemo(() => 
    Boolean(status || categoryId || subCategoryId || locationId || projectCode || custodianId || searchTextFromUrl), 
    [status, categoryId, subCategoryId, locationId, projectCode, custodianId, searchTextFromUrl]
  )

  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchAssets(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchAssets, initLoading])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handlePageSizeChange = useCallback(
    (size) => {
      patchUrl({ page_size: String(size), page: '1' })
    },
    [patchUrl],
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

        showToast('Asset created successfully.', 'success')
        await fetchAssets(company, page, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to create asset.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, fetchAssets, page, pageSize, activeFilters, router],
  )

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedAsset?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      const result = await assetApi.delete(selectedAsset.id)
      setShowDeleteModal(false)
      setSelectedAsset(null)
      showToast(result?.message || 'Asset deleted successfully.', 'success')
      await fetchAssets(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset.')
    } finally {
      setDeleting(false)
    }
  }, [selectedAsset, fetchAssets, company, page, pageSize, activeFilters])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const { columns, actions } = useAssetTableConfig({
    can,
    setSelectedAsset,
    setDeleteError,
    setShowDeleteModal,
    recordHistory,
    router,
    company
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="Assets" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Assets" />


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
              filters={{
                status,
                category_id: categoryId,
                sub_category_id: subCategoryId,
                current_location_id: locationId,
                project_code: projectCode,
                custodian_employee_id: custodianId,
              }}
              onFilterChange={handleFilterChange}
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
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => patchUrl({ page: String(page) })}
              company={company}
              onRowClick={(row) => router.push(`/asset-management/asset/${row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row'}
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

      </>
    </PageAccessGuard>
  )
}

export default AssetPage
