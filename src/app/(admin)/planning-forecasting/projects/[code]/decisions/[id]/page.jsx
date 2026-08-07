'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Col, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/planning/StatusBadge'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import formatDate from '@/utils/formatDate'
import { decisionApi, meetingApi, stakeholderApi } from '../../_features/stakeholder/utils/stakeholderApi'
import DecisionModal from '../../_features/stakeholder/components/modals/DecisionModal'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'

export default function DecisionDetailPage() {
  const params = useParams()
  const router = useRouter()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [decisionUtils, setDecisionUtils] = useState(null)
  const [meetingUtils, setMeetingUtils] = useState(null)
  const [stakeholderUtils, setStakeholderUtils] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(true)

  const editModal = useModal()

  const { loading: permissionsLoading, can } = useModulePermissions('project-stakeholder', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'audit-view',
    'audit-view-model',
  ])

  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await decisionApi.get(id)
      setDetail(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load decision details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      Promise.all([
        decisionApi.utils(projectCode),
        meetingApi.utils(projectCode),
        stakeholderApi.utils(projectCode)
      ])
        .then(([decRes, meetRes, sthRes]) => {
          setDecisionUtils(decRes)
          setMeetingUtils(meetRes)
          setStakeholderUtils(sthRes)
        })
        .catch(() => {})
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [projectCode])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=stakeholders&subTab=decisions`)
  }

  // Lookup human-readable values
  const decidedByName = useMemo(() => {
    if (!detail?.decided_by || !stakeholderUtils?.employee) return '—'
    const emp = stakeholderUtils.employee.find((e) => String(e.employee_id) === String(detail.decided_by))
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : detail.decided_by
  }, [detail?.decided_by, stakeholderUtils])

  const portfolioName = useMemo(() => {
    if (!detail?.portfolio || !meetingUtils?.portfolio) return '—'
    const port = meetingUtils.portfolio.find((p) => String(p.id) === String(detail.portfolio))
    return port ? `${port.name} (${port.code})` : detail.portfolio
  }, [detail?.portfolio, meetingUtils])

  const programName = useMemo(() => {
    if (!detail?.program || !meetingUtils?.program) return '—'
    const prog = meetingUtils.program.find((p) => String(p.id) === String(detail.program))
    return prog ? `${prog.name} (${prog.code})` : detail.program
  }, [detail?.program, meetingUtils])

  const meetingName = useMemo(() => {
    if (!detail?.linked_meeting || !decisionUtils?.meetings) return '—'
    const mt = decisionUtils.meetings.find((m) => String(m.id) === String(detail.linked_meeting))
    return mt ? mt.title : detail.linked_meeting
  }, [detail?.linked_meeting, decisionUtils])

  const decisionTypeLabel = useMemo(() => {
    if (!detail?.decision_type || !decisionUtils?.decision_type_choice) return '—'
    return decisionUtils.decision_type_choice[detail.decision_type] || detail.decision_type
  }, [detail?.decision_type, decisionUtils])

  // Options for editing modal
  const decisionTypeOptions = useOpt(decisionUtils?.decision_type_choice)
  const decisionStatusOptions = useOpt(decisionUtils?.decision_status_choice)
  const levelOptions = useOpt(decisionUtils?.risk_level)
  const meetingsOptions = useOpt(decisionUtils?.meetings, 'id', 'title')
  const portfolioOptions = useOpt(meetingUtils?.portfolio, 'id', (p) => `${p.name} (${p.code})`)
  const programOptions = useOpt(meetingUtils?.program, 'id', (p) => `${p.name} (${p.code})`)
  const employeeOptions = useOpt(stakeholderUtils?.employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)


  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  return (
    <PageAccessGuard featureName="project-stakeholder" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Decision Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `Decision · ${detail.title}` : 'Decision Details'}
          onBack={handleBack}
          api={decisionApi}
          can={can}
          canUpdate={can.update}
          setIsEditing={() => {
            editModal.show()
          }}
          canDelete={can.delete}
          onDelete={() => decisionApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => decisionApi.getHistory(detail?.id)}
          historyModelName={`Decision: ${detail?.title || projectCode}`}
          onWorkflowSuccess={loadDetail}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3">
                {/* General Information Card */}
                <DetailsCard title="Decision Information" className="border shadow-sm">
                  <DetailsField label="Ref" value={detail.decision_ref} fontMonospace xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Level" value={detail.level} className="text-capitalize" xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Type" value={decisionTypeLabel} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Status" xl={3} lg={3} md={6} sm={12}>
                    <StatusBadge value={detail.status} />
                  </DetailsField>

                  {detail.level === 'portfolio' && (
                    <DetailsField label="Portfolio" value={portfolioName} xl={3} lg={3} md={6} sm={12} />
                  )}
                  {detail.level === 'program' && (
                    <DetailsField label="Program" value={programName} xl={3} lg={3} md={6} sm={12} />
                  )}

                  <DetailsField label="Project" value={detail.project_name || detail.project} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Decided By" value={decidedByName} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Decision Date" value={detail.decision_date ? formatDate(detail.decision_date) : '—'} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Linked Meeting" value={meetingName} xl={3} lg={3} md={6} sm={12} />

                  <Col xs={12}>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-end">
                      <SignatoryApprovalButton
                        signatory_details={detail.signatory_details}
                        signatory_history={detail.signatory_history}
                        objectId={detail.id}
                        modelName="Decision"
                        status={detail.status}
                        uiPermissions={can}
                        onActionSuccess={loadDetail}
                      />
                    </div>
                  </Col>
                </DetailsCard>

                {/* Description & Impact Card */}
                <DetailsCard title="Specifications" className="border shadow-sm">
                  <DetailsField label="Description" value={detail.description} xl={12} lg={12} md={12} />
                  <DetailsField label="Rationale" value={detail.rationale} xl={12} lg={12} md={12} />
                  <DetailsField label="Impact" value={detail.impact} xl={12} lg={12} md={12} />
                </DetailsCard>
              </div>
            </Col>
          </Row>
        )}

        <DecisionModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={detail}
          onSuccess={loadDetail}
          levelOptions={levelOptions}
          portfolioOptions={portfolioOptions}
          programOptions={programOptions}
          employeeOptions={employeeOptions}
          meetingsOptions={meetingsOptions}
          decisionTypeOptions={decisionTypeOptions}
          decisionStatusOptions={decisionStatusOptions}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
