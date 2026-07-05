'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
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
    canUpdate: can.update,
    canAuditView,
    deleteDependency,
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
            onClick={depModal.show}
          >
            Add Dependency
          </AppButton>
        )}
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
