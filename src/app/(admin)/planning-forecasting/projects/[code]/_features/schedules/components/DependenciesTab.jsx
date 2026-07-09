'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import DependencyNetwork from '@/components/planning/DependencyNetwork'
import TableView from '@/components/table/TableView'
import { useDependenciesTableConfig } from '../hooks/useDependenciesTableConfig'

const DependenciesTab = ({
  isLocked,
  can,
  depModal,
  tasks = [],
  dependencies = [],
  deleteDependency,
  canAuditView,
  onHistory,
  canAuditViewModel,
  onModelHistory,
}) => {
  const { columns, actions } = useDependenciesTableConfig({
    isLocked,
    canDelete: can.delete,
    canAuditView,
    deleteDependency,
    onHistory,
  })

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-semibold mb-0 text-dark">Dependencies List</h6>
        <div className="d-flex align-items-center gap-1">
          {!isLocked && can.create && (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={depModal.show}
            >
              Add Dependency
            </AppButton>
          )}
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onModelHistory}
          />
        </div>
      </div>
      <DependencyNetwork tasks={tasks} dependencies={dependencies} />
      {dependencies.length > 0 && (
        <div className="mt-3">
          <TableView
            data={dependencies}
            columns={columns}
            actions={actions}
            bordered
            showSerial={false}
          />
        </div>
      )}
    </>
  )
}

export default DependenciesTab
