'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import InfoAlert from '@/components/ui/InfoAlert'
import TableView from '@/components/table/TableView'
import { useWbsTableConfig } from '../hooks/useWbsTableConfig'

const WbsTab = ({
  isLocked,
  can,
  taskTree = [],
  ganttLoading,
  formatDate,
  setEditingTask,
  setParentForNew,
  taskModal,
  setProgressTask,
  progressModal,
  deleteTask,
  canAuditView,
  onHistory,
  canAuditViewModel,
  onModelHistory,
}) => {
  const { columns: wbsColumns, actions: wbsActions } = useWbsTableConfig({
    isLocked,
    canCreate: can.create,
    canUpdate: can.update,
    canDelete: can.delete,
    canAuditView,
    formatDate,
    setEditingTask,
    setParentForNew,
    taskModal,
    setProgressTask,
    progressModal,
    deleteTask,
    onHistory,
  })

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-semibold mb-0 text-dark">WBS Tree </h6>
        <div className="d-flex align-items-center gap-1">
          {!isLocked && can.create && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => {
                setEditingTask(null)
                setParentForNew(null)
                taskModal.show()
              }}
            >
              Add Task
            </AppButton>
          )}
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onModelHistory}
          />
        </div>
      </div>
      {taskTree.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No tasks yet. Add the first task or instantiate a template.
        </InfoAlert>
      ) : (
        <TableView
          data={taskTree}
          columns={wbsColumns}
          actions={wbsActions}
          loading={ganttLoading}
          showSerial={false}
        />
      )}
    </>
  )
}

export default WbsTab
