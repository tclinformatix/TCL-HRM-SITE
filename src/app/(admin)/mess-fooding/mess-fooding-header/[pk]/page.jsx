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
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import BulkUploadModal from '@/components/ui/BulkUploadModal'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useTabState from '@/hooks/useTabState'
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

  const pk = params?.pk || params?.id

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

  // Workflow states
  const [submittingAction, setSubmittingAction] = useState('')
  const [showSubmitHeaderModal, setShowSubmitHeaderModal] = useState(false)
  const [showFinalizeHeaderModal, setShowFinalizeHeaderModal] = useState(false)

  const editHeaderModal = useModal()
  const headerModelHistoryModal = useModal()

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
  const [debitedPage, setDebitedPage] = useState(1)
  const [debitedPageSize, setDebitedPageSize] = useState(20)
  const [debitedSearch, setDebitedSearch] = useState('')
  const [debitedStartDate, setDebitedStartDate] = useState('')
  const [debitedEndDate, setDebitedEndDate] = useState('')
  const [debitedPagination, setDebitedPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: 20,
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
  const [disbursementPage, setDisbursementPage] = useState(1)
  const [disbursementPageSize, setDisbursementPageSize] = useState(20)
  const [disbursementSearch, setDisbursementSearch] = useState('')
  const [disbursementStartDate, setDisbursementStartDate] = useState('')
  const [disbursementEndDate, setDisbursementEndDate] = useState('')
  const [disbursementPagination, setDisbursementPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: 20,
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
        page: debitedPage,
        page_size: debitedPageSize,
        search: debitedSearch || undefined,
        start_date: debitedStartDate || undefined,
        end_date: debitedEndDate || undefined,
      })

      const results = Array.isArray(res) ? res : res?.results || []
      setDebitedRecords(results)
      setDebitedPagination({
        currentPage: res?.current_page || debitedPage,
        totalPages: res?.total_pages || 1,
        totalRecords: res?.count ?? results.length,
        pageSize: res?.page_size || debitedPageSize,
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
    debitedPage,
    debitedPageSize,
    debitedSearch,
    debitedStartDate,
    debitedEndDate,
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
        page: disbursementPage,
        page_size: disbursementPageSize,
        search: disbursementSearch || undefined,
        start_date: disbursementStartDate || undefined,
        end_date: disbursementEndDate || undefined,
      })

      const results = Array.isArray(res) ? res : res?.results || []
      setDisbursementRecords(results)
      setDisbursementPagination({
        currentPage: res?.current_page || disbursementPage,
        totalPages: res?.total_pages || 1,
        totalRecords: res?.count ?? results.length,
        pageSize: res?.page_size || disbursementPageSize,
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
    disbursementPage,
    disbursementPageSize,
    disbursementSearch,
    disbursementStartDate,
    disbursementEndDate,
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
      const { blob, filename } = await messFoodingDebitedApi.bulkDownloadTemplate({
        company_id: companyId,
        pay_period_id: payPeriodInfo?.id,
        mess_fooding_header_id: pk,
      })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'mess_fooding_debited_template.xlsx'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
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
      throw err
    } finally {
      setUploadingBulk(false)
    }
  }

  // PDF Export Handler
  const handleExportPdf = async () => {
    setExportFormat('pdf')
    try {
      const { blob, filename } = await messFoodingDebitedApi.exportPdf({
        company_id: companyId || undefined,
        pay_period_id: payPeriodInfo?.id,
        mess_fooding_header_id: pk,
      })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || `mess_fooding_debited_${pk}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast('Debited records exported to PDF successfully.', 'success')
    } catch (err) {
      console.error('[handleExportPdf] Error:', err)
      showToast(err.message || 'Failed to export to PDF.', 'danger')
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
      throw err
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

  // 13. Header Workflow Handlers
  const handleConfirmSubmitHeader = async () => {
    setSubmittingAction('submit')
    try {
      await messFoodingHeaderApi.submit(pk)
      showToast('Mess fooding header submitted successfully.', 'success')
      setShowSubmitHeaderModal(false)
      await loadDetails()
      if (collectionCan?.view) await loadDebitedData()
      if (disbursementCan?.view) await loadDisbursementData()
    } catch (err) {
      showToast(err.message || 'Failed to submit header.', 'danger')
    } finally {
      setSubmittingAction('')
    }
  }

  const handleConfirmFinalizeHeader = async () => {
    setSubmittingAction('finalize')
    try {
      await messFoodingHeaderApi.finalize(pk)
      showToast('Mess fooding header finalized successfully.', 'success')
      setShowFinalizeHeaderModal(false)
      await loadDetails()
      if (collectionCan?.view) await loadDebitedData()
      if (disbursementCan?.view) await loadDisbursementData()
    } catch (err) {
      showToast(err.message || 'Failed to finalize header.', 'danger')
    } finally {
      setSubmittingAction('')
    }
  }

  // 14. Tab Navigation Configuration with Permission Guards
  const tabsConfig = useMemo(
    () => [
      {
        eventKey: 'debited',
        label: 'Debited Records (Employees)',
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
    if (!payPeriodInfo?.id) return []
    return [
      {
        value: String(payPeriodInfo.id),
        id: payPeriodInfo.id,
        label: payPeriodInfo.period_name || `Period #${payPeriodInfo.id}`,
        period_name: payPeriodInfo.period_name,
        start_date: payPeriodInfo.start_date,
        end_date: payPeriodInfo.end_date,
      },
    ]
  }, [payPeriodInfo])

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
        enableWorkflow={false}
        extraActions={
          <>
            {/* Header Model Audit History */}
            {Boolean(headerCan.auditViewModel || headerCan['audit-view-model'] || headerCan.auditView) && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                pill
                onClick={headerModelHistoryModal.show}
              >
                <IconifyIcon icon="solar:history-line-duotone" className="me-1" />
                Feature Audit History
              </AppButton>
            )}

            {/* Submit Header button */}
            {headerCan.submit && (record?.can_submit ?? (isDraft || summaryStats.canSubmitHeader)) && (
              <AppButton
                variant="success"
                size="sm"
                pill
                onClick={() => setShowSubmitHeaderModal(true)}
              >
                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                Submit Header
              </AppButton>
            )}

            {/* Finalize Header button */}
            {headerCan.finalize && (record?.can_finalize ?? (isSubmitted || summaryStats.canFinalizeHeader)) && (
              <AppButton
                variant="primary"
                size="sm"
                pill
                onClick={() => setShowFinalizeHeaderModal(true)}
              >
                <IconifyIcon icon="solar:shield-check-bold-duotone" className="me-1" />
                Finalize Header
              </AppButton>
            )}
          </>
        }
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
          <CardTabs tabs={tabsConfig} activeKey={activeTab} onSelect={(k) => k && setActiveTab(k)} />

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
                        value={debitedStartDate}
                        min={payPeriodInfo?.start_date}
                        max={debitedEndDate || payPeriodInfo?.end_date}
                        onChange={(e) => {
                          const val = e.target.value
                          if (debitedEndDate && val > debitedEndDate) {
                            showToast('Start date cannot be after end date.', 'warning')
                            return
                          }
                          setDebitedStartDate(val)
                          setDebitedPage(1)
                        }}
                      />
                    </div>
                    <div style={{ width: '155px' }}>
                      <UniversalDatePicker
                        placeholder="End Date"
                        value={debitedEndDate}
                        min={debitedStartDate || payPeriodInfo?.start_date}
                        max={payPeriodInfo?.end_date}
                        onChange={(e) => {
                          const val = e.target.value
                          if (debitedStartDate && val < debitedStartDate) {
                            showToast('End date cannot be before start date.', 'warning')
                            return
                          }
                          setDebitedEndDate(val)
                          setDebitedPage(1)
                        }}
                      />
                    </div>
                    {(debitedStartDate || debitedEndDate || debitedSearch) && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        pill
                        onClick={() => {
                          setDebitedStartDate('')
                          setDebitedEndDate('')
                          setDebitedSearch('')
                          setDebitedPage(1)
                        }}
                      >
                        <IconifyIcon icon="solar:restart-broken" className="me-1" />
                        Reset
                      </AppButton>
                    )}
                  </div>
                </div>

                <SmartTableSection
                  title="Debited Records (Employees)"
                  icon="solar:users-group-two-rounded-broken"
                  data={debitedRecords}
                  columns={debitedColumns}
                  actions={debitedActions}
                  loading={debitedLoading}
                  pagination={debitedPagination}
                  onPageChange={setDebitedPage}
                  onPageSizeChange={(sz) => {
                    setDebitedPageSize(sz)
                    setDebitedPage(1)
                  }}
                  searchable
                  searchText={debitedSearch}
                  onSearchChange={(v) => {
                    setDebitedSearch(v)
                    setDebitedPage(1)
                  }}
                  totalRecords={debitedPagination.totalRecords}
                  headerActions={
                    <div className="d-flex align-items-center gap-2">
                      {/* Feature Audit History */}
                      {Boolean(collectionCan.auditViewModel || collectionCan['audit-view-model'] || collectionCan.auditView) && (
                        <AppButton
                          variant="soft-secondary"
                          size="sm"
                          pill
                          onClick={debitedRecordActions.modelHistoryModal.show}
                        >
                          <IconifyIcon icon="solar:history-line-duotone" className="me-1" />
                          Feature Audit History
                        </AppButton>
                      )}

                      {/* Export PDF Button */}
                      {collectionCan.export && (
                        <AppButton
                          variant="soft-secondary"
                          size="sm"
                          pill
                          onClick={handleExportPdf}
                          disabled={debitedLoading || debitedRecords.length === 0 || exportFormat === 'pdf'}
                          loading={exportFormat === 'pdf'}
                        >
                          <IconifyIcon icon="solar:file-text-broken" className="me-1 text-danger" />
                          Export PDF
                        </AppButton>
                      )}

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
                          Add Debited Record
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
                        value={disbursementStartDate}
                        min={payPeriodInfo?.start_date}
                        max={disbursementEndDate || payPeriodInfo?.end_date}
                        onChange={(e) => {
                          const val = e.target.value
                          if (disbursementEndDate && val > disbursementEndDate) {
                            showToast('Start date cannot be after end date.', 'warning')
                            return
                          }
                          setDisbursementStartDate(val)
                          setDisbursementPage(1)
                        }}
                      />
                    </div>
                    <div style={{ width: '155px' }}>
                      <UniversalDatePicker
                        placeholder="End Date"
                        value={disbursementEndDate}
                        min={disbursementStartDate || payPeriodInfo?.start_date}
                        max={payPeriodInfo?.end_date}
                        onChange={(e) => {
                          const val = e.target.value
                          if (disbursementStartDate && val < disbursementStartDate) {
                            showToast('End date cannot be before start date.', 'warning')
                            return
                          }
                          setDisbursementEndDate(val)
                          setDisbursementPage(1)
                        }}
                      />
                    </div>
                    {(disbursementStartDate || disbursementEndDate || disbursementSearch) && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        pill
                        onClick={() => {
                          setDisbursementStartDate('')
                          setDisbursementEndDate('')
                          setDisbursementSearch('')
                          setDisbursementPage(1)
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
                  onPageChange={setDisbursementPage}
                  onPageSizeChange={(sz) => {
                    setDisbursementPageSize(sz)
                    setDisbursementPage(1)
                  }}
                  searchable
                  searchText={disbursementSearch}
                  onSearchChange={(v) => {
                    setDisbursementSearch(v)
                    setDisbursementPage(1)
                  }}
                  totalRecords={disbursementPagination.totalRecords}
                  headerActions={
                    <div className="d-flex align-items-center gap-2">
                      {/* Feature Audit History */}
                      {Boolean(disbursementCan.auditViewModel || disbursementCan['audit-view-model'] || disbursementCan.auditView) && (
                        <AppButton
                          variant="soft-secondary"
                          size="sm"
                          pill
                          onClick={disbursementRecordActions.modelHistoryModal.show}
                        >
                          <IconifyIcon icon="solar:history-line-duotone" className="me-1" />
                          Feature Audit History
                        </AppButton>
                      )}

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
          payPeriod={payPeriodInfo}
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
          payPeriod={payPeriodInfo}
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
          payPeriod={payPeriodInfo}
          submitting={submittingEditDisbursement}
        />
      )}

      {/* Record Action Modals (Delete confirmation & Row history) */}
      <ModuleActionModals recordActions={debitedRecordActions} />
      <ModuleActionModals recordActions={disbursementRecordActions} />

      {/* Header Model Audit History Modal */}
      <HistoryViewModal
        show={headerModelHistoryModal.open}
        onHide={headerModelHistoryModal.hide}
        fetchData={messFoodingHeaderApi.getModelHistory}
        modelName="Mess Fooding Header"
      />

      {/* Header Submit Confirmation Modal */}
      <ActionConfirmModal
        show={showSubmitHeaderModal}
        onHide={() => setShowSubmitHeaderModal(false)}
        onConfirm={handleConfirmSubmitHeader}
        actionName="Submit"
        variant="success"
        title="Submit Mess Fooding Header"
        message="Are you sure you want to submit this mess fooding header? After submission, it will be awaiting finalization."
        submitting={submittingAction === 'submit'}
      />

      {/* Header Finalize Confirmation Modal */}
      <ActionConfirmModal
        show={showFinalizeHeaderModal}
        onHide={() => setShowFinalizeHeaderModal(false)}
        onConfirm={handleConfirmFinalizeHeader}
        actionName="Finalize"
        variant="primary"
        title="Finalize Mess Fooding Header"
        message="Are you sure you want to finalize this mess fooding header? Once finalized, the ledger will be locked and no further disbursements or debits can be added or edited."
        submitting={submittingAction === 'finalize'}
      />
    </PageAccessGuard>
  )
}
