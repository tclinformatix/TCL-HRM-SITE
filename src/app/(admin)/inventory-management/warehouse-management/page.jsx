'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { warehouseApi } from './utils/warehouseApi'
import WarehouseFilters from './components/WarehouseFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useWarehouseTableConfig } from './hooks/useWarehouseTableConfig'
import WarehouseDashboardSection from './components/dashboard/WarehouseDashboardSection'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import SmoothCollapse from '@/components/ui/SmoothCollapse'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateWarehouseModal from './modals/CreateWarehouseModal'

const WarehousePage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, can } = useModulePermissions('warehouse-management', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])
  const { can: reportsCan } = useModulePermissions('inventory-reports', ['export'])

  const warehouseType = searchParams.get('warehouse_type') || ''
  const projectId = searchParams.get('project_id') || ''
  const costCenterId = searchParams.get('cost_center_id') || ''
  const isActive = searchParams.get('is_active') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [showStats, setShowStats] = useState(false)
  const [warehouses, setWarehouses] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [warehouseTypes, setWarehouseTypes] = useState({})
  const [optionsCompany, setOptionsCompany] = useState('')
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedWarehouse, setSelectedWarehouse] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchWarehouses = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await warehouseApi.list(companyId, size, pageNum, filters)
      setWarehouses(data.results || [])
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
        showToast(err.message || 'Failed to fetch warehouses.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setWarehouseTypes({})
      setOptionsCompany('')
      return
    }

    try {
      const utils = await warehouseApi.getUtils({ static: 'true' })
      setWarehouseTypes(utils?.warehouse_types || {})
      setOptionsCompany(companyId)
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
        const data = await warehouseApi.getUtils({ static: 'true' })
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
    if (warehouseType) filters.warehouse_type = warehouseType
    if (projectId) filters.project_id = projectId
    if (costCenterId) filters.cost_center_id = costCenterId
    if (isActive) filters.is_active = isActive
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [warehouseType, projectId, costCenterId, isActive, searchTextFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchWarehouses(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchWarehouses, initLoading])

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
      setWarehouses([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['warehouse_type', 'project_id', 'cost_center_id', 'is_active', 'search', 'page'])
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
    patchUrl({}, ['warehouse_type', 'project_id', 'cost_center_id', 'is_active', 'search', 'page'])
  }, [patchUrl])

  // Form Submission for Create Warehouse
  const handleCreateWarehouse = async (data) => {
    setSubmitting(true)
    try {
      const res = await warehouseApi.create(data)
      showToast('Warehouse created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/warehouse-management/${res.id}?company=${company}`)
      } else {
        fetchWarehouses(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create warehouse.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Warehouse confirmation
  const handleDeleteWarehouse = async () => {
    if (!selectedWarehouse?.id) return
    setSubmitting(true)
    try {
      await warehouseApi.delete(selectedWarehouse.id)
      showToast('Warehouse deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedWarehouse(null)
      fetchWarehouses(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete warehouse.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt or useMemo
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const warehouseTypeOptions = useMemo(() => {
    return Object.entries(warehouseTypes || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [warehouseTypes])

  // Paginated, server-searchable pickers (MetadataBuilder keys of warehouse/utils)
  const projectField = useUtilsOptions(warehouseApi.getUtils, 'projects', {
    params: { company_id: optionsCompany },
    enabled: !!optionsCompany,
    valueKey: 'project_code',
    labelKey: (p) => `${p.project_code} - ${p.project_name}`,
    searchParam: 'project_search',
  })
  const costCenterField = useUtilsOptions(warehouseApi.getUtils, 'cost_centers', {
    params: { company_id: optionsCompany },
    enabled: !!optionsCompany,
    labelKey: 'cost_center_name',
    searchParam: 'cost_center_search',
  })
  const projectOptions = projectField.options
  const costCenterOptions = costCenterField.options

  const { columns, actions, searchPlaceholder } = useWarehouseTableConfig({
    onView: (row) => {
      router.push(`/inventory-management/warehouse-management/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedWarehouse(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedWarehouse(row)
      deleteConfirmModal.show()
    },
  })

  return (
    <PageAccessGuard featureName="warehouse-management" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Warehouse"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Warehouse Management" />
      <Row>
        <Col xl={12}>
          <WarehouseFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            warehouseTypeOptions={warehouseTypeOptions}
            projectOptions={projectOptions}
            projectDropdown={projectField.dropdownProps}
            costCenterOptions={costCenterOptions}
            costCenterDropdown={costCenterField.dropdownProps}
            filters={{
              warehouse_type: warehouseType,
              project_id: projectId,
              cost_center_id: costCenterId,
              is_active: isActive,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
            canExport={Boolean(reportsCan?.export)}
            preActions={
              <AnalyticsButton
                show={showStats}
                onClick={() => setShowStats(!showStats)}
                label="Inventory Overview"
                icon="solar:chart-square-bold"
              />
            }
          />

          {company && (
            <SmoothCollapse in={showStats}>
              <div className="mb-3">
                <WarehouseDashboardSection
                  company={company}
                  isOpen={true}
                  onClose={() => setShowStats(false)}
                />
              </div>
            </SmoothCollapse>
          )}

          <SmartTableSection
            data={warehouses}
            columns={columns}
            actions={actions}
            can={can}
            searchPlaceholder={searchPlaceholder}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={company}
            onRowClick={(row) => router.push(`/inventory-management/warehouse-management/${row.id}?company=${company}`)}
            emptyText="No Warehouse Records Found."
            selectCompanyText="Select A Company To Load Warehouses."
          />
        </Col>
      </Row>

      <CreateWarehouseModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateWarehouse}
        warehouseTypeOptions={warehouseTypeOptions}
        projectOptions={projectOptions}
        projectDropdown={projectField.dropdownProps}
        costCenterOptions={costCenterOptions}
        costCenterDropdown={costCenterField.dropdownProps}
        submitting={submitting}
        initialFilters={{
          warehouse_type: warehouseType,
          project_id: projectId,
          cost_center_id: costCenterId,
          is_active: isActive,
        }}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedWarehouse(null)
        }}
        onConfirm={handleDeleteWarehouse}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this warehouse?"
        itemName={selectedWarehouse?.name}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={warehouseApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedWarehouse(null)
        }}
        fetchData={() => warehouseApi.getHistory(selectedWarehouse?.id)}
        modelName={`Warehouse: ${selectedWarehouse?.name}`}
      />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default WarehousePage
