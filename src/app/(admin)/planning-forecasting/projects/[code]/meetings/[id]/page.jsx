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
import { meetingApi, stakeholderApi } from '../../_features/stakeholder/utils/stakeholderApi'
import MeetingModal from '../../_features/stakeholder/components/modals/MeetingModal'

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

  const editModal = useModal()

  const { loading: permissionsLoading, can } = useModulePermissions('project-stakeholder', [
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

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      Promise.all([
        meetingApi.utils(projectCode),
        stakeholderApi.utils(projectCode)
      ])
        .then(([meetRes, sthRes]) => {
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
    router.push(`/planning-forecasting/projects/${projectCode}?tab=stakeholders&subTab=meetings`)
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
                      <a href={detail.link} target="_blank" rel="noopener noreferrer" className="text-decoration-underline text-primary">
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
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
