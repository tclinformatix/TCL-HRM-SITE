'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import TableView from '@/components/table/TableView'
import { useMilestonesTableConfig } from '../hooks/useMilestonesTableConfig'
import MilestoneTimeline from './MilestoneTimeline'

const MilestonesTab = ({
  can,
  schedule,
  projectCode,
  setEditingMilestone,
  milestoneModal,
  milestones = [],
  formatDate,
  signOffMilestone,
  deleteMilestone,
  canAuditView,
  onHistory,
  canAuditViewModel,
  onModelHistory,
}) => {
  const { columns, actions } = useMilestonesTableConfig({
    can,
    formatDate,
    setEditingMilestone,
    milestoneModal,
    signOffMilestone,
    deleteMilestone,
    onHistory,
  })

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-semibold mb-0 text-dark">Milestones List</h6>
        <div className="d-flex align-items-center gap-1">
          {can.create && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => {
                setEditingMilestone(null)
                milestoneModal.show()
              }}
            >
              Add Milestone
            </AppButton>
          )}
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onModelHistory}
          />
        </div>
      </div>
      <MilestoneTimeline milestones={milestones} schedule={schedule} projectCode={projectCode} />

      <TableView
        data={milestones}
        columns={columns}
        actions={actions}
        can={can}
        emptyText="No milestones yet."
        bordered
        showSerial={false}
      />
    </>
  )
}

export default MilestonesTab
