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
}) => {
  const { columns, actions } = useMilestonesTableConfig({
    canUpdate: can.update,
    formatDate,
    setEditingMilestone,
    milestoneModal,
    signOffMilestone,
    deleteMilestone,
  })

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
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
