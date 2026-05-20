'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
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

import { assetWorkLogApi } from './utils/assetWorkLogApi'
import { useAssetWorkLogTableConfig } from './hooks/useAssetWorkLogTableConfig'
import AssetWorkLogFilters from './components/AssetWorkLogFilters'
import AssetWorkLogStats from './components/AssetWorkLogStats'
import AssetWorkLogTableSection from './components/AssetWorkLogTableSection'
import AssetWorkLogModal from './modals/AssetWorkLogModal'

// Nested Modals for inline creation requirements
import AssetMeterReadingModal from '@/app/(admin)/asset-management/asset-meter-reading/modals/AssetMeterReadingModal'
import AssetFuelLogModal from '@/app/(admin)/asset-management/asset-fuel-log/modals/AssetFuelLogModal'
import { assetMeterReadingApi } from '@/app/(admin)/asset-management/asset-meter-reading/utils/assetMeterReadingApi'
import { assetFuelLogApi } from '@/app/(admin)/asset-management/asset-fuel-log/utils/assetFuelLogApi'

const EMPTY_WORK_LOG_FORM = {
  asset: '',
  asset_meter_reading: '',
  asset_fuel_reading: '',
  work_date: '',
  start_time: '',
  end_time: '',
  start_meter: '',
  end_meter: '',
  project: '',
  cost_center: '',
  operator: '',
  work_description: '',
  remarks: '',
}

const AssetWorkLogPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // Permissions check for feature: asset-work-log
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-work-log', [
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
  const projectId = searchParams.get('project_id') || ''
  const operatorId = searchParams.get('operator_id') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Local States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [projects, setProjects] = useState([])
  const [costCenters, setCostCenters] = useState([])
  const [operators, setOperators] = useState([])

  const [logs, setLogs] = useState([])
  const [grandTotalHours, setGrandTotalHours] = useState(0)
  const [filteredTotalHours, setFilteredTotalHours] = useState(0)
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [searchText, setSearchText] = useState(searchTextFromUrl)

  // Modals Control
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [workLogFormData, setWorkLogFormData] = useState(EMPTY_WORK_LOG_FORM)
  const [selectedLog, setSelectedLog] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')

  // Inline Nested Creation Modals Control
  const [showNestedMeterModal, setShowNestedMeterModal] = useState(false)
  const [showNestedFuelModal, setShowNestedFuelModal] = useState(false)
  const [nestedAssetId, setNestedAssetId] = useState('')
  const [nestedMeterUtils, setNestedMeterUtils] = useState({ meter_type: {} })
  const [nestedFuelUtils, setNestedFuelUtils] = useState({ fuel_type: {}, fuel_unit: {}, suppliers: [] })
  const [refreshOptionsTrigger, setRefreshOptionsTrigger] = useState(0)

  // Delete State
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  const handleOpenCreateModal = () => {
    setWorkLogFormData({
      ...EMPTY_WORK_LOG_FORM,
      asset: assetId ? String(assetId) : '',
    })
    setShowCreateModal(true)
  }

  useEffect(() => {
    document.title = companyName ? `Work Logs - ${companyName} - NEXORA` : 'Work Logs - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch work logs
  const fetchLogs = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetWorkLogApi.get(companyId, size, page, filters)
        setLogs(data.results || [])
        setGrandTotalHours(data.grand_total_run_hours || 0)
        setFilteredTotalHours(data.filtered_total_run_hours || 0)
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch work logs.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
  )

  // Fetch dynamic utils lists
  const loadOptions = useCallback(
    async (companyId) => {
      if (!companyId) {
        setAssets([])
        setProjects([])
        setCostCenters([])
        setOperators([])
        return
      }

      try {
        const utils = await assetWorkLogApi.getUtils(companyId)
        setAssets(Array.isArray(utils?.assets) ? utils.assets : [])
        setProjects(Array.isArray(utils?.projects) ? utils.projects : [])
        setCostCenters(Array.isArray(utils?.cost_centers) ? utils.cost_centers : [])
        setOperators(Array.isArray(utils?.operators) ? utils.operators : [])
      } catch (err) {
        setAssets([])
        setProjects([])
        setCostCenters([])
        setOperators([])
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    },
    [],
  )

  // Initialize companies lists
  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetWorkLogApi.getUtils()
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
      setGrandTotalHours(0)
      setFilteredTotalHours(0)
      await loadOptions(id)
      patchUrl({ company: id }, ['asset_id', 'project_id', 'operator_id', 'date_from', 'date_to', 'search', 'page'])
    },
    [loadOptions, patchUrl],
  )

  // Formatted dropdown options
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const assetFilterOptions = useMemo(
    () => assets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})` })),
    [assets],
  )

  const projectDropdownOptions = useMemo(
    () => projects.map((item) => ({ value: String(item.project_code), label: item.project_name })),
    [projects],
  )

  const costCenterDropdownOptions = useMemo(
    () => costCenters.map((item) => ({ value: String(item.id), label: item.cost_center_name })),
    [costCenters],
  )

  const operatorDropdownOptions = useMemo(
    () => operators.map((item) => ({ value: String(item.id), label: item.operator_name || `Operator ID: ${item.id}` })),
    [operators],
  )

  const activeFilters = useMemo(() => {
    const filters = {}
    if (assetId) filters.asset_id = assetId
    if (projectId) filters.project_id = projectId
    if (operatorId) filters.operator_id = operatorId
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [assetId, projectId, operatorId, dateFrom, dateTo, searchTextFromUrl])

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['asset_id', 'project_id', 'operator_id', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const canResetFilter = useMemo(
    () => Boolean(assetId || projectId || operatorId || dateFrom || dateTo || searchTextFromUrl),
    [assetId, projectId, operatorId, dateFrom, dateTo, searchTextFromUrl],
  )

  // Fetch work logs with debounce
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
        await assetWorkLogApi.create(payload)
        showToast('Work log created successfully.', 'success')
        setShowCreateModal(false)
        await fetchLogs(company, page, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to save work log.')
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
      await assetWorkLogApi.delete(selectedLog.id)
      setShowDeleteModal(false)
      setSelectedLog(null)
      showToast('Work log deleted successfully.', 'success')
      await fetchLogs(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete work log.')
    } finally {
      setDeleting(false)
    }
  }, [selectedLog, fetchLogs, company, page, pageSize, activeFilters])

  // Nested Creation Trigger Handlers
  const handleTriggerNestedMeter = async (selectedAssetVal) => {
    setNestedAssetId(selectedAssetVal)
    try {
      const utils = await assetMeterReadingApi.getUtils(company)
      setNestedMeterUtils(utils)
      setShowCreateModal(false) // Temporarily hide main modal
      setShowNestedMeterModal(true)
    } catch (err) {
      showToast('Failed to load meter options.', 'danger')
    }
  }

  const handleTriggerNestedFuel = async (selectedAssetVal) => {
    setNestedAssetId(selectedAssetVal)
    try {
      const utils = await assetFuelLogApi.getUtils(company)
      setNestedFuelUtils(utils)
      setShowCreateModal(false) // Temporarily hide main modal
      setShowNestedFuelModal(true)
    } catch (err) {
      showToast('Failed to load fuel options.', 'danger')
    }
  }

  const handleNestedMeterSave = async (payload) => {
    setSubmitting(true)
    try {
      await assetMeterReadingApi.create(payload)
      showToast('Meter reading created successfully!', 'success')
      setShowNestedMeterModal(false)
      setRefreshOptionsTrigger((p) => p + 1) // forces dynamic dropdown reload
      setShowCreateModal(true) // Restore main modal
    } catch (err) {
      showToast(err.message || 'Failed to create meter reading.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleNestedFuelSave = async (payload) => {
    setSubmitting(true)
    try {
      await assetFuelLogApi.create(payload)
      showToast('Fuel log created successfully!', 'success')
      setShowNestedFuelModal(false)
      setRefreshOptionsTrigger((p) => p + 1) // forces dynamic dropdown reload
      setShowCreateModal(true) // Restore main modal
    } catch (err) {
      showToast(err.message || 'Failed to create fuel log.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Get table columns and row actions
  const { columns, actions } = useAssetWorkLogTableConfig({
    can,
    assets: assets,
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
    return <LoadingComponent subName="Asset Management" title="Asset Work Logs" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset-work-log" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Work Logs" />

        <Row>
          <Col xl={12}>
            <AssetWorkLogFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              projectOptions={projectDropdownOptions}
              operatorOptions={operatorDropdownOptions}
              filters={{
                asset_id: assetId,
                project_id: projectId,
                operator_id: operatorId,
                date_from: dateFrom,
                date_to: dateTo,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateLog={handleOpenCreateModal}
              onOpenHistory={historyModal.show}
            />

            {company && (
              <AssetWorkLogStats
                grandTotalHours={grandTotalHours}
                filteredTotalHours={filteredTotalHours}
                loading={tableLoading}
              />
            )}

            <AssetWorkLogTableSection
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
              onRowClick={(row) => router.push(`/asset-management/asset-work-log/${row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row cursor-pointer'}
              emptyAction={
                can.create
                  ? {
                      label: 'Create Work Log',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: handleOpenCreateModal,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        {/* Create Work Log Modal */}
        <AssetWorkLogModal
          show={showCreateModal}
          company={company}
          assetOptions={assetFilterOptions}
          projectOptions={projectDropdownOptions}
          costCenterOptions={costCenterDropdownOptions}
          operatorOptions={operatorDropdownOptions}
          log={null}
          formData={workLogFormData}
          setFormData={setWorkLogFormData}
          onHide={() => {
            setShowCreateModal(false)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
          onTriggerCreateMeterReading={handleTriggerNestedMeter}
          onTriggerCreateFuelLog={handleTriggerNestedFuel}
          refreshTrigger={refreshOptionsTrigger}
        />

        {/* Nested Reading Creation Modal */}
        <AssetMeterReadingModal
          show={showNestedMeterModal}
          companyName={companyName}
          assetOptions={assets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})`, asset_code: item.asset_code, name: item.name }))}
          meterTypeOptions={Object.entries(nestedMeterUtils?.meter_type || {}).map(([value, label]) => ({ value, label }))}
          reading={null}
          defaultAssetId={nestedAssetId}
          onHide={() => {
            setShowNestedMeterModal(false)
            setShowCreateModal(true) // Restore main modal
          }}
          onSave={handleNestedMeterSave}
          submitting={submitting}
          error={null}
        />

        {/* Nested Fuel Creation Modal */}
        <AssetFuelLogModal
          show={showNestedFuelModal}
          assetOptions={assets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})`, asset_code: item.asset_code, name: item.name }))}
          fuelTypeOptions={Object.entries(nestedFuelUtils?.fuel_type || {}).map(([value, label]) => ({ value, label }))}
          fuelUnitOptions={Object.entries(nestedFuelUtils?.fuel_unit || {}).map(([value, label]) => ({ value, label }))}
          supplierOptions={(nestedFuelUtils?.suppliers || []).map((item) => ({ value: String(item.id), label: item.supplier_name }))}
          log={null}
          defaultAssetId={nestedAssetId}
          onHide={() => {
            setShowNestedFuelModal(false)
            setShowCreateModal(true) // Restore main modal
          }}
          onSave={handleNestedFuelSave}
          submitting={submitting}
          error={null}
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
          title="Delete Work Log"
          message="Are you sure you want to delete this asset work log entry?"
          itemName={selectedLog ? `Work log for ${selectedLog.asset_code} on ${selectedLog.work_date}` : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Global/Model Audit History Modal */}
        <HistoryViewModal show={historyModal.open} fetchData={assetWorkLogApi.getHistory} onHide={historyModal.hide} />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetWorkLogApi.getHistory(selectedLog?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedLog(null)
          }}
          modelName="Asset Work Log"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetWorkLogPage
