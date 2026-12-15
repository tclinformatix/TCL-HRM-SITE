'use client'

import React from 'react'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import DependencyNetwork from '@/components/planning/DependencyNetwork'
import { useDependenciesTableConfig } from '../hooks/useDependenciesTableConfig'
import { AppButton, TableView } from '@/core'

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
    can,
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
            can={can}
            bordered
            showSerial={false}
          />
        </div>
      )}
    </>
  )
}

export default DependenciesTab
