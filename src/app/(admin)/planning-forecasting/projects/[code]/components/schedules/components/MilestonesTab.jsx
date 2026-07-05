'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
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
        {canAuditViewModel && (
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:history-broken"
            onClick={onModelHistory}
          >
            Audit Trail
          </AppButton>
        )}
        {can.update && (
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
