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
import { binLocationApi } from './utils/binLocationApi'
import BinLocationFilters from './components/BinLocationFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useBinLocationTableConfig } from './hooks/useBinLocationTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateBinLocationModal from './modals/CreateBinLocationModal'

const BinLocationPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'bin-location': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('bin-location', 'view'),
      create: hasPermission('bin-location', 'create'),
      update: hasPermission('bin-location', 'update'),
      delete: hasPermission('bin-location', 'delete'),
      auditView: hasPermission('bin-location', 'audit-view'),
      auditViewModel: hasPermission('bin-location', 'audit-view-model'),
    }),
    [hasPermission],
  )

  const warehouseId = searchParams.get('warehouse_id') || ''
  const isActive = searchParams.get('is_active') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [binLocations, setBinLocations] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [warehouses, setWarehouses] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedBin, setSelectedBin] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchBinLocations = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await binLocationApi.list(companyId, size, pageNum, filters)
      setBinLocations(data.results || [])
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
        showToast(err.message || 'Failed to fetch bin locations.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setWarehouses([])
      return
    }

    try {
      const utils = await binLocationApi.getUtils(companyId)
      setWarehouses(Array.isArray(utils?.warehouse) ? utils.warehouse : [])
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
        const data = await binLocationApi.getUtils()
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
    if (warehouseId) filters.warehouse_id = warehouseId
    if (isActive) filters.is_active = isActive
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [warehouseId, isActive, searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchBinLocations(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchBinLocations, initLoading])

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
      setBinLocations([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['warehouse_id', 'is_active', 'search', 'page'])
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
    patchUrl({}, ['warehouse_id', 'is_active', 'search', 'page'])
  }, [patchUrl])

  // Form Submission for Create Bin Location
  const handleCreateBin = async (data) => {
    setSubmitting(true)
    try {
      const res = await binLocationApi.create(data)
      showToast('Bin Location created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/bin-location/${res.id}?company=${company}`)
      } else {
        fetchBinLocations(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Bin Location confirmation
  const handleDeleteBin = async () => {
    if (!selectedBin?.id) return
    setSubmitting(true)
    try {
      await binLocationApi.delete(selectedBin.id)
      showToast('Bin Location deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedBin(null)
      fetchBinLocations(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const warehouseOptions = useOpt(warehouses, 'id', 'name')

  const { columns, actions, searchPlaceholder } = useBinLocationTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/bin-location/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedBin(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedBin(row)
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
        title="Bin Location"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="bin-location" requiredAction="view">
      <PageTitle title="Bin Location Management" />
      <Row>
        <Col xl={12}>
          <BinLocationFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            warehouseOptions={warehouseOptions}
            filters={{
              warehouse_id: warehouseId,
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
            data={binLocations}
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
            onRowClick={(row) => router.push(`/inventory-management/bin-location/${row.id}?company=${company}`)}
            emptyText="No Bin Locations Found."
            selectCompanyText="Select A Company To Load Bin Locations."
          />
        </Col>
      </Row>

      <CreateBinLocationModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateBin}
        warehouseOptions={warehouseOptions}
        submitting={submitting}
        initialFilters={{
          warehouse_id: warehouseId,
          is_active: isActive,
        }}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedBin(null)
        }}
        onConfirm={handleDeleteBin}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this bin location?"
        itemName={selectedBin?.name}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={binLocationApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedBin(null)
        }}
        fetchData={() => binLocationApi.getHistory(selectedBin?.id)}
        modelName={`Bin Location: ${selectedBin?.name}`}
      />
    </PageAccessGuard>
  )
}

export default BinLocationPage
