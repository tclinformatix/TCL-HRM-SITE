'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import TableView from '@/components/table/TableView'
import AlignGoalModal from './AlignGoalModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { planningProfileApi } from '../utils/planningProfileApi'
import { showToast } from '@/utils/toast'
import useStrategicAlignmentTableConfig from '../../../hooks/overview/useStrategicAlignmentTableConfig'

export default function StrategicAlignmentCard({
  projectCode,
  profile,
  loadProfile,
  goalOptions,
}) {
  const [alignOpen, setAlignOpen] = useState(false)
  const [selectedGoalId, setSelectedGoalId] = useState(null)
  const [goalHistoryOpen, setGoalHistoryOpen] = useState(false)
  const [goalModelHistoryOpen, setGoalModelHistoryOpen] = useState(false)

  const { loading: permissionsLoading, can } = useModulePermissions('project-strategic-alignment')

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

  const handleUnalign = useCallback(
    async (alignment) => {
      const goalId = alignment.strategic_goal || alignment.goal_id || alignment.strategic_goal_id || alignment.id
      try {
        await planningProfileApi.unalignGoal(projectCode, goalId)
        showToast('Goal unaligned.', 'success')
        loadProfile(true)
        loadAlignedGoals()
      } catch (err) {
        showToast(err.message || 'Failed to unalign goal.', 'danger')
      }
    },
    [projectCode, loadProfile, loadAlignedGoals],
  )

  const { columns, actions } = useStrategicAlignmentTableConfig({
    can,
    onHistory: (record) => {
      setSelectedGoalId(record.id)
      setGoalHistoryOpen(true)
    },
    onUnalign: handleUnalign,
  })

  if (permissionsLoading) {
    return (
      <Card className="border h-100 mb-0 shadow-sm">
        <CardBody className="p-4 text-center text-muted">
          <span className="spinner-border spinner-border-sm me-2" role="status" />
          Loading permissions…
        </CardBody>
      </Card>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Strategic Alignment" />
  }

  return (
    <>
      <Card className="border h-100 mb-0 shadow-sm">
        <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:target-broken" className="text-primary" />
            Strategic Alignment
          </span>
          <div className="d-flex gap-1">
            {can.update && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={() => setAlignOpen(true)}
                title="Align Strategic Goal"
              >
                Align Goal
              </AppButton>
            )}
            {can.auditViewModel && (
              <ModelHistoryButton
                size="sm"
                onClick={() => setGoalModelHistoryOpen(true)}
                title="View strategic goal model history"
              />
            )}
          </div>
        </Card.Header>
        <CardBody className="p-0">
          <TableView
            data={alignedGoals}
            columns={columns}
            actions={actions}
            can={can}
            loading={goalsLoading}
            emptyText="No strategic goals aligned yet. Click 'Align Goal' to add one."
            bordered={true}
            showSerial={true}
          />
        </CardBody>
      </Card>

      {/* Align Goal Modal */}
      <AlignGoalModal
        show={alignOpen}
        onHide={() => setAlignOpen(false)}
        projectCode={projectCode}
        goalOptions={goalOptions}
        onSaved={() => {
          loadProfile(true)
          loadAlignedGoals()
        }}
      />

      {/* Goal Alignment Record History Modal */}
      <RecordHistoryModal
        show={goalHistoryOpen}
        onHide={() => {
          setGoalHistoryOpen(false)
          setSelectedGoalId(null)
        }}
        fetchData={() => planningProfileApi.getGoalHistory(selectedGoalId || profile?.id || projectCode)}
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
