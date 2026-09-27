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
import { escalationApi } from '../../_features/stakeholder/utils/stakeholderApi'
import EscalationModal from '../../_features/stakeholder/components/modals/EscalationModal'

export default function EscalationDetailPage() {
  const params = useParams()
  const router = useRouter()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [escalationUtils, setEscalationUtils] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(true)

  const editModal = useModal()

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
      const data = await escalationApi.get(id)
      setDetail(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load escalation details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  // Load lookup options
  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      escalationApi.utils(projectCode)
        .then((res) => {
          setEscalationUtils(res)
          if (detail?.linked_meeting) {
            return escalationApi.utils(projectCode, detail.linked_meeting)
          }
          return null
        })
        .then((meetingRes) => {
          if (meetingRes) {
            setEscalationUtils((prev) => ({
              ...prev,
              decision_logs: meetingRes.decision_logs
            }))
          }
        })
        .catch(() => {})
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [projectCode, detail?.linked_meeting])

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=stakeholders&sub_tab=escalations`)
  }

  // Lookup human-readable values
  const raisedByName = useMemo(() => {
    if (detail?.raised_by_name) return detail.raised_by_name
    if (!detail?.raised_by || !escalationUtils?.employee) return '—'
    const emp = escalationUtils.employee.find((e) => String(e.employee_id) === String(detail.raised_by))
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : detail.raised_by
  }, [detail?.raised_by, detail?.raised_by_name, escalationUtils])

  const escalatedToName = useMemo(() => {
    if (detail?.escalated_to_name) return detail.escalated_to_name
    if (!detail?.escalated_to || !escalationUtils?.employee) return '—'
    const emp = escalationUtils.employee.find((e) => String(e.employee_id) === String(detail.escalated_to))
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : detail.escalated_to
  }, [detail?.escalated_to, detail?.escalated_to_name, escalationUtils])

  const portfolioName = useMemo(() => {
    if (detail?.portfolio_name) return detail.portfolio_name
    if (!detail?.portfolio || !escalationUtils?.portfolio) return '—'
    const port = escalationUtils.portfolio.find((p) => String(p.id) === String(detail.portfolio))
    return port ? `${port.name} (${port.code})` : detail.portfolio
  }, [detail?.portfolio, detail?.portfolio_name, escalationUtils])

  const programName = useMemo(() => {
    if (detail?.program_name) return detail.program_name
    if (!detail?.program || !escalationUtils?.program) return '—'
    const prog = escalationUtils.program.find((p) => String(p.id) === String(detail.program))
    return prog ? `${prog.name} (${prog.code})` : detail.program
  }, [detail?.program, detail?.program_name, escalationUtils])

  const meetingName = useMemo(() => {
    if (detail?.linked_meeting_title) return detail.linked_meeting_title
    if (!detail?.linked_meeting || !escalationUtils?.meeting) return '—'
    const mt = escalationUtils.meeting.find((m) => String(m.id) === String(detail.linked_meeting))
    return mt ? mt.title : detail.linked_meeting
  }, [detail?.linked_meeting, detail?.linked_meeting_title, escalationUtils])

  const decisionName = useMemo(() => {
    if (detail?.linked_decision_title) return detail.linked_decision_title
    if (!detail?.linked_decision || !escalationUtils?.decision_logs) return '—'
    const dec = escalationUtils.decision_logs.find((d) => String(d.id) === String(detail.linked_decision))
    return dec ? dec.title : detail.linked_decision
  }, [detail?.linked_decision, detail?.linked_decision_title, escalationUtils])

  const targetLabel = useMemo(() => {
    if (detail?.level === 'portfolio') return portfolioName
    if (detail?.level === 'program') return programName
    if (detail?.level === 'project') return detail.project_name || detail.project || '—'
    if (detail?.level === 'task') return detail.task_name || detail.task || '—'
    return '—'
  }, [detail, portfolioName, programName])

  // Options for editing modal
  const levelOptions = useOpt(escalationUtils?.risk_level)
  const severityOptions = useOpt(escalationUtils?.escalation_severity_choice)
  const employeeOptions = useOpt(escalationUtils?.employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
  const meetingOptions = useOpt(escalationUtils?.meeting, 'id', 'title')
  const portfolioOptions = useOpt(escalationUtils?.portfolio, 'id', (p) => `${p.name} (${p.code})`)
  const programOptions = useOpt(escalationUtils?.program, 'id', (p) => `${p.name} (${p.code})`)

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
        title="Escalation Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `Escalation · ESC-${detail.id?.substring(0, 4)}` : 'Escalation Details'}
          onBack={handleBack}
          api={escalationApi}
          can={can}
          canUpdate={can.update}
          setIsEditing={() => {
            editModal.show()
          }}
          canDelete={can.delete}
          onDelete={() => escalationApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => escalationApi.getHistory(detail?.id)}
          historyModelName={`Escalation: ESC-${detail?.id?.substring(0, 4)}`}
          onWorkflowSuccess={loadDetail}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3">
                {/* General Information Card */}
                <DetailsCard title="Escalation Information" className="border shadow-sm">
                  <DetailsField label="Ref" value={`ESC-${detail.id?.substring(0, 4)}`} fontMonospace xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Level" value={detail.level} className="text-capitalize" xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Target Scope" value={targetLabel} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Status" xl={3} lg={3} md={6} sm={12}>
                    <StatusBadge value={detail.status} />
                  </DetailsField>

                  <DetailsField label="Severity" value={detail.severity} className="text-capitalize" xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Raised By" value={raisedByName} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Escalated To" value={escalatedToName} xl={3} lg={3} md={6} sm={12} />
                  <DetailsField label="Created At" value={detail.created_at ? formatDate(detail.created_at) : '—'} xl={3} lg={3} md={6} sm={12} />
                  
                  <DetailsField label="Linked Meeting" value={meetingName} xl={6} lg={6} md={6} sm={12} />
                  <DetailsField label="Linked Decision" value={decisionName} xl={6} lg={6} md={6} sm={12} />
                </DetailsCard>

                {/* Reason & Resolution Card */}
                <DetailsCard title="Reason & Resolution" className="border shadow-sm">
                  <DetailsField label="Reason" value={detail.reason} xl={12} lg={12} md={12} />
                  {detail.status === 'resolved' && (
                    <>
                      <DetailsField label="Resolution" value={detail.resolution} xl={12} lg={12} md={12} />
                      <DetailsField label="Resolved At" value={detail.resolved_at ? formatDate(detail.resolved_at) : '—'} xl={12} lg={12} md={12} />
                    </>
                  )}
                </DetailsCard>
              </div>
            </Col>
          </Row>
        )}

        <EscalationModal
          show={editModal.open}
          onHide={editModal.hide}
          projectCode={projectCode}
          record={detail}
          onSuccess={loadDetail}
          levelOptions={levelOptions}
          severityOptions={severityOptions}
          employeeOptions={employeeOptions}
          meetingOptions={meetingOptions}
          portfolioOptions={portfolioOptions}
          programOptions={programOptions}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
