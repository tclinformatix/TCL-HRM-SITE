'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Col, Row } from 'react-bootstrap'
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

import { assetMeterReadingApi } from './utils/assetMeterReadingApi'
import { useAssetMeterReadingTableConfig } from './hooks/useAssetMeterReadingTableConfig'
import AssetMeterReadingFilters from './components/AssetMeterReadingFilters'
import AssetMeterReadingTableSection from './components/AssetMeterReadingTableSection'
import AssetMeterReadingModal from './modals/AssetMeterReadingModal'

const AssetMeterReadingPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  // Permissions check for feature: asset-meter-reading
  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-meter-reading', [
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
  const meterType = searchParams.get('meter_type') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Local States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [meterTypeOptionsMap, setMeterTypeOptionsMap] = useState({})
  
  const [readings, setReadings] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [searchText, setSearchText] = useState(searchTextFromUrl)
  
  // Create / Update Modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedReading, setSelectedReading] = useState(null)
  
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useTimedState('')
  
  // Delete Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  useEffect(() => {
    document.title = companyName ? `Meter Readings - ${companyName} - NEXORA` : 'Meter Readings - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // Fetch readings list
  const fetchReadings = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetMeterReadingApi.get(companyId, size, page, filters)
        setReadings(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch meter readings.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [],
  )

  // Fetch utils for dropdowns (assets, meter types)
  const loadOptions = useCallback(
    async (companyId) => {
      if (!companyId) {
        setAssets([])
        setMeterTypeOptionsMap({})
        return
      }

      try {
        const utils = await assetMeterReadingApi.getUtils(companyId)
        setAssets(Array.isArray(utils?.assets) ? utils.assets : [])
        setMeterTypeOptionsMap(utils?.meter_type || {})
      } catch (err) {
        setAssets([])
        setMeterTypeOptionsMap({})
        showToast(err.message || 'Failed to load asset options.', 'danger')
      }
    },
    [],
  )

  // Initialize companies and default selection
  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetMeterReadingApi.getUtils()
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
      setReadings([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['asset_id', 'meter_type', 'date_from', 'date_to', 'search', 'page'])
    },
    [loadOptions, patchUrl],
  )

  // Active filters object
  const activeFilters = useMemo(() => {
    const filters = {}
    if (assetId) filters.asset_id = assetId
    if (meterType) filters.meter_type = meterType
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [assetId, meterType, dateFrom, dateTo, searchTextFromUrl])

  // Dropdown formatted options
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const assetFilterOptions = useMemo(
    () => assets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})` })),
    [assets],
  )

  const meterTypeDropdownOptions = useMemo(
    () => Object.entries(meterTypeOptionsMap || {}).map(([value, label]) => ({ value, label })),
    [meterTypeOptionsMap],
  )

  const handleResetFilter = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['asset_id', 'meter_type', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const canResetFilter = useMemo(
    () => Boolean(assetId || meterType || dateFrom || dateTo || searchTextFromUrl),
    [assetId, meterType, dateFrom, dateTo, searchTextFromUrl],
  )

  // Fetch readings list with debounce
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchReadings(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchReadings, initLoading])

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

  // Handle Edit Action (loads details from API, then opens modal)
  const handleEditClick = useCallback(async (reading) => {
    setTableLoading(true)
    try {
      const details = await assetMeterReadingApi.getById(reading.id)
      setSelectedReading(details)
      setShowEditModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to fetch meter reading details.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  // Handle Save (Create / Update)
  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')

      try {
        if (selectedReading) {
          // Edit mode
          await assetMeterReadingApi.update(selectedReading.id, payload)
          showToast('Meter reading updated successfully.', 'success')
          setShowEditModal(false)
          setSelectedReading(null)
        } else {
          // Create mode
          await assetMeterReadingApi.create(payload)
          showToast('Meter reading created successfully.', 'success')
          setShowCreateModal(false)
        }
        await fetchReadings(company, page, pageSize, activeFilters)
      } catch (err) {
        setModalError(err.message || 'Failed to save meter reading.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, fetchReadings, page, pageSize, activeFilters, selectedReading],
  )

  // Handle Delete
  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedReading?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetMeterReadingApi.delete(selectedReading.id)
      setShowDeleteModal(false)
      setSelectedReading(null)
      showToast('Meter reading deleted successfully.', 'success')
      await fetchReadings(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete meter reading.')
    } finally {
      setDeleting(false)
    }
  }, [selectedReading, fetchReadings, company, page, pageSize, activeFilters])

  // Get table column and action configuration
  const { columns, actions } = useAssetMeterReadingTableConfig({
    can,
    assets,
    router,
    company,
    setDeleteError,
    setShowDeleteModal,
    setSelectedReading,
    recordHistory: {
      show: () => recordHistory.show(),
    },
  })

  // Table action callbacks intercept for single-reading history
  const handleHistoryAction = useCallback(
    (reading) => {
      setSelectedReading(reading)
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
    return <LoadingComponent subName="Asset Management" title="Asset Meter Readings" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="asset-meter-reading" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Meter Readings" />

        <Row>
          <Col xl={12}>
            <AssetMeterReadingFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              assetOptions={assetFilterOptions}
              meterTypeOptions={meterTypeDropdownOptions}
              filters={{
                asset_id: assetId,
                meter_type: meterType,
                date_from: dateFrom,
                date_to: dateTo,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateReading={() => setShowCreateModal(true)}
              onOpenHistory={historyModal.show}
            />

            <AssetMeterReadingTableSection
              data={readings}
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
              onRowClick={(row) => router.push(`/asset-management/asset-meter-reading/${row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row cursor-pointer'}
              emptyAction={
                can.create
                  ? {
                      label: 'Create Reading',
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
        <AssetMeterReadingModal
          show={showCreateModal}
          companyName={companyName}
          assetOptions={assetFilterOptions}
          meterTypeOptions={meterTypeDropdownOptions}
          reading={null}
          onHide={() => {
            setShowCreateModal(false)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
        />

        {/* Edit Modal */}
        <AssetMeterReadingModal
          show={showEditModal}
          companyName={companyName}
          assetOptions={assetFilterOptions}
          meterTypeOptions={meterTypeDropdownOptions}
          reading={selectedReading}
          onHide={() => {
            setShowEditModal(false)
            setSelectedReading(null)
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
            setSelectedReading(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Meter Reading"
          message="Are you sure you want to delete this asset meter reading?"
          itemName={selectedReading ? `Reading: ${selectedReading.reading_value} for ${selectedReading.asset_code}` : ''}
          submitting={deleting}
          error={deleteError}
        />

        {/* Global/Model Audit History Modal */}
        <HistoryViewModal show={historyModal.open} fetchData={assetMeterReadingApi.getHistory} onHide={historyModal.hide} />

        {/* Single Record Audit History Modal */}
        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetMeterReadingApi.getHistory(selectedReading?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelectedReading(null)
          }}
          modelName="Asset Meter Reading"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetMeterReadingPage
