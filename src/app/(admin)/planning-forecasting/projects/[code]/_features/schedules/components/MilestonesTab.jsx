'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import TableView from '@/components/table/TableView'
import { useMilestonesTableConfig } from '../hooks/useMilestonesTableConfig'

const MilestonesTab = ({
  can,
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
    canUpdate: can.update,
    canDelete: can.delete,
    canAuditView,
    formatDate,
    setEditingMilestone,
    milestoneModal,
    signOffMilestone,
    deleteMilestone,
    onHistory,
  })

  return (
    <>
      <div className="d-flex justify-content-end align-items-center gap-1 mb-2">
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
      <TableView
        data={milestones}
        columns={columns}
        actions={actions}
        emptyText="No milestones yet."
        bordered
        showSerial={false}
      />
    </>
  )
}

export default MilestonesTab
