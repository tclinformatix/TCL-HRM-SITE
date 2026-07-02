'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import RagChip from '@/components/planning/RagChip'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { showToast } from '@/utils/toast'
import { planningProfileApi } from '../../utils/projectsApi'
import { programApi, categoryApi, businessUnitApi, strategicGoalApi } from '../../../structure/utils/structureApi'
import EditProfileModal from './EditProfileModal'
import AlignGoalModal from './AlignGoalModal'

const InfoRow = ({ label, children }) => (
  <Col md={4} className="mb-3">
    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.66rem', letterSpacing: '0.05em' }}>{label}</div>
    <div className="text-dark">{children ?? '—'}</div>
  </Col>
)

export default function OverviewTab({
  projectCode,
  companyId,
  profile,
  loading,
  noProfile,
  canUpdate,
  loadProfile,
}) {
  const [programOptions, setProgramOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [businessUnitOptions, setBusinessUnitOptions] = useState([])
  const [goalOptions, setGoalOptions] = useState([])

  const [editOpen, setEditOpen] = useState(false)
  const [alignOpen, setAlignOpen] = useState(false)

  // Company-scoped option lists (best-effort; needs company_id in the URL).
  useEffect(() => {
    if (!companyId) return
    const pick = (rows, labelKey = 'name') => (rows || []).map((r) => ({ value: String(r.id), label: r[labelKey] || r.title || r.code }))
    programApi.list(companyId).then((d) => setProgramOptions(pick(d?.results))).catch(() => {})
    categoryApi.list(companyId).then((d) => setCategoryOptions(pick(d?.results))).catch(() => {})
    businessUnitApi.list(companyId).then((d) => setBusinessUnitOptions(pick(d?.results))).catch(() => {})
    strategicGoalApi.list(companyId).then((d) => setGoalOptions((d?.results || []).map((g) => ({ value: String(g.id), label: g.title })))).catch(() => {})
  }, [companyId])

  const health = profile?.health || 'not_planned'
  const alignments = profile?.alignments || profile?.strategic_alignments || []

  const handleUnalign = useCallback(
    async (alignment) => {
      const goalId = alignment.strategic_goal || alignment.goal_id || alignment.strategic_goal_id || alignment.id
      try {
        await planningProfileApi.unalignGoal(projectCode, goalId)
        showToast('Goal unaligned.', 'success')
        loadProfile()
      } catch (err) {
        showToast(err.message || 'Failed to unalign goal.', 'danger')
      }
    },
    [projectCode, loadProfile],
  )

  if (loading) {
    return <div className="text-center py-5 text-muted">Loading project…</div>
  }

  if (noProfile) {
    return (
      <div className="text-center py-5">
        <IconifyIcon icon="solar:document-add-broken" className="text-muted mb-2" style={{ fontSize: 40 }} />
        <p className="text-muted">No planning profile yet — set one to start planning.</p>
        <AppButton variant="primary" icon="solar:settings-broken" disabled={!canUpdate} onClick={() => setEditOpen(true)}>Set Planning Profile</AppButton>
        <EditProfileModal
          show={editOpen}
          onHide={() => setEditOpen(false)}
          projectCode={projectCode}
          profile={profile}
          programOptions={programOptions}
          categoryOptions={categoryOptions}
          businessUnitOptions={businessUnitOptions}
          onSaved={() => loadProfile()}
        />
      </div>
    )
  }

  return (
    <>
      <Row>
        <Col lg={7}>
          <Card className="border h-100">
            <CardBody>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:clipboard-text-broken" className="text-primary" />Planning Profile</h6>
                <AppButton variant="soft-primary" size="sm" icon="solar:pen-2-broken" disabled={!canUpdate} onClick={() => setEditOpen(true)}>Edit</AppButton>
              </div>
              <Row>
                <InfoRow label="Priority">{profile?.priority_display || profile?.priority}</InfoRow>
                <InfoRow label="Health"><RagChip level={health} /></InfoRow>
                <InfoRow label="Category">{profile?.category_name || profile?.category_title}</InfoRow>
                <InfoRow label="Program">{profile?.program_name || profile?.program_code}</InfoRow>
                <InfoRow label="Business Unit">{profile?.business_unit_name}</InfoRow>
                <InfoRow label="Planned Window">
                  {profile?.planned_start ? `${formatDate(profile.planned_start)} → ${profile?.planned_end ? formatDate(profile.planned_end) : '—'}` : '—'}
                </InfoRow>
              </Row>
            </CardBody>
          </Card>
        </Col>
        <Col lg={5}>
          <Card className="border h-100">
            <CardBody>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:target-broken" className="text-primary" />Strategic Alignment</h6>
                <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" disabled={!canUpdate} onClick={() => setAlignOpen(true)}>Align Goal</AppButton>
              </div>
              {alignments.length === 0 ? (
                <p className="text-muted small mb-0">No goals aligned yet.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {alignments.map((a, i) => (
                    <div key={a.id ?? i} className="d-flex justify-content-between align-items-center border rounded px-2 py-1">
                      <div>
                        <div className="fw-medium fs-13">{a.strategic_goal_title || a.goal_title || a.title || 'Goal'}</div>
                        <small className="text-muted">Weight: {a.contribution_weight ?? '—'}</small>
                      </div>
                      <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" disabled={!canUpdate} onClick={() => handleUnalign(a)} title="Unalign" />
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <EditProfileModal
        show={editOpen}
        onHide={() => setEditOpen(false)}
        projectCode={projectCode}
        profile={profile}
        programOptions={programOptions}
        categoryOptions={categoryOptions}
        businessUnitOptions={businessUnitOptions}
        onSaved={() => loadProfile()}
      />
      <AlignGoalModal
        show={alignOpen}
        onHide={() => setAlignOpen(false)}
        projectCode={projectCode}
        goalOptions={goalOptions}
        onSaved={() => loadProfile()}
      />
    </>
  )
}
