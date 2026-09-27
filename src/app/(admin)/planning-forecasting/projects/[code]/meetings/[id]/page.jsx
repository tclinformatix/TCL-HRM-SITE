'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Col, Row, Spinner, Card } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/planning/StatusBadge'
import TableView from '@/components/table/TableView'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useActionConfirm from '@/hooks/useActionConfirm'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import formatDate from '@/utils/formatDate'
import { meetingApi, stakeholderApi, actionItemApi } from '../../_features/stakeholder/utils/stakeholderApi'
import MeetingModal from '../../_features/stakeholder/components/modals/MeetingModal'
import ActionItemsModal from '../../_features/stakeholder/components/modals/ActionItemsModal'
import ActionItemDetailModal from '../../_features/stakeholder/components/modals/ActionItemDetailModal'
import useActionItemTableConfig from '../../_features/stakeholder/hooks/useActionItemTableConfig'
import { riskApi, issueApi } from '../../_features/risk/utils/riskApi'
import { safeHref } from '@/utils/safeNavigation'

export default function MeetingDetailPage() {
  const params = useParams()
  const router = useRouter()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [meetingUtils, setMeetingUtils] = useState(null)
  const [stakeholderUtils, setStakeholderUtils] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(true)

  const [actionItems, setActionItems] = useState([])
  const [actionItemsLoading, setActionItemsLoading] = useState(false)
  const [selectedActionItem, setSelectedActionItem] = useState(null)
  const [selectedActionItemId, setSelectedActionItemId] = useState(null)
  const [risks, setRisks] = useState([])
  const [issues, setIssues] = useState([])

  const editModal = useModal()
  const actionItemModal = useModal()
  const actionItemDetailModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const [historyFetchData, setHistoryFetchData] = useState(null)
  const [historyModelName, setHistoryModelName] = useState('')

  const openHistory = useCallback((fetchData, modelName, isModel = false) => {
    setHistoryFetchData(() => fetchData)
    setHistoryModelName(modelName)
    if (isModel) {
      modelHistoryModal.show()
    } else {
      recordHistoryModal.show()
    }
  }, [modelHistoryModal, recordHistoryModal])

  const { loading: permissionsLoading, can } = useModulePermissions('stakeholder-management', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await meetingApi.get(id)
      setDetail(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load meeting details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  const loadActionItems = useCallback(async () => {
    if (!id) return
    setActionItemsLoading(true)
    try {
      const res = await actionItemApi.list(id)
      setActionItems(res?.results || res || [])
    } catch (err) {
      showToast(err.message || 'Failed to load action items.', 'danger')
    } finally {
      setActionItemsLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
    loadActionItems()
  }, [loadDetail, loadActionItems])

  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      Promise.all([
        meetingApi.utils(projectCode),
        stakeholderApi.utils(projectCode),
        riskApi.list(projectCode).catch(() => []),
        issueApi.list(projectCode).catch(() => [])
      ])
        .then(([meetRes, sthRes, riskRes, issueRes]) => {
          setMeetingUtils(meetRes)
          setStakeholderUtils(sthRes)
          setRisks(riskRes?.results || riskRes || [])
          setIssues(issueRes?.results || issueRes || [])
        })
        .catch(() => {})
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [projectCode])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=stakeholders&sub_tab=meetings`)
  }

  // Lookup human-readable values
  const meetingTypeLabel = useMemo(() => {
    if (!detail?.meeting_type || !meetingUtils?.meeting_type) return '—'
    return meetingUtils.meeting_type[detail.meeting_type] || detail.meeting_type
  }, [detail?.meeting_type, meetingUtils])

  const portfolioLabel = useMemo(() => {
    if (!detail?.portfolio || !meetingUtils?.portfolio) return '—'
    const port = meetingUtils.portfolio.find((p) => String(p.id) === String(detail.portfolio))
    return port ? `${port.name} (${port.code})` : detail.portfolio
  }, [detail?.portfolio, meetingUtils])

  const programLabel = useMemo(() => {
    if (!detail?.program || !meetingUtils?.program) return '—'
    const prog = meetingUtils.program.find((p) => String(p.id) === String(detail.program))
    return prog ? `${prog.name} (${prog.code})` : detail.program
  }, [detail?.program, meetingUtils])

  const organizerLabel = useMemo(() => {
    if (!detail?.organizer || !stakeholderUtils?.employee) return '—'
    const emp = stakeholderUtils.employee.find((e) => String(e.employee_id) === String(detail.organizer))
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : detail.organizer
  }, [detail?.organizer, stakeholderUtils])

  // Options for editing modal
  const meetingTypeOptions = useOpt(meetingUtils?.meeting_type)
  const meetingStatusOptions = useOpt(meetingUtils?.meeting_status)
  const levelOptions = useOpt(meetingUtils?.risk_level)
  const portfolioOptions = useOpt(meetingUtils?.portfolio, 'id', (p) => `${p.name} (${p.code})`)
  const programOptions = useOpt(meetingUtils?.program, 'id', (p) => `${p.name} (${p.code})`)
  const employeeOptions = useOpt(stakeholderUtils?.employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)

  // Action items table config
  const { columns: actionItemColumns, actions: actionItemActions } = useActionItemTableConfig({
    can,
    stakeholderUtils,
    risks,
    issues,
    onView: (r) => {
      setSelectedActionItemId(r.id)
      actionItemDetailModal.show()
    },
    onEdit: (r) => {
      setSelectedActionItem(r)
      actionItemModal.show()
    },
    onDelete: (r) => {
      triggerConfirm({
        actionName: 'Delete',
        message: `Are you sure you want to permanently delete this action item?`,
        variant: 'danger',
        onConfirm: async () => {
          try {
            await actionItemApi.remove(r.id)
            showToast('Action item removed.', 'success')
            loadActionItems()
          } catch (err) {
            showToast(err.message || 'Failed to remove action item.', 'danger')
          }
        }
      })
    },
    onHistory: (r) => {
      openHistory(() => actionItemApi.getHistory(r.id), `Action Item: ${r.description}`, false)
    }
  })

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  return (
    <PageAccessGuard featureName='stakeholder-management' requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Meeting Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `Meeting · ${detail.title}` : 'Meeting Details'}
          onBack={handleBack}
          api={meetingApi}
          can={can}
          actions={['edit', 'delete', 'history']}
          canUpdate={can.update}
          setIsEditing={() => {
            editModal.show()
          }}
          canDelete={can.delete}
          onDelete={() => meetingApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => meetingApi.getHistory(detail?.id)}
          historyModelName={`Meeting: ${detail?.title || projectCode}`}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3">
                {/* General Information Card */}
                <DetailsCard title="Meeting Information" className="border shadow-sm">
                  <DetailsField label="Title" value={detail.title} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Level" value={detail.level} className="text-capitalize" xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Type" value={meetingTypeLabel} xl={4} lg={4} md={6} sm={12} />

                  {detail.level === 'portfolio' && (
                    <DetailsField label="Portfolio" value={portfolioLabel} xl={4} lg={4} md={6} sm={12} />
                  )}
                  {detail.level === 'program' && (
                    <DetailsField label="Program" value={programLabel} xl={4} lg={4} md={6} sm={12} />
                  )}
                  
                  <DetailsField label="Project" value={detail.project_name || detail.project} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Organizer" value={organizerLabel} xl={4} lg={4} md={6} sm={12} />
                  
                  <DetailsField label="Duration" value={detail.duration_min ? `${detail.duration_min} minutes` : '—'} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Scheduled at" value={detail.scheduled_at ? formatDate(detail.scheduled_at) : '—'} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Location" value={detail.location} xl={4} lg={4} md={6} sm={12} />
                  <DetailsField label="Status" xl={4} lg={4} md={6} sm={12}>
                    <StatusBadge value={detail.status} />
                  </DetailsField>

                  <DetailsField label="Link" xl={8} lg={8} md={12} sm={12}>
                    {detail.link ? (
                      <a href={safeHref(detail.link)} target="_blank" rel="noopener noreferrer" className="text-decoration-underline text-primary fs-13">
                        {detail.link}
                      </a>
                    ) : '—'}
                  </DetailsField>
                </DetailsCard>

                {/* Agenda & Minutes Card */}
                <DetailsCard title="Agenda & Minutes" className="border shadow-sm">
                  <DetailsField label="Agenda" value={detail.agenda} xl={12} lg={12} md={12} />
                  <DetailsField label="Minutes" value={detail.minutes} xl={12} lg={12} md={12} />
                </DetailsCard>

                {/* Action Items Card */}
                <Card className="border shadow-sm">
                  <Card.Header className="bg-light-subtle d-flex align-items-center justify-content-between py-2 border-bottom">
                    <h6 className="mb-0 fw-semibold text-primary">Action Items ({actionItems.length})</h6>
                    <div className="d-flex align-items-center gap-2">
                      {can.create && (
                        <AppButton
                          variant="primary"
                          size="sm"
                          icon="solar:add-circle-broken"
                          onClick={() => {
                            setSelectedActionItem(null)
                            actionItemModal.show()
                          }}
                        >
                          Add Action Item
                        </AppButton>
                      )}
                      <ModelHistoryButton
                        show={can?.auditViewModel}
                        onClick={() => {
                          openHistory(() => actionItemApi.getModelHistory(projectCode), 'Action Item Model History', true)
                        }}
                      />
                    </div>
                  </Card.Header>
                  <Card.Body className="p-0">
                    {actionItemsLoading ? (
                      <div className="text-muted small p-3">
                        <Spinner size="sm" animation="border" className="me-2" />Loading action items…
                      </div>
                    ) : actionItems.length === 0 ? (
                      <div className="text-muted small p-3 text-center bg-light-subtle">
                        No action items registered for this meeting.
                      </div>
                    ) : (
                      <TableView
                        data={actionItems}
                        columns={actionItemColumns}
                        actions={actionItemActions}
                        can={can}
                        emptyText="No action items registered for this meeting."
                        bordered
                        showSerial={false}
                      />
                    )}
                  </Card.Body>
                </Card>
              </div>
            </Col>
          </Row>
        )}

        <MeetingModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={detail}
          onSuccess={loadDetail}
          meetingTypeOptions={meetingTypeOptions}
          meetingStatusOptions={meetingStatusOptions}
          levelOptions={levelOptions}
          portfolioOptions={portfolioOptions}
          programOptions={programOptions}
          employeeOptions={employeeOptions}
        />

        <ActionItemsModal
          show={actionItemModal.open}
          onHide={actionItemModal.hide}
          meeting={detail}
          projectCode={projectCode}
          record={selectedActionItem}
          onSuccess={loadActionItems}
        />

        <ActionItemDetailModal
          show={actionItemDetailModal.open}
          onHide={actionItemDetailModal.hide}
          actionItemId={selectedActionItemId}
          stakeholderUtils={stakeholderUtils}
          risks={risks}
          issues={issues}
        />

        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={historyFetchData}
          modelName={historyModelName}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={recordHistoryModal.hide}
          fetchData={historyFetchData}
          modelName={historyModelName}
        />

        <ActionConfirmModal {...confirmModalProps} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
