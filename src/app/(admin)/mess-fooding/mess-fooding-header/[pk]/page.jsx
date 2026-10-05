'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, Tab } from 'react-bootstrap'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CardTabs from '@/components/ui/CardTabs'

import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useTabState from '@/hooks/useTabState'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'

// Header API & Modals
import { messFoodingHeaderApi } from '../utils/messFoodingHeaderApi'
import EditMessFoodingHeaderModal from '../modals/EditMessFoodingHeaderModal'

// Collection & Disbursement Components
import MessFoodingCollectionSummary from '../../mess-fooding-collection/components/MessFoodingCollectionSummary'
import CollectionRecordsTab from './components/CollectionRecordsTab/CollectionRecordsTab'
import DisbursementsTab from './components/DisbursementsTab/DisbursementsTab'

const FEATURE_NAME = 'mess-fooding-header'

export default function MessFoodingHeaderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const pk = params?.pk || params?.id

  // 1. RBAC Permissions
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

  const { can: collectionCan } = useModulePermissions('mess-fooding-collection', ['view'])
  const { can: disbursementCan } = useModulePermissions('mess-fooding-disbursement', ['view'])

  // 2. Header State & Modals
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [companies, setCompanies] = useState([])
  const [submittingEditHeader, setSubmittingEditHeader] = useState(false)
  const editHeaderModal = useModal()

  // 3. Summary stats reported by collection records
  const [summaryStats, setSummaryStats] = useState({
    credited: 0,
    debited: 0,
    collected: 0,
    canUpdate: true,
    canSubmitHeader: false,
    canFinalizeHeader: false,
  })

  // 4. Active Tab State synchronized with URL
  const [activeTab, setActiveTab] = useTabState('tab', 'debited', {
    validTabs: ['debited', 'disbursement'],
  })

  // Contextual Header Information
  const messInfo = record?.mess_fooding_information || {}
  const payPeriodInfo = record?.pay_period_information || {}
  const companyId = payPeriodInfo?.company || messInfo?.company || ''
  const isFinalized = (record?.status || '').toLowerCase() === 'finalized'
  const isDraft = (record?.status || '').toLowerCase() === 'draft'
  const isSubmitted = (record?.status || '').toLowerCase() === 'submitted'

  // Extract pay period bounds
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

  // can_update solely depends on backend response
  const effectiveCanUpdate = Boolean(
    record?.can_update !== undefined ? record.can_update : summaryStats.canUpdate,
  )

  // 6. Load Header Details
  const loadDetails = useCallback(async (isInitial = false) => {
    if (!pk) return
    if (isInitial) setLoading(true)
    setFetchError(null)
    try {
      const data = await messFoodingHeaderApi.getDetail(pk)
      setRecord(data)
    } catch (err) {
      console.error('[MessFoodingHeaderDetails] Fetch error:', err)
      setFetchError(err.message || 'Failed to load mess fooding header details.')
      showToast(err.message || 'Failed to load details.', 'danger')
    } finally {
      if (isInitial) setLoading(false)
    }
  }, [pk])

  useEffect(() => {
    loadDetails(true)
  }, [loadDetails])

  // Load Companies for Edit Header Modal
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

  // 7. Modal & Header Actions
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

  const handleExportPdf = async () => {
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
    }
  }

  const handleWorkflowSuccess = useCallback(async () => {
    await loadDetails()
  }, [loadDetails])

  // Summary stats callback from CollectionRecordsTab
  const handleSummaryStatsChange = useCallback((stats) => {
    if (stats) {
      setSummaryStats({
        credited: stats.credited || 0,
        debited: stats.debited || 0,
        collected: stats.collected || 0,
        canUpdate: Boolean(stats.canUpdate),
        canSubmitHeader: Boolean(stats.canSubmitHeader),
        canFinalizeHeader: Boolean(stats.canFinalizeHeader),
      })
    }
  }, [])

  // 8. Tab Navigation Configuration with Permission Guards
  const tabsConfig = useMemo(
    () => [
      {
        eventKey: 'debited',
        label: 'Collection Records',
        icon: 'solar:users-group-two-rounded-broken',
        visible: Boolean(collectionCan?.view),
      },
      {
        eventKey: 'disbursement',
        label: 'Disbursements (Credited)',
        icon: 'solar:wallet-money-broken',
        visible: Boolean(disbursementCan?.view),
      },
    ],
    [collectionCan?.view, disbursementCan?.view],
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

  // 9. Guard checks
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

      {/* Details Page Header with Workflow */}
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

      {/* Financial Summary Card */}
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
            {/* Tab 1: Collection Records (Debited) */}
            {collectionCan?.view && (
              <Tab.Pane eventKey="debited" mountOnEnter unmountOnExit>
                <CollectionRecordsTab
                  headerPk={pk}
                  companyId={companyId}
                  payPeriodInfo={payPeriodInfo}
                  periodStartDate={periodStartDate}
                  periodEndDate={periodEndDate}
                  effectiveCanUpdate={effectiveCanUpdate}
                  headerRecord={record}
                  companies={companies}
                  payPeriodOptions={payPeriodOptions}
                  onSummaryStatsChange={handleSummaryStatsChange}
                  onDataMutated={() => loadDetails(false)}
                />
              </Tab.Pane>
            )}

            {/* Tab 2: Disbursements (Credited) */}
            {disbursementCan?.view && (
              <Tab.Pane eventKey="disbursement" mountOnEnter unmountOnExit>
                <DisbursementsTab
                  headerPk={pk}
                  companyId={companyId}
                  payPeriodInfo={payPeriodInfo}
                  periodStartDate={periodStartDate}
                  periodEndDate={periodEndDate}
                  effectiveCanUpdate={effectiveCanUpdate}
                  headerRecord={record}
                  companies={companies}
                  onDataMutated={() => loadDetails(false)}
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
    </PageAccessGuard>
  )
}
