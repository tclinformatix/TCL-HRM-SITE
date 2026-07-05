'use client'

import React from 'react'
import { Badge, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import DependencyNetwork from '@/components/planning/DependencyNetwork'

const DependenciesTab = ({
  isLocked,
  can,
  depModal,
  tasks = [],
  dependencies = [],
  deleteDependency,
}) => {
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
        <Table responsive bordered className="align-middle mt-3 mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Predecessor</th>
              <th>Type</th>
              <th>Successor</th>
              <th>Lag</th>
              {!isLocked && <th className="text-end">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {dependencies.map((d) => (
              <tr key={d.id}>
                <td>{d.predecessor_name}</td>
                <td>
                  <Badge bg="light" className="text-dark border">
                    {d.dependency_type}
                  </Badge>
                </td>
                <td>{d.successor_name}</td>
                <td>{d.lag_days || 0}d</td>
                {!isLocked && (
                  <td className="text-end">
                    {can.update && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        onClick={() => deleteDependency(d)}
                      />
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default DependenciesTab
