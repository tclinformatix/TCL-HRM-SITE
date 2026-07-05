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
}) => {
  const { columns, actions } = useDependenciesTableConfig({
    isLocked,
    canUpdate: can.update,
    deleteDependency,
  })

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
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
