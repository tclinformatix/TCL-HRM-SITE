'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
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
    canUpdate: can.update,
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
        {!isLocked && can.update && (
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
          rowClassName={(t) => (t.is_critical_path ? 'border-start border-3 border-danger' : '')}
        />
      )}
    </>
  )
}

export default WbsTab
