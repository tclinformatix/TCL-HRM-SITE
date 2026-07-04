'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import RagChip from '@/components/planning/RagChip'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { showToast } from '@/utils/toast'
import { planningProfileApi, projectsApi } from '../../utils/projectsApi'
import EditProfileModal from './EditProfileModal'
import AlignGoalModal from './AlignGoalModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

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
  const [priorityOptions, setPriorityOptions] = useState([])
  const [healthOptions, setHealthOptions] = useState([])

  const [editOpen, setEditOpen] = useState(false)
  const [alignOpen, setAlignOpen] = useState(false)

  // History modal visibility states
  const [planningHistoryOpen, setPlanningHistoryOpen] = useState(false)
  const [planningModelHistoryOpen, setPlanningModelHistoryOpen] = useState(false)
  const [goalHistoryOpen, setGoalHistoryOpen] = useState(false)
  const [goalModelHistoryOpen, setGoalModelHistoryOpen] = useState(false)

  // Aligned goals state & fetch loader
  const [alignedGoals, setAlignedGoals] = useState([])
  const [goalsLoading, setGoalsLoading] = useState(false)

  const loadAlignedGoals = useCallback(async () => {
    if (!projectCode) return
    setGoalsLoading(true)
    try {
      const data = await planningProfileApi.getAlignedGoals(projectCode)
      setAlignedGoals(data?.data || data || [])
    } catch (err) {
      // Fallback to profile's alignments if getAlignedGoals fails
      setAlignedGoals(profile?.alignments || profile?.strategic_alignments || [])
    } finally {
      setGoalsLoading(false)
    }
  }, [projectCode, profile])

  useEffect(() => {
    loadAlignedGoals()
  }, [loadAlignedGoals])

  // Company-scoped utilities
  useEffect(() => {
    const fetchUtils = async () => {
      try {
        const data = await projectsApi.getUtils(companyId)
        const utils = data?.data || data
        if (utils) {
          const mapToOptions = (obj) => Object.entries(obj || {}).map(([key, val]) => ({ value: key, label: val }))
          const pick = (rows, labelKey = 'name') => (rows || []).map((r) => ({ value: String(r.id), label: r[labelKey] || r.title || r.code }))

          if (utils.priority_levels) setPriorityOptions(mapToOptions(utils.priority_levels))
          if (utils.health_statuses) setHealthOptions(mapToOptions(utils.health_statuses))
          if (utils.programs) setProgramOptions(pick(utils.programs))
          if (utils.categories) setCategoryOptions(pick(utils.categories))
          if (utils.business_units) setBusinessUnitOptions(pick(utils.business_units))
          if (utils.strategic_goals) setGoalOptions(pick(utils.strategic_goals, 'title'))
        }
      } catch (err) {
        showToast(err.message || 'Failed to fetch options list.', 'danger')
      }
    }
    fetchUtils()
  }, [companyId])

  const health = profile?.health || 'not_planned'
  const alignments = alignedGoals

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

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-3">
        <ModelHistoryButton onClick={() => setPlanningModelHistoryOpen(true)}>Planning Profile Audit History</ModelHistoryButton>
        <ModelHistoryButton onClick={() => setGoalModelHistoryOpen(true)}>Goal Alignment Audit History</ModelHistoryButton>
      </div>

      <Row className="g-3">
        {/* Planning Profile Card */}
        <Col lg={6}>
          <Card className="border h-100 mb-0 shadow-sm">
            <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:clipboard-text-broken" className="text-primary" />
                Planning Profile
              </span>
              <div className="d-flex gap-1">
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  icon="solar:history-broken"
                  disabled={!profile?.id}
                  onClick={() => setPlanningHistoryOpen(true)}
                  title="View planning profile history"
                >
                  History
                </AppButton>
                {noProfile ? (
                  <AppButton
                    variant="primary"
                    size="sm"
                    icon="solar:settings-broken"
                    disabled={!canUpdate}
                    onClick={() => setEditOpen(true)}
                    title="Set Planning Profile"
                  >
                    Set Planning Profile
                  </AppButton>
                ) : (
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    icon="solar:pen-2-broken"
                    disabled={!canUpdate}
                    onClick={() => setEditOpen(true)}
                    title="Edit Planning Profile"
                  >
                    Edit
                  </AppButton>
                )}
              </div>
            </Card.Header>
            <CardBody className="p-0">
              <Table responsive hover={false} bordered className="align-middle mb-0 text-nowrap table-centered card-table border-0">
                <tbody>
                  <tr>
                    <td className="fw-semibold text-muted py-2" style={{ width: '35%' }}>Priority</td>
                    <td className="text-dark py-2">{profile?.priority_display || profile?.priority || '—'}</td>
                  </tr>
                  <tr>
                    <td className="fw-semibold text-muted py-2">Health</td>
                    <td className="py-2"><RagChip level={health} /></td>
                  </tr>
                  <tr>
                    <td className="fw-semibold text-muted py-2">Category</td>
                    <td className="text-dark py-2">{profile?.category_name || profile?.category_title || '—'}</td>
                  </tr>
                  <tr>
                    <td className="fw-semibold text-muted py-2">Program</td>
                    <td className="text-dark py-2">{profile?.program_name || profile?.program_code || '—'}</td>
                  </tr>
                  <tr>
                    <td className="fw-semibold text-muted py-2">Business Unit</td>
                    <td className="text-dark py-2">{profile?.business_unit_name || '—'}</td>
                  </tr>
                  <tr>
                    <td className="fw-semibold text-muted py-2">Planned Start</td>
                    <td className="text-dark py-2">{profile?.planned_start ? formatDate(profile.planned_start) : '—'}</td>
                  </tr>
                  <tr>
                    <td className="fw-semibold text-muted py-2">Planned End</td>
                    <td className="text-dark py-2">{profile?.planned_end ? formatDate(profile.planned_end) : '—'}</td>
                  </tr>
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </Col>

        {/* Strategic Alignment Card */}
        <Col lg={6}>
          <Card className="border h-100 mb-0 shadow-sm">
            <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:target-broken" className="text-primary" />
                Strategic Alignment
              </span>
              <div className="d-flex gap-1">
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  icon="solar:history-broken"
                  disabled={!profile?.id}
                  onClick={() => setGoalHistoryOpen(true)}
                  title="View strategic goal alignment history"
                >
                  History
                </AppButton>
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  disabled={!canUpdate}
                  onClick={() => setAlignOpen(true)}
                  title="Align Strategic Goal"
                >
                  Align Goal
                </AppButton>
              </div>
            </Card.Header>
            <CardBody className="p-0">
              {goalsLoading ? (
                <div className="text-center py-5 text-muted small">
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                  Loading aligned goals…
                </div>
              ) : (
                <Table responsive hover className="align-middle mb-0 text-nowrap table-centered card-table border-0">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: '55%' }}>Strategic Goal</th>
                      <th className="text-center" style={{ width: '25%' }}>Contribution Weight</th>
                      <th className="text-end" style={{ width: '20%' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alignments.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-center text-muted py-5 fs-13">
                          <IconifyIcon icon="solar:target-broken" className="text-muted mb-2 d-block mx-auto fs-30" />
                          No goals aligned yet. Click &quot;Align Goal&quot; to add one.
                        </td>
                      </tr>
                    ) : (
                      alignments.map((a, i) => (
                        <tr key={a.id ?? i}>
                          <td className="fw-semibold text-dark">
                            <div className="text-wrap">{a.strategic_goal_title || a.goal_title || a.title || 'Goal'}</div>
                            {a.notes && <div className="text-muted fs-11 mt-1 font-normal text-wrap">{a.notes}</div>}
                          </td>
                          <td className="text-center font-monospace text-dark fw-medium fs-13">{a.contribution_weight ?? '—'}</td>
                          <td className="text-end">
                            <AppButton
                              variant="soft-danger"
                              size="sm"
                              icon="solar:trash-bin-trash-broken"
                              disabled={!canUpdate}
                              onClick={() => handleUnalign(a)}
                              title="Unalign Goal"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Edit Profile Modal */}
      <EditProfileModal
        show={editOpen}
        onHide={() => setEditOpen(false)}
        projectCode={projectCode}
        profile={profile}
        programOptions={programOptions}
        categoryOptions={categoryOptions}
        businessUnitOptions={businessUnitOptions}
        priorityOptions={priorityOptions}
        healthOptions={healthOptions}
        onSaved={() => loadProfile()}
      />

      {/* Align Goal Modal */}
      <AlignGoalModal
        show={alignOpen}
        onHide={() => setAlignOpen(false)}
        projectCode={projectCode}
        goalOptions={goalOptions}
        onSaved={() => loadProfile()}
      />

      {/* Planning Profile Record History Modal */}
      <RecordHistoryModal
        show={planningHistoryOpen}
        onHide={() => setPlanningHistoryOpen(false)}
        fetchData={() => planningProfileApi.getPlanningHistory(profile?.id)}
        modelName={`Planning Profile: ${projectCode}`}
      />

      {/* Planning Profile Model History Modal */}
      <HistoryViewModal
        show={planningModelHistoryOpen}
        onHide={() => setPlanningModelHistoryOpen(false)}
        fetchData={planningProfileApi.getPlanningModelHistory}
      />

      {/* Goal Alignment Record History Modal */}
      <RecordHistoryModal
        show={goalHistoryOpen}
        onHide={() => setGoalHistoryOpen(false)}
        fetchData={() => planningProfileApi.getGoalHistory(profile?.id || projectCode)}
        modelName={`Goal Alignment: ${projectCode}`}
      />

      {/* Goal Alignment Model History Modal */}
      <HistoryViewModal
        show={goalModelHistoryOpen}
        onHide={() => setGoalModelHistoryOpen(false)}
        fetchData={planningProfileApi.getGoalModelHistory}
      />
    </>
  )
}
