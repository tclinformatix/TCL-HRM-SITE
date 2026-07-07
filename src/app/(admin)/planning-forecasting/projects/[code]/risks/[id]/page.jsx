'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Col, Row, Spinner, Card } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'
import useActionConfirm from '@/hooks/useActionConfirm'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import formatDate from '@/utils/formatDate'
import TableView from '@/components/table/TableView'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { riskApi, riskResponseApi } from '../../_features/risk/utils/riskApi'
import { useResponsesTableConfig } from '../../_features/risk/hooks/useResponsesTableConfig'
import ResponsesModal from '../../_features/risk/components/modals/ResponsesModal'
import RiskModal from '../../_features/risk/components/modals/RiskModal'

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

export default function RiskDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [scheduleId, setScheduleId] = useState('')

  const editModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const respModal = useModal()
  const [responses, setResponses] = useState([])
  const [responsesLoading, setResponsesLoading] = useState(false)
  const [responseUtils, setResponseUtils] = useState({
    response_kinds: {},
    effectiveness: {},
    status: {},
    companies: [],
    employee: [],
  })
  const [respHistoryModal, setRespHistoryModal] = useState({
    open: false,
    fetchData: null,
    modelName: '',
    isModel: false,
  })

  const { loading: permissionsLoading, can } = useModulePermissions('project-risk', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'audit-view',
    'audit-view-model',
  ])

  // Fetch dropdown data mapping
  const {
    initLoading: utilsLoading,
    threat_type = {},
    response_strategy = {},
    risk_status = {},
    probability_levels = {},
    impact_levels = {},
    risk_categories = [],
    employee = [],
    project_schedules = [],
    schedule_task = [],
  } = useModuleUtils(
    riskApi.utils,
    {
      threat_type: { default: {}, deps: [projectCode, null] },
      response_strategy: { default: {}, deps: [projectCode, null] },
      risk_status: { default: {}, deps: [projectCode, null] },
      probability_levels: { default: {}, deps: [projectCode, null] },
      impact_levels: { default: {}, deps: [projectCode, null] },
      risk_categories: { default: [], deps: [projectCode, null] },
      employee: { default: [], deps: [projectCode, null] },
      project_schedules: { default: [], deps: [projectCode, null] },
      schedule_task: { default: [], deps: [projectCode, scheduleId] },
    },
    { skipMount: true }
  )

  const threatTypeOptions = useOpt(threat_type)
  const responseStrategyOptions = useOpt(response_strategy)
  const riskStatusOptions = useOpt(risk_status)
  const probabilityLevelOptions = useOpt(probability_levels)
  const impactLevelOptions = useOpt(impact_levels)
  const riskCategoryOptions = useOpt(risk_categories, 'id', (c) => `${c.name} (${c.code})`)
  const employeeOptions = useOpt(employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const projectScheduleOptions = useOpt(project_schedules, 'id', 'title')
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name')

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await riskApi.get(id)
      const d = data?.data || data
      setDetail(d)
      if (d?.project_schedule) {
        setScheduleId(String(d.project_schedule))
      }
    } catch (err) {
      showToast(err.message || 'Failed to load risk details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const loadResponses = useCallback(async () => {
    if (!id) return
    setResponsesLoading(true)
    try {
      const res = await riskResponseApi.list(id)
      setResponses(res?.results || res || [])
    } catch (err) {
      showToast(err.message || 'Failed to load risk responses.', 'danger')
    } finally {
      setResponsesLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadResponses()
  }, [loadResponses])

  useEffect(() => {
    if (projectCode) {
      riskResponseApi.utils(projectCode)
        .then((res) => {
          if (res) setResponseUtils(res)
        })
        .catch(() => {})
    }
  }, [projectCode])

  const getOwnerLabel = useCallback((ownerId) => {
    if (!ownerId) return '—'
    return employeeOptions.find((o) => String(o.value) === String(ownerId))?.label || ownerId
  }, [employeeOptions])

  const handleRemoveResponse = useCallback(async (r) => {
    try {
      await riskResponseApi.remove(r.id)
      showToast('Response removed.', 'success')
      loadResponses()
    } catch (err) {
      showToast(err.message || 'Failed to remove response.', 'danger')
    }
  }, [loadResponses])

  const handleViewResponse = useCallback(
    (row) => {
      router.push(`/planning-forecasting/projects/${projectCode}/risks/${id}/responses/${row.id}`)
    },
    [router, projectCode, id]
  )

  const { columns: responseColumns, actions: responseActions } = useResponsesTableConfig({
    can,
    utilsData: responseUtils,
    getOwnerLabel,
    onView: handleViewResponse,
    onDelete: handleRemoveResponse,
    onHistory: (r) => {
      setRespHistoryModal({
        open: true,
        fetchData: () => riskResponseApi.getHistory(r.id),
        modelName: `Risk Response: ${r.action_description}`,
        isModel: false,
      })
    },
  })

  const handleAssess = useCallback(() => {
    if (!id || !detail) return
    triggerConfirm({
      actionName: 'Assess',
      message: `Are you sure you want to assess risk "${detail.title || detail.risk_ref}"?`,
      variant: 'info',
      onConfirm: async () => {
        try {
          await riskApi.assess(id)
          showToast('Risk assessed successfully.', 'success')
          loadDetail()
        } catch (err) {
          showToast(err.message || 'Failed to assess.', 'danger')
        }
      },
    })
  }, [id, detail, loadDetail, triggerConfirm])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=risk`)
  }

  // Lookup human-readable values
  const categoryLabel = useMemo(() => {
    if (!detail?.category) return '—'
    return riskCategoryOptions.find((o) => String(o.value) === String(detail.category))?.label || '—'
  }, [detail?.category, riskCategoryOptions])

  const ownerLabel = useMemo(() => {
    if (!detail?.owner) return '—'
    return employeeOptions.find((o) => String(o.value) === String(detail.owner))?.label || '—'
  }, [detail?.owner, employeeOptions])

  const identifiedByLabel = useMemo(() => {
    if (!detail?.identified_by) return '—'
    return employeeOptions.find((o) => String(o.value) === String(detail.identified_by))?.label || '—'
  }, [detail?.identified_by, employeeOptions])

  const scheduleLabel = useMemo(() => {
    if (!detail?.project_schedule) return '—'
    return projectScheduleOptions.find((o) => String(o.value) === String(detail.project_schedule))?.label || '—'
  }, [detail?.project_schedule, projectScheduleOptions])

  const taskLabel = useMemo(() => {
    if (!detail?.schedule_task) return '—'
    return scheduleTaskOptions.find((o) => String(o.value) === String(detail.schedule_task))?.label || '—'
  }, [detail?.schedule_task, scheduleTaskOptions])

  const statusLabel = useMemo(() => {
    if (!detail?.status) return '—'
    return riskStatusOptions.find((o) => String(o.value) === String(detail.status))?.label || detail.status
  }, [detail?.status, riskStatusOptions])

  const strategyLabel = useMemo(() => {
    if (!detail?.response_strategy) return '—'
    return responseStrategyOptions.find((o) => String(o.value) === String(detail.response_strategy))?.label || detail.response_strategy
  }, [detail?.response_strategy, responseStrategyOptions])

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  return (
    <PageAccessGuard featureName="project-risk" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Risk Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `${detail.risk_ref} · ${detail.title}` : 'Risk Details'}
          subTitle={
            detail && (
              <div className="d-flex align-items-center gap-2 mt-0.5">
                <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                  {statusLabel}
                </Badge>
                {detail.priority && (
                  <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                    {detail.priority} Priority
                  </Badge>
                )}
              </div>
            )
          }
          onBack={handleBack}
          api={riskApi}
          can={can}
          enableWorkflow={true}
          actions={['submit', 'edit', 'delete', 'history']}
          onWorkflowSuccess={loadDetail}
          extraActions={
            can.update && detail?.status === 'identified' && (
              <AppButton
                variant="soft-info"
                size="sm"
                icon="solar:tuning-square-broken"
                onClick={handleAssess}
              >
                Assess
              </AppButton>
            )
          }
          canUpdate={can.update}
          setIsEditing={() => {
            editModal.show()
          }}
          canDelete={can.delete}
          onDelete={() => riskApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => riskApi.getHistory(detail?.id)}
          historyModelName={`Risk: ${detail?.title || projectCode}`}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3">
                {/* General Details Card */}
                <DetailsCard title="General Information" className="border shadow-sm">
                  <DetailsField label="Level" value={detail.level} className="text-capitalize" xl={3} lg={4} sm={6} />
                  <DetailsField label="Category" value={categoryLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Risk Type" xl={3} lg={4} sm={6}>
                    <Badge bg={detail.risk_type === 'opportunity' ? 'success' : 'danger'} className="text-capitalize">
                      {detail.risk_type || '—'}
                    </Badge>
                  </DetailsField>
                  <DetailsField label="Status" value={statusLabel} className="text-capitalize" xl={3} lg={4} sm={6} />

                  <DetailsField label="Owner" value={ownerLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Identified By" value={identifiedByLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="Identified Date" value={formatDate(detail.identified_date)} xl={3} lg={4} sm={6} />
                  <DetailsField label="Review Date" value={formatDate(detail.review_date)} xl={3} lg={4} sm={6} />

                  <DetailsField label="Next Review Date" value={formatDate(detail.next_review_date)} xl={3} lg={4} sm={6} />
                  {detail.status === 'closed' ? (
                    <>
                      <DetailsField label="Closed At" value={formatDate(detail.closed_at)} xl={3} lg={4} sm={6} />
                      <DetailsField label="Closure Reason" value={detail.closure_reason} xl={6} lg={4} sm={12} />
                    </>
                  ) : (
                    <DetailsField label="" xl={9} lg={8} sm={6} />
                  )}
                </DetailsCard>

                {/* Risk Assessment Card */}
                <DetailsCard title="Risk Assessment" className="border shadow-sm">
                  <DetailsField label="Inherent Probability" value={detail.probability_level != null ? `${detail.probability_level}/5` : '—'} xl={3} lg={4} sm={6} />
                  <DetailsField label="Inherent Impact" value={detail.impact_level != null ? `${detail.impact_level}/5` : '—'} xl={3} lg={4} sm={6} />
                  <DetailsField label="Inherent Score" xl={3} lg={4} sm={6}>
                    {detail.inherent_score != null ? (
                      <div className="d-flex align-items-center gap-2">
                        <Badge bg={scoreVariant(Number(detail.inherent_score))} className="fs-13">
                          {Number(detail.inherent_score).toFixed(3)}
                        </Badge>
                        <span className="text-muted small">
                          ({detail.probability_level} × {detail.impact_level})
                        </span>
                      </div>
                    ) : (
                      '—'
                    )}
                  </DetailsField>
                  <DetailsField label="Priority" xl={3} lg={4} sm={6}>
                    {detail.priority ? (
                      <Badge
                        bg={
                          detail.priority === 'high'
                            ? 'danger'
                            : detail.priority === 'medium'
                              ? 'warning'
                              : 'info'
                        }
                        className="text-capitalize fs-13"
                      >
                        {detail.priority}
                      </Badge>
                    ) : (
                      '—'
                    )}
                  </DetailsField>

                  <DetailsField label="Residual Probability" value={detail.residual_probability_level != null ? `${detail.residual_probability_level}/5` : '—'} xl={3} lg={4} sm={6} />
                  <DetailsField label="Residual Impact" value={detail.residual_impact_level != null ? `${detail.residual_impact_level}/5` : '—'} xl={3} lg={4} sm={6} />
                  <DetailsField label="Residual Score" xl={3} lg={4} sm={6}>
                    {detail.residual_score != null ? (
                      <div className="d-flex align-items-center gap-2">
                        <Badge bg={scoreVariant(Number(detail.residual_score))} className="fs-13">
                          {Number(detail.residual_score).toFixed(3)}
                        </Badge>
                        {detail.residual_probability_level != null && detail.residual_impact_level != null && (
                          <span className="text-muted small">
                            ({detail.residual_probability_level} × {detail.residual_impact_level})
                          </span>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
                  </DetailsField>
                  <DetailsField label="" xl={3} lg={4} sm={6} />
                </DetailsCard>

                {/* Impact Details Card */}
                <DetailsCard title="Impact & Response Details" className="border shadow-sm">
                  <DetailsField label="Response Strategy" value={strategyLabel} className="text-capitalize" xl={3} lg={4} sm={6} />
                  <DetailsField label="Schedule Impact" value={detail.schedule_impact_days != null ? `${detail.schedule_impact_days} Days` : '—'} xl={3} lg={4} sm={6} />
                  <DetailsField label="Cost Impact" xl={3} lg={4} sm={6}>
                    {detail.cost_impact_amount != null
                      ? Number(detail.cost_impact_amount).toLocaleString(undefined, {
                          minimumFractionDigits: 3,
                          maximumFractionDigits: 3,
                        })
                      : '—'}
                  </DetailsField>
                  <DetailsField label="Project Schedule" value={scheduleLabel} xl={3} lg={4} sm={6} />

                  <DetailsField label="Associated Task" value={taskLabel} xl={3} lg={4} sm={6} />
                  <DetailsField label="" xl={9} lg={8} sm={6} />

                  <DetailsField label="Description" value={detail.description} xl={12} lg={12} md={12} />
                  <DetailsField label="Cause" value={detail.cause} xl={12} lg={12} md={12} />
                  <DetailsField label="Effect" value={detail.effect} xl={12} lg={12} md={12} />
                  {detail.status === 'accepted' && (
                    <DetailsField label="Acceptance Justification" value={detail.acceptance_justification} xl={12} lg={12} md={12} />
                  )}
                </DetailsCard>

                {/* Planned Responses Table Card */}
                <Card className="border shadow-sm">
                  <Card.Header className="bg-light-subtle d-flex align-items-center justify-content-between py-2 border-bottom">
                    <h6 className="mb-0 fw-semibold text-primary">Planned Responses ({responses.length})</h6>
                    <div className="d-flex align-items-center gap-2">
                      {can.create && (
                        <AppButton
                          variant="primary"
                          size="sm"
                          icon="solar:add-circle-broken"
                          onClick={respModal.show}
                        >
                          Add Response
                        </AppButton>
                      )}
                      <ModelHistoryButton
                        show={can?.auditViewModel}
                        onClick={() => {
                          setRespHistoryModal({
                            open: true,
                            fetchData: () => riskResponseApi.getModelHistory(),
                            modelName: 'Risk Response Model History',
                            isModel: true,
                          })
                        }}
                      />
                    </div>
                  </Card.Header>
                  <Card.Body className="p-0">
                    {responsesLoading ? (
                      <div className="text-muted small p-3">
                        <Spinner size="sm" animation="border" className="me-2" />Loading responses…
                      </div>
                    ) : responses.length === 0 ? (
                      <div className="text-muted small p-3 text-center bg-light-subtle">
                        No responses registered for this risk.
                      </div>
                    ) : (
                      <TableView
                        data={responses}
                        columns={responseColumns}
                        actions={responseActions}
                        emptyText="No responses registered for this risk."
                        bordered
                        showSerial={false}
                      />
                    )}
                  </Card.Body>
                </Card>
              </div>
            </Col>

            {detail?.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={detail.signatory_details}
                  signatory_history={detail.signatory_history}
                  objectId={detail.id}
                  modelName="Risk"
                  status={detail.status}
                  uiPermissions={can}
                  onActionSuccess={loadDetail}
                />
              </Col>
            )}
          </Row>
        )}

        <RiskModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={detail}
          onSuccess={loadDetail}
          threatTypeOptions={threatTypeOptions}
          responseStrategyOptions={responseStrategyOptions}
          riskStatusOptions={riskStatusOptions}
          probabilityLevelOptions={probabilityLevelOptions}
          impactLevelOptions={impactLevelOptions}
          riskCategoryOptions={riskCategoryOptions}
          employeeOptions={employeeOptions}
          projectScheduleOptions={projectScheduleOptions}
          scheduleTaskOptions={scheduleTaskOptions}
          setScheduleId={setScheduleId}
        />
        <ActionConfirmModal {...confirmModalProps} />
        <ResponsesModal
          show={respModal.open}
          onHide={respModal.hide}
          risk={detail}
          can={can}
          projectCode={projectCode}
          onSuccess={loadResponses}
        />
        {respHistoryModal.isModel ? (
          <HistoryViewModal
            show={respHistoryModal.open}
            onHide={() => setRespHistoryModal({ open: false, fetchData: null, modelName: '', isModel: false })}
            fetchData={respHistoryModal.fetchData}
            modelName={respHistoryModal.modelName}
          />
        ) : (
          <RecordHistoryModal
            show={respHistoryModal.open}
            onHide={() => setRespHistoryModal({ open: false, fetchData: null, modelName: '', isModel: false })}
            fetchData={respHistoryModal.fetchData}
            modelName={respHistoryModal.modelName}
          />
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
