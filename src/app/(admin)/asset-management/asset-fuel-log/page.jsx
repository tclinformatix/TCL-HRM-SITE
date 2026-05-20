'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import useOpt from '@/hooks/useOpt'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'

import { assetFuelLogApi } from './utils/assetFuelLogApi'
import { useAssetFuelLogTableConfig } from './hooks/useAssetFuelLogTableConfig'
import AssetFuelLogFilters from './components/AssetFuelLogFilters'
import AssetFuelLogStats from './components/AssetFuelLogStats'
import AssetFuelLogTableSection from './components/AssetFuelLogTableSection'
import AssetFuelLogModal from './modals/AssetFuelLogModal'

const AssetFuelLogPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // Permissions check for feature: asset-fuel-log
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-fuel-log', [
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

  // Filters from URL
  const assetId = searchParams.get('asset_id') || ''
  const fuelType = searchParams.get('fuel_type') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Local States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [fuelTypeOptionsMap, setFuelTypeOptionsMap] = useState({})
  const [fuelUnitOptionsMap, setFuelUnitOptionsMap] = useState({})
  const [suppliers, setSuppliers] = useState([])

  const [logs, setLogs] = useState([])
  const [grandTotalCost, setGrandTotalCost] = useState(0)
  const [filteredTotalCost, setFilteredTotalCost] = useState(0)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [searchText, setSearchText] = useState(searchTextFromUrl)

  // Create / Delete Modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedLog, setSelectedLog] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')

  // Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  useEffect(() => {
    document.title = companyName ? `Fuel Logs - ${companyName} - NEXORA` : 'Fuel Logs - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch fuel logs
  const fetchLogs = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetFuelLogApi.get(companyId, size, page, filters)
        setLogs(data.results || [])
        setGrandTotalCost(data.grand_total_cost || 0)
        setFilteredTotalCost(data.filtered_total_cost || 0)
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch fuel logs.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
  )

  // Fetch utils for dropdowns (assets, fuel types, units, suppliers)
  const loadOptions = useCallback(
    async (companyId) => {
      if (!companyId) {
        setAssets([])
        setFuelTypeOptionsMap({})
        setFuelUnitOptionsMap({})
        setSuppliers([])
        return
      }

      try {
        const utils = await assetFuelLogApi.getUtils(companyId)
        setAssets(Array.isArray(utils?.assets) ? utils.assets : [])
        setFuelTypeOptionsMap(utils?.fuel_type || {})
        setFuelUnitOptionsMap(utils?.fuel_unit || {})
        setSuppliers(Array.isArray(utils?.suppliers) ? utils.suppliers : [])
      } catch (err) {
        setAssets([])
        setFuelTypeOptionsMap({})
        setFuelUnitOptionsMap({})
        setSuppliers([])
        showToast(err.message || 'Failed to load asset options.', 'danger')
      }
    },
    [],
  )

  // Initialize companies and default selection
  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetFuelLogApi.getUtils()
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
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Handle company change
  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setLogs([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      setGrandTotalCost(0)
      setFilteredTotalCost(0)
      await loadOptions(id)
      patchUrl({ company: id }, ['asset_id', 'fuel_type', 'date_from', 'date_to', 'search', 'page'])
    },
    [loadOptions, patchUrl],
  )

  // Active filters
  const activeFilters = useMemo(() => {
    const filters = {}
    if (assetId) filters.asset_id = assetId
    if (fuelType) filters.fuel_type = fuelType
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [assetId, fuelType, dateFrom, dateTo, searchTextFromUrl])

  // Options formatting
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const assetFilterOptions = useMemo(
    () => assets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})`, name: item.name, asset_code: item.asset_code })),
    [assets],
  )

  const fuelTypeDropdownOptions = useMemo(
    () => Object.entries(fuelTypeOptionsMap || {}).map(([value, label]) => ({ value, label })),
    [fuelTypeOptionsMap],
  )

  const fuelUnitDropdownOptions = useMemo(
    () => Object.entries(fuelUnitOptionsMap || {}).map(([value, label]) => ({ value, label })),
    [fuelUnitOptionsMap],
  )

  const supplierDropdownOptions = useMemo(
    () => suppliers.map((item) => ({ value: String(item.id), label: item.supplier_name })),
    [suppliers],
  )

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['asset_id', 'fuel_type', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const canResetFilter = useMemo(
    () => Boolean(assetId || fuelType || dateFrom || dateTo || searchTextFromUrl),
    [assetId, fuelType, dateFrom, dateTo, searchTextFromUrl],
  )

  // Fetch fuel logs with debounce
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchLogs(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchLogs, initLoading])

  // Debounce search text updates to URL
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

  // Handle Save (Create Only)
  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')

      try {
        await assetFuelLogApi.create(payload)
        showToast('Fuel log created successfully.', 'success')
        setShowCreateModal(false)
        await fetchLogs(company, page, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to save fuel log.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, fetchLogs, page, pageSize, activeFilters],
  )

  // Handle Delete
  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedLog?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetFuelLogApi.delete(selectedLog.id)
      setShowDeleteModal(false)
      setSelectedLog(null)
      showToast('Fuel log deleted successfully.', 'success')
      await fetchLogs(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete fuel log.')
    } finally {
      setDeleting(false)
    }
  }, [selectedLog, fetchLogs, company, page, pageSize, activeFilters])

  // Get table columns and row actions
  const { columns, actions } = useAssetFuelLogTableConfig({
    can,
    assets: assets,
    fuelTypes: fuelTypeOptionsMap,
    router,
    company,
    setDeleteError,
    setShowDeleteModal,
    setSelectedLog,
    recordHistory: {
      show: () => recordHistory.show(),
    },
  })

  const handleHistoryAction = useCallback(
    (log) => {
      setSelectedLog(log)
      recordHistory.show()
    },
    [recordHistory],
  )

  const customActions = useMemo(() => {
    return actions.map((act) => {
      if (act.key === 'history') {
        return {
          ...act,
          onClick: handleHistoryAction,
        }
      }
      return act
    })
  }, [actions, handleHistoryAction])

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="Asset Fuel Logs" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset-fuel-log" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Fuel Logs" />

        <Row>
          <Col xl={12}>
            <AssetFuelLogFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              fuelTypeOptions={fuelTypeDropdownOptions}
              filters={{
                asset_id: assetId,
                fuel_type: fuelType,
                date_from: dateFrom,
                date_to: dateTo,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateLog={() => setShowCreateModal(true)}
              onOpenHistory={historyModal.show}
            />

            {company && (
              <AssetFuelLogStats
                grandTotalCost={grandTotalCost}
                filteredTotalCost={filteredTotalCost}
                loading={tableLoading}
              />
            )}

            <AssetFuelLogTableSection
              data={logs}
              columns={columns}
              actions={customActions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => patchUrl({ page: String(page) })}
              company={company}
              onRowClick={(row) => router.push(`/asset-management/asset-fuel-log/${row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row cursor-pointer'}
              emptyAction={
                can.create
                  ? {
                      label: 'Create Fuel Log',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: () => setShowCreateModal(true),
                    }
                  : null
              }
            />
          </Col>
        </Row>

        {/* Create Modal */}
        <AssetFuelLogModal
          show={showCreateModal}
          assetOptions={assetFilterOptions}
          fuelTypeOptions={fuelTypeDropdownOptions}
          fuelUnitOptions={fuelUnitDropdownOptions}
          supplierOptions={supplierDropdownOptions}
          log={null}
          defaultAssetId={assetId}
          onHide={() => {
            setShowCreateModal(false)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
        />

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setSelectedLog(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Fuel Log"
          message="Are you sure you want to delete this asset fuel log entry?"
          itemName={selectedLog ? `Fuel entry of value $${selectedLog.total_cost} for ${selectedLog.asset_code}` : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Global/Model Audit History Modal */}
        <HistoryViewModal show={historyModal.open} fetchData={assetFuelLogApi.getHistory} onHide={historyModal.hide} />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetFuelLogApi.getHistory(selectedLog?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedLog(null)
          }}
          modelName="Asset Fuel Log"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetFuelLogPage
