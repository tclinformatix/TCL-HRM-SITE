'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Card, Col, Row, Tab } from 'react-bootstrap'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CardTabs from '@/components/ui/CardTabs'
import SmartTableSection from '@/components/table/SmartTableSection'
import BulkUploadModal from '@/components/ui/BulkUploadModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useTabState from '@/hooks/useTabState'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

// Header imports
import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'
import EditMessFoodingHeaderModal from '../modals/EditMessFoodingHeaderModal'

// Collection (Debited) imports
import MessFoodingCollectionSummary from '../../mess-fooding-collection/components/MessFoodingCollectionSummary'
import { messFoodingDebitedApi } from '../../mess-fooding-collection/utils/messFoodingCollectionApi'
import { useMessFoodingCollectionTableConfig } from '../../mess-fooding-collection/hooks/useMessFoodingCollectionTableConfig'
import CreateMessFoodingDebitedModal from '../../mess-fooding-collection/modals/CreateMessFoodingDebitedModal'
import EditMessFoodingDebitedModal from '../../mess-fooding-collection/modals/EditMessFoodingDebitedModal'

// Disbursement (Credited) imports
import { messFoodingDisbursementApi } from '../../mess-fooding-disbursement/utils/messFoodingDisbursementApi'
import { useMessFoodingDisbursementTableConfig } from '../../mess-fooding-disbursement/hooks/useMessFoodingDisbursementTableConfig'
import CreateMessFoodingDisbursementModal from '../../mess-fooding-disbursement/modals/CreateMessFoodingDisbursementModal'
import EditMessFoodingDisbursementModal from '../../mess-fooding-disbursement/modals/EditMessFoodingDisbursementModal'

const FEATURE_NAME = 'mess-fooding-header'

export default function MessFoodingHeaderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const pk = params?.pk || params?.id

  // URL query filter parameters
  const pageParam = Number(searchParams.get('page')) || 1
  const pageSizeParam = Number(searchParams.get('page_size')) || 20
  const searchParam = searchParams.get('search') || ''
  const startDateParam = searchParams.get('start_date') || ''
  const endDateParam = searchParams.get('end_date') || ''

  // 1. RBAC Permissions Check across all 3 modules
  const { loading: headerPermsLoading, can: headerCan } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'submit',
    'finalize',
    'export',
  ])

  const { loading: collectionPermsLoading, can: collectionCan } = useModulePermissions(
    'mess-fooding-collection',
    [
      'view',
      'create',
      'update',
      'delete',
      'audit-view',
      'audit-view-model',
      'bulk_upload',
      'bulk-upload',
      'export',
    ],
  )

  const { loading: disbursementPermsLoading, can: disbursementCan } = useModulePermissions(
    'mess-fooding-disbursement',
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  )

  // 2. Header State & Modals
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [companies, setCompanies] = useState([])
  const [submittingEditHeader, setSubmittingEditHeader] = useState(false)

  const editHeaderModal = useModal()

  // 3. Summary stats from collection list endpoint
  const [summaryStats, setSummaryStats] = useState({
    credited: 0,
    debited: 0,
    collected: 0,
    canUpdate: true,
    canSubmitHeader: false,
    canFinalizeHeader: false,
  })

  // 4. Debited (Collection) Data State
  const [debitedRecords, setDebitedRecords] = useState([])
  const [debitedLoading, setDebitedLoading] = useState(false)
  const [debitedPagination, setDebitedPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: 20,
    previousPage: false,
    nextPage: false,
  })

  const [selectedDebitedRecord, setSelectedDebitedRecord] = useState(null)
  const [submittingCreateDebited, setSubmittingCreateDebited] = useState(false)
  const [submittingEditDebited, setSubmittingEditDebited] = useState(false)
  const createDebitedModal = useModal()
  const editDebitedModal = useModal()

  // Bulk Upload & Export for Debited records
  const bulkUploadModal = useModal()
  const [uploadingBulk, setUploadingBulk] = useState(false)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const [exportFormat, setExportFormat] = useState(null)

  // 5. Disbursement Data State
  const [disbursementRecords, setDisbursementRecords] = useState([])
  const [disbursementLoading, setDisbursementLoading] = useState(false)
  const [disbursementPagination, setDisbursementPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: 20,
    previousPage: false,
    nextPage: false,
  })

  const [selectedDisbursementRecord, setSelectedDisbursementRecord] = useState(null)
  const [submittingCreateDisbursement, setSubmittingCreateDisbursement] = useState(false)
  const [submittingEditDisbursement, setSubmittingEditDisbursement] = useState(false)
  const createDisbursementModal = useModal()
  const editDisbursementModal = useModal()

  // 6. Navigation Tabs synchronized with URL parameter
  const [activeTab, setActiveTab] = useTabState('tab', 'debited', {
    validTabs: ['debited', 'disbursement'],
  })

  // Derive contextual header identity info
  const messInfo = record?.mess_fooding_information || {}
  const payPeriodInfo = record?.pay_period_information || {}
  const companyId = payPeriodInfo?.company || messInfo?.company || ''
  const isFinalized = (record?.status || '').toLowerCase() === 'finalized'
  const isDraft = (record?.status || '').toLowerCase() === 'draft'
  const isSubmitted = (record?.status || '').toLowerCase() === 'submitted'

  // Helper to extract pay period date bounds
  const { periodStartDate, periodEndDate } = useMemo(() => {
    let start = payPeriodInfo?.start_date || record?.pay_period_start_date || record?.start_date || ''
    let end = payPeriodInfo?.end_date || record?.pay_period_end_date || record?.end_date || ''

    if (!start || !end) {
      const periodName = payPeriodInfo?.period_name || record?.pay_period_name || record?.period_name || ''
      if (periodName) {
        const monthNames = [
          'january', 'february', 'march', 'april', 'may', 'june',
          'july', 'august', 'september', 'october', 'november', 'december',
        ]
        const shortMonthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
        const yearMatch = periodName.match(/\b(20\d\d|19\d\d)\b/)
        const lower = periodName.toLowerCase()
        let foundMonth = -1
        monthNames.forEach((m, idx) => {
          if (lower.includes(m)) foundMonth = idx
        })
        if (foundMonth === -1) {
          shortMonthNames.forEach((m, idx) => {
            if (new RegExp(`\\b${m}\\b`, 'i').test(lower)) foundMonth = idx
          })
        }

        if (yearMatch && foundMonth !== -1) {
          const year = parseInt(yearMatch[1], 10)
          const pad = (n) => String(n).padStart(2, '0')
          const lastDay = new Date(year, foundMonth + 1, 0).getDate()
          if (!start) start = `${year}-${pad(foundMonth + 1)}-01`
          if (!end) end = `${year}-${pad(foundMonth + 1)}-${pad(lastDay)}`
        }
      }
    }
    return { periodStartDate: start, periodEndDate: end }
  }, [payPeriodInfo, record])

  // can_update solely depends on backend response `can_update`
  const effectiveCanUpdate = Boolean(
    record?.can_update !== undefined ? record.can_update : summaryStats.canUpdate,
  )

  // 7. Load Details
  const loadDetails = useCallback(async () => {
    if (!pk) return
    setLoading(true)
    setFetchError(null)
    try {
      const data = await messFoodingHeaderApi.getDetail(pk)
      setRecord(data)
    } catch (err) {
      console.error('[MessFoodingHeaderDetails] Fetch error:', err)
      setFetchError(err.message || 'Failed to load mess fooding header details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [pk])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  // Load Companies for Edit Modals
  useEffect(() => {
    let active = true
    messFoodingHeaderApi
      .getUtils({ static: 'true' })
      .then((res) => {
        if (active && res?.companies) {
          setCompanies(res.companies)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  // 8. Load Debited Records (Collection) - only if user has collectionCan.view
  const loadDebitedData = useCallback(async () => {
    if (!pk || !collectionCan?.view || !companyId) return
    setDebitedLoading(true)
    try {
      const res = await messFoodingDebitedApi.get({
        company_id: companyId,
        mess_fooding_header_id: pk,
        pay_period_id: payPeriodInfo?.id,
        page: pageParam,
        page_size: pageSizeParam,
        search: searchParam || undefined,
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      })

      const results = Array.isArray(res) ? res : res?.results || []
      const totalRecords = res?.count ?? (Array.isArray(res) ? res.length : (results?.length || 0))
      const currentPage = Number(res?.current_page || pageParam || 1)
      const pageSize = Number(res?.page_size || pageSizeParam || 20)
      const totalPage = Number(res?.total_pages || res?.total_page || 1)
      const previousPage = Boolean(res?.previous)
      const nextPage = Boolean(res?.next)

      setDebitedRecords(results)
      setDebitedPagination({
        currentPage,
        totalPage,
        totalPages: totalPage,
        totalRecords,
        previousPage,
        nextPage,
        pageSize,
      })

      setSummaryStats({
        credited: res?.grand_total_credited || 0,
        debited: res?.grand_total_debited || 0,
        collected: res?.grand_total_collected_by_payroll || 0,
        canUpdate: Boolean(res?.can_update),
        canSubmitHeader: Boolean(res?.can_submit_header),
        canFinalizeHeader: Boolean(res?.can_finalize_header),
      })
    } catch (err) {
      console.error('[MessFoodingHeaderDetails] Debited fetch error:', err)
    } finally {
      setDebitedLoading(false)
    }
  }, [
    pk,
    collectionCan?.view,
    companyId,
    payPeriodInfo?.id,
    pageParam,
    pageSizeParam,
    searchParam,
    startDateParam,
    endDateParam,
  ])

  // 9. Load Disbursements - only if user has disbursementCan.view
  const loadDisbursementData = useCallback(async () => {
    if (!pk || !disbursementCan?.view || !companyId) return
    setDisbursementLoading(true)
    try {
      const res = await messFoodingDisbursementApi.get({
        company_id: companyId,
        mess_fooding_header_id: pk,
        pay_period_id: payPeriodInfo?.id,
        page: pageParam,
        page_size: pageSizeParam,
        search: searchParam || undefined,
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      })

      const results = Array.isArray(res) ? res : res?.results || []
      const totalRecords = res?.count ?? (Array.isArray(res) ? res.length : (results?.length || 0))
      const currentPage = Number(res?.current_page || pageParam || 1)
      const pageSize = Number(res?.page_size || pageSizeParam || 20)
      const totalPage = Number(res?.total_pages || res?.total_page || 1)
      const previousPage = Boolean(res?.previous)
      const nextPage = Boolean(res?.next)

      setDisbursementRecords(results)
      setDisbursementPagination({
        currentPage,
        totalPage,
        totalPages: totalPage,
        totalRecords,
        previousPage,
        nextPage,
        pageSize,
      })
    } catch (err) {
      console.error('[MessFoodingHeaderDetails] Disbursement fetch error:', err)
    } finally {
      setDisbursementLoading(false)
    }
  }, [
    pk,
    disbursementCan?.view,
    companyId,
    payPeriodInfo?.id,
    pageParam,
    pageSizeParam,
    searchParam,
    startDateParam,
    endDateParam,
  ])

  // Trigger sub-collection loads when details & permissions are ready
  useEffect(() => {
    if (companyId) {
      if (collectionCan?.view) {
        loadDebitedData()
      }
      if (disbursementCan?.view) {
        loadDisbursementData()
      }
    }
  }, [companyId, collectionCan?.view, disbursementCan?.view, loadDebitedData, loadDisbursementData])

  // 10. Record Actions Orchestrators (Delete, Row History & Model History Modals)
  const debitedRecordActions = useRecordActions({
    deleteApiFn: messFoodingDebitedApi.delete,
    historyApiFn: messFoodingDebitedApi.getHistory,
    modelHistoryApiFn: () =>
      messFoodingDebitedApi.getModelHistory({
        company_id: companyId,
        mess_fooding_header_id: pk,
      }),
    onDeleteSuccess: () => {
      loadDebitedData()
      loadDetails()
    },
    modelName: 'Debited Record',
  })

  const disbursementRecordActions = useRecordActions({
    deleteApiFn: messFoodingDisbursementApi.delete,
    historyApiFn: messFoodingDisbursementApi.getHistory,
    modelHistoryApiFn: () =>
      messFoodingDisbursementApi.getModelHistory({
        company_id: companyId,
        mess_fooding_header_id: pk,
      }),
    onDeleteSuccess: () => {
      loadDisbursementData()
      if (collectionCan?.view) loadDebitedData()
    },
    modelName: 'Disbursement',
  })

  // 11. Table Configurations with RBAC and can_update enforcement
  const { columns: debitedColumns, actions: debitedActions } = useMessFoodingCollectionTableConfig({
    can: collectionCan,
    canUpdate: effectiveCanUpdate,
    onEdit: (row) => {
      setSelectedDebitedRecord(row)
      editDebitedModal.show()
    },
    onDelete: debitedRecordActions.openDelete,
    onHistory: debitedRecordActions.openHistory,
  })

  const { columns: disbursementColumns, actions: disbursementActions } =
    useMessFoodingDisbursementTableConfig({
      can: disbursementCan,
      canUpdate: effectiveCanUpdate,
      onEdit: (row) => {
        setSelectedDisbursementRecord(row)
        editDisbursementModal.show()
      },
      onDelete: disbursementRecordActions.openDelete,
      onHistory: disbursementRecordActions.openHistory,
    })

  // 12. Modal Handlers
  const handleUpdateHeader = async (id, formData) => {
    setSubmittingEditHeader(true)
    try {
      await messFoodingHeaderApi.update(id, formData)
      showToast('Mess fooding header updated successfully.', 'success')
      editHeaderModal.hide()
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update header.', 'danger')
    } finally {
      setSubmittingEditHeader(false)
    }
  }

  const handleCreateDebited = async (payload) => {
    setSubmittingCreateDebited(true)
    try {
      await messFoodingDebitedApi.create(payload)
      showToast('Debited record added successfully.', 'success')
      await loadDebitedData()
    } catch (err) {
      showToast(err.message || 'Failed to add debited record.', 'danger')
      throw err
    } finally {
      setSubmittingCreateDebited(false)
    }
  }

  const handleUpdateDebited = async (payload) => {
    const recordId = selectedDebitedRecord?.pk || selectedDebitedRecord?.id
    if (!recordId) return
    setSubmittingEditDebited(true)
    try {
      await messFoodingDebitedApi.update(recordId, payload)
      showToast('Debited record updated successfully.', 'success')
      editDebitedModal.hide()
      setSelectedDebitedRecord(null)
      await loadDebitedData()
    } catch (err) {
      showToast(err.message || 'Failed to update debited record.', 'danger')
    } finally {
      setSubmittingEditDebited(false)
    }
  }

  // Bulk Upload & Download Template Handlers
  const handleDownloadTemplate = async () => {
    setDownloadingTemplate(true)
    try {
      await messFoodingDebitedApi.bulkDownloadTemplate({
        company_id: companyId,
        pay_period_id: payPeriodInfo?.id,
        mess_fooding_header_id: pk,
      })
      showToast('Template downloaded successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to download template.', 'danger')
    } finally {
      setDownloadingTemplate(false)
    }
  }

  const handleBulkUpload = async (file) => {
    setUploadingBulk(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('company_id', companyId)
      formData.append('pay_period_id', payPeriodInfo?.id)
      formData.append('mess_fooding_header_id', pk)

      await messFoodingDebitedApi.bulkUpload(formData)
      showToast('Debited records imported successfully.', 'success')
      bulkUploadModal.hide()
      await loadDebitedData()
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to import records.', 'danger')
    } finally {
      setUploadingBulk(false)
    }
  }

  // Header PDF Export Handler
  const handleExportPdf = async () => {
    setExportFormat('pdf')
    try {
      const payPeriodId = payPeriodInfo?.id || record?.pay_period
      await messFoodingHeaderApi.exportPdf({
        company_id: companyId || undefined,
        pay_period_id: payPeriodId,
        mess_fooding_header_id: pk || undefined,
      })
      showToast('Mess fooding header exported to PDF successfully.', 'success')
    } catch (err) {
      console.error('[handleExportPdf] Error:', err)
      showToast(err.message || 'Failed to export header to PDF.', 'danger')
    } finally {
      setExportFormat(null)
    }
  }

  const handleCreateDisbursement = async (payload) => {
    setSubmittingCreateDisbursement(true)
    try {
      await messFoodingDisbursementApi.create(payload)
      showToast('Disbursement added successfully.', 'success')
      createDisbursementModal.hide()
      await loadDisbursementData()
      if (collectionCan?.view) {
        await loadDebitedData()
      }
    } catch (err) {
      showToast(err.message || 'Failed to add disbursement.', 'danger')
    } finally {
      setSubmittingCreateDisbursement(false)
    }
  }

  const handleUpdateDisbursement = async (payload) => {
    const recordId = selectedDisbursementRecord?.pk || selectedDisbursementRecord?.id
    if (!recordId) return
    setSubmittingEditDisbursement(true)
    try {
      await messFoodingDisbursementApi.update(recordId, payload)
      showToast('Disbursement updated successfully.', 'success')
      editDisbursementModal.hide()
      setSelectedDisbursementRecord(null)
      await loadDisbursementData()
      if (collectionCan?.view) {
        await loadDebitedData()
      }
    } catch (err) {
      showToast(err.message || 'Failed to update disbursement.', 'danger')
    } finally {
      setSubmittingEditDisbursement(false)
    }
  }

  // 13. Header Workflow Handler
  const handleWorkflowSuccess = useCallback(async () => {
    await loadDetails()
    if (collectionCan?.view) await loadDebitedData()
    if (disbursementCan?.view) await loadDisbursementData()
  }, [loadDetails, collectionCan?.view, loadDebitedData, disbursementCan?.view, loadDisbursementData])

  // 14. Tab Navigation Configuration with Permission Guards
  const tabsConfig = useMemo(
    () => [
      {
        eventKey: 'debited',
        label: 'Collection Records',
        icon: 'solar:users-group-two-rounded-broken',
        badge: debitedPagination?.totalRecords ?? 0,
        visible: Boolean(collectionCan?.view),
      },
      {
        eventKey: 'disbursement',
        label: 'Disbursements (Credited)',
        icon: 'solar:wallet-money-broken',
        badge: disbursementPagination?.totalRecords ?? 0,
        visible: Boolean(disbursementCan?.view),
      },
    ],
    [
      collectionCan?.view,
      disbursementCan?.view,
      debitedPagination?.totalRecords,
      disbursementPagination?.totalRecords,
    ],
  )

  // Ensure active tab points to a permitted/visible tab
  useEffect(() => {
    const visibleKeys = tabsConfig.filter((t) => t.visible !== false).map((t) => t.eventKey)
    if (visibleKeys.length > 0 && !visibleKeys.includes(activeTab)) {
      setActiveTab(visibleKeys[0])
    }
  }, [tabsConfig, activeTab, setActiveTab])

  // Pay Period options for the Debited Create modal
  const payPeriodOptions = useMemo(() => {
    const periodId = payPeriodInfo?.id || record?.pay_period
    if (!periodId) return []
    return [
      {
        value: String(periodId),
        id: periodId,
        label: payPeriodInfo.period_name || `Period #${periodId}`,
        period_name: payPeriodInfo.period_name,
        start_date: periodStartDate || payPeriodInfo.start_date,
        end_date: periodEndDate || payPeriodInfo.end_date,
      },
    ]
  }, [payPeriodInfo, record, periodStartDate, periodEndDate])

  // 15. Guard checks
  if (headerPermsLoading || loading) {
    return (
      <LoadingComponent
        subName="Mess Fooding"
        title="Mess Fooding Header"
        message="Loading header details..."
      />
    )
  }

  if (fetchError || !record) {
    return (
      <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
        <div className="card my-3">
          <div className="card-body text-center py-5">
            <IconifyIcon
              icon="solar:danger-triangle-broken"
              className="text-warning mb-3"
              style={{ fontSize: '48px' }}
            />
            <h5>Header Record Not Found</h5>
            <p className="text-muted">
              {fetchError || 'The requested mess fooding header could not be loaded.'}
            </p>
            <AppButton
              variant="primary"
              pill
              onClick={() => router.push('/mess-fooding/mess-fooding-header')}
            >
              Back to Header List
            </AppButton>
          </div>
        </div>
      </PageAccessGuard>
    )
  }

  const titleText = `${messInfo.location_name || 'Location'} — ${payPeriodInfo.period_name || 'Period'}`
  const subTitleText = `${payPeriodInfo.company_name || messInfo.company_name || ''}`

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <PageTitle title="Header Details" />

      {/* Standard Details Page Header */}
      <DetailsPageHeader
        record={record}
        title={titleText}
        subTitle={subTitleText}
        can={headerCan}
        api={messFoodingHeaderApi}
        modelName="Mess Fooding Header"
        setIsEditing={editHeaderModal.show}
        fallbackUrl="/mess-fooding/mess-fooding-header"
        onDeleteSuccess={() => router.push('/mess-fooding/mess-fooding-header')}
        historyFetchData={() => messFoodingHeaderApi.getHistory(pk)}
        canHistory={headerCan.auditView}
        canUpdate={headerCan.update && effectiveCanUpdate}
        canDelete={headerCan.delete && effectiveCanUpdate}
        enableWorkflow={true}
        onWorkflowSuccess={handleWorkflowSuccess}
        canSubmit={headerCan.submit && (record?.can_submit !== undefined ? record.can_submit : (isDraft || summaryStats.canSubmitHeader))}
        canFinalize={headerCan.finalize && (record?.can_finalize !== undefined ? record.can_finalize : (isSubmitted || summaryStats.canFinalizeHeader))}
        onExportPdf={handleExportPdf}
      />

      {/* Financial Summary Card (Only rendered if user has collectionCan.view) */}
      {collectionCan?.view && (
        <div className="mt-2">
          <MessFoodingCollectionSummary
            credited={summaryStats.credited}
            debited={summaryStats.debited}
            collected={summaryStats.collected}
            onShowDisbursementSummary={
              disbursementCan?.view ? () => setActiveTab('disbursement') : undefined
            }
          />
        </div>
      )}

      {/* Master Tabbed Section */}
      <Tab.Container activeKey={activeTab} onSelect={(k) => k && setActiveTab(k)}>
        <Card className="mb-3 overflow-hidden shadow-sm border-0">
          <CardTabs
            tabs={tabsConfig}
            activeKey={activeTab}
            onSelect={(k) => {
              if (k && k !== activeTab) {
                setActiveTab(k)
                patchUrl({ tab: k, page: '1' }, ['start_date', 'end_date', 'search'])
              }
            }}
          />

          <Tab.Content className="p-3">
            {/* Tab 1: Debited Records (Employees) */}
            {collectionCan?.view && (
              <Tab.Pane eventKey="debited" mountOnEnter unmountOnExit>
                {/* Date Range Sub-Filter Row */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fs-12 fw-semibold text-muted text-uppercase me-1">
                      Filter Dates:
                    </span>
                    <div style={{ width: '155px' }}>
                      <UniversalDatePicker
                        placeholder="Start Date"
                        value={startDateParam}
                        min={periodStartDate}
                        max={endDateParam || periodEndDate}
                        defaultViewDate={periodStartDate}
                        onChange={(e) => {
                          const val = e.target.value
                          if (val && endDateParam && val > endDateParam) {
                            showToast('Start date cannot be after end date.', 'warning')
                            return
                          }
                          if (val && periodStartDate && val < periodStartDate) {
                            showToast('Start date cannot be before pay period start.', 'warning')
                            return
                          }
                          patchUrl({ start_date: val, page: '1' })
                        }}
                      />
                    </div>
                    <div style={{ width: '155px' }}>
                      <UniversalDatePicker
                        placeholder="End Date"
                        value={endDateParam}
                        min={startDateParam || periodStartDate}
                        max={periodEndDate}
                        defaultViewDate={startDateParam || periodStartDate || periodEndDate}
                        onChange={(e) => {
                          const val = e.target.value
                          if (val && startDateParam && val < startDateParam) {
                            showToast('End date cannot be before start date.', 'warning')
                            return
                          }
                          if (val && periodEndDate && val > periodEndDate) {
                            showToast('End date cannot be after pay period end.', 'warning')
                            return
                          }
                          patchUrl({ end_date: val, page: '1' })
                        }}
                      />
                    </div>
                    {(startDateParam || endDateParam || searchParam) && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        pill
                        onClick={() => {
                          patchUrl({}, ['start_date', 'end_date', 'search', 'page'])
                        }}
                      >
                        <IconifyIcon icon="solar:restart-broken" className="me-1" />
                        Reset
                      </AppButton>
                    )}
                  </div>
                </div>

                <SmartTableSection
                  title="Collection Records"
                  icon="solar:users-group-two-rounded-broken"
                  data={debitedRecords}
                  columns={debitedColumns}
                  actions={debitedActions}
                  loading={debitedLoading}
                  pagination={debitedPagination}
                  pageSize={pageSizeParam}
                  onPageChange={(p) => patchUrl({ page: String(p) })}
                  onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                  searchable
                  searchText={searchParam}
                  onSearchChange={(v) => patchUrl({ search: v, page: '1' })}
                  totalRecords={debitedPagination.totalRecords}
                  headerActions={
                    <div className="d-flex align-items-center gap-2">
                      {/* Feature Audit History Button */}
                      <ModelHistoryButton
                        show={Boolean(
                          collectionCan.auditView ||
                          collectionCan['audit-view'] ||
                          collectionCan.auditViewModel ||
                          collectionCan['audit-view-model']
                        )}
                        onClick={debitedRecordActions.modelHistoryModal.show}
                      />

                      {/* Bulk Upload Button */}
                      {(collectionCan.bulk_upload || collectionCan['bulk-upload']) && effectiveCanUpdate && (
                        <AppButton
                          variant="soft-primary"
                          size="sm"
                          pill
                          onClick={bulkUploadModal.show}
                        >
                          <IconifyIcon icon="solar:upload-track-broken" className="me-1" />
                          Bulk Upload
                        </AppButton>
                      )}

                      {/* Add Record Button */}
                      {collectionCan.create && effectiveCanUpdate && (
                        <AppButton
                          variant="primary"
                          size="sm"
                          pill
                          onClick={createDebitedModal.show}
                        >
                          <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                          Add Collection Record
                        </AppButton>
                      )}
                    </div>
                  }
                />
              </Tab.Pane>
            )}

            {/* Tab 2: Disbursements (Credited) */}
            {disbursementCan?.view && (
              <Tab.Pane eventKey="disbursement" mountOnEnter unmountOnExit>
                {/* Date Range Sub-Filter Row */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fs-12 fw-semibold text-muted text-uppercase me-1">
                      Filter Dates:
                    </span>
                    <div style={{ width: '155px' }}>
                      <UniversalDatePicker
                        placeholder="Start Date"
                        value={startDateParam}
                        min={periodStartDate}
                        max={endDateParam || periodEndDate}
                        defaultViewDate={periodStartDate}
                        onChange={(e) => {
                          const val = e.target.value
                          if (val && endDateParam && val > endDateParam) {
                            showToast('Start date cannot be after end date.', 'warning')
                            return
                          }
                          if (val && periodStartDate && val < periodStartDate) {
                            showToast('Start date cannot be before pay period start.', 'warning')
                            return
                          }
                          patchUrl({ start_date: val, page: '1' })
                        }}
                      />
                    </div>
                    <div style={{ width: '155px' }}>
                      <UniversalDatePicker
                        placeholder="End Date"
                        value={endDateParam}
                        min={startDateParam || periodStartDate}
                        max={periodEndDate}
                        defaultViewDate={startDateParam || periodStartDate || periodEndDate}
                        onChange={(e) => {
                          const val = e.target.value
                          if (val && startDateParam && val < startDateParam) {
                            showToast('End date cannot be before start date.', 'warning')
                            return
                          }
                          if (val && periodEndDate && val > periodEndDate) {
                            showToast('End date cannot be after pay period end.', 'warning')
                            return
                          }
                          patchUrl({ end_date: val, page: '1' })
                        }}
                      />
                    </div>
                    {(startDateParam || endDateParam || searchParam) && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        pill
                        onClick={() => {
                          patchUrl({}, ['start_date', 'end_date', 'search', 'page'])
                        }}
                      >
                        <IconifyIcon icon="solar:restart-broken" className="me-1" />
                        Reset
                      </AppButton>
                    )}
                  </div>
                </div>

                <SmartTableSection
                  title="Disbursements (Credited)"
                  icon="solar:wallet-money-broken"
                  data={disbursementRecords}
                  columns={disbursementColumns}
                  actions={disbursementActions}
                  loading={disbursementLoading}
                  pagination={disbursementPagination}
                  pageSize={pageSizeParam}
                  onPageChange={(p) => patchUrl({ page: String(p) })}
                  onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
                  searchable
                  searchText={searchParam}
                  onSearchChange={(v) => patchUrl({ search: v, page: '1' })}
                  totalRecords={disbursementPagination.totalRecords}
                  headerActions={
                    <div className="d-flex align-items-center gap-2">
                      {/* Feature Audit History Button */}
                      <ModelHistoryButton
                        show={Boolean(
                          disbursementCan.auditView ||
                          disbursementCan['audit-view'] ||
                          disbursementCan.auditViewModel ||
                          disbursementCan['audit-view-model']
                        )}
                        onClick={disbursementRecordActions.modelHistoryModal.show}
                      />

                      {/* Add Disbursement Button */}
                      {disbursementCan.create && effectiveCanUpdate && (
                        <AppButton
                          variant="primary"
                          size="sm"
                          pill
                          onClick={createDisbursementModal.show}
                        >
                          <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                          Add Disbursement
                        </AppButton>
                      )}
                    </div>
                  }
                />
              </Tab.Pane>
            )}
          </Tab.Content>
        </Card>
      </Tab.Container>

      {/* Edit Header Modal */}
      <EditMessFoodingHeaderModal
        show={editHeaderModal.open}
        onHide={editHeaderModal.hide}
        onSubmit={handleUpdateHeader}
        record={record}
        companies={companies}
        preselectedCompany={payPeriodInfo.company}
        submitting={submittingEditHeader}
      />

      {/* Create Debited Record Modal */}
      {collectionCan?.create && (
        <CreateMessFoodingDebitedModal
          show={createDebitedModal.open}
          onHide={() => {
            createDebitedModal.hide()
            loadDebitedData()
          }}
          onSubmit={handleCreateDebited}
          companies={companies}
          preselectedCompany={companyId}
          initialHeader={pk}
          initialPayPeriod={payPeriodInfo?.id}
          payPeriodOptions={payPeriodOptions}
          initialDate={startDateParam || ''}
          submitting={submittingCreateDebited}
        />
      )}

      {/* Edit Debited Record Modal */}
      {collectionCan?.update && (
        <EditMessFoodingDebitedModal
          show={editDebitedModal.open}
          onHide={() => {
            editDebitedModal.hide()
            setSelectedDebitedRecord(null)
          }}
          onSubmit={handleUpdateDebited}
          record={selectedDebitedRecord}
          headerRecord={record}
          payPeriod={{ ...payPeriodInfo, start_date: periodStartDate, end_date: periodEndDate }}
          submitting={submittingEditDebited}
        />
      )}

      {/* Bulk Upload Modal for Debited Records */}
      {(collectionCan.bulk_upload || collectionCan['bulk-upload']) && (
        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          onDownloadTemplate={handleDownloadTemplate}
          onUpload={handleBulkUpload}
          submitting={uploadingBulk}
          downloading={downloadingTemplate}
          title="Bulk Upload Debited Records"
          step1Description={`Download the Excel template for ${payPeriodInfo?.period_name || 'this period'}, fill in employee IDs and meal deduction amounts, then upload it.`}
        />
      )}

      {/* Create Disbursement Modal */}
      {disbursementCan?.create && (
        <CreateMessFoodingDisbursementModal
          show={createDisbursementModal.open}
          onHide={createDisbursementModal.hide}
          onSubmit={handleCreateDisbursement}
          companies={companies}
          preselectedCompany={companyId}
          initialHeader={pk}
          initialDate={startDateParam || ''}
          payPeriod={{ ...payPeriodInfo, start_date: periodStartDate, end_date: periodEndDate }}
          submitting={submittingCreateDisbursement}
        />
      )}

      {/* Edit Disbursement Modal */}
      {disbursementCan?.update && (
        <EditMessFoodingDisbursementModal
          show={editDisbursementModal.open}
          onHide={() => {
            editDisbursementModal.hide()
            setSelectedDisbursementRecord(null)
          }}
          onSubmit={handleUpdateDisbursement}
          record={selectedDisbursementRecord}
          headerRecord={record}
          payPeriod={{ ...payPeriodInfo, start_date: periodStartDate, end_date: periodEndDate }}
          submitting={submittingEditDisbursement}
        />
      )}

      {/* Record Action Modals (Delete confirmation & Row history) */}
      <ModuleActionModals recordActions={debitedRecordActions} />
      <ModuleActionModals recordActions={disbursementRecordActions} />
    </PageAccessGuard>
  )
}
