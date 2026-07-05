'use client'

import React from 'react'
import { Badge, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'

const MilestonesTab = ({
  can,
  setEditingMilestone,
  milestoneModal,
  milestones = [],
  formatDate,
  signOffMilestone,
  deleteMilestone,
}) => {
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
      {milestones.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No milestones yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Name</th>
              <th>Type</th>
              <th>Target</th>
              <th>Status</th>
              <th>Flags</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {milestones.map((m) => (
              <tr key={m.id}>
                <td className="fw-medium">{m.name}</td>
                <td className="text-capitalize">{m.milestone_type}</td>
                <td>{m.target_date ? formatDate(m.target_date) : '—'}</td>
                <td>
                  <StatusBadge value={m.status} />
                </td>
                <td>
                  {m.is_contractual && (
                    <Badge bg="info" className="me-1">
                      Contractual
                    </Badge>
                  )}
                  {m.requires_sign_off && <Badge bg="warning">Sign-off</Badge>}
                </td>
                <td className="text-end text-nowrap">
                  {m.requires_sign_off && m.status !== 'achieved' && can.update && (
                    <AppButton
                      variant="soft-success"
                      size="sm"
                      icon="solar:check-circle-broken"
                      title="Sign off"
                      onClick={() => signOffMilestone(m)}
                    />
                  )}
                  {can.update && (
                    <AppButton
                      variant="soft-info"
                      size="sm"
                      icon="solar:pen-2-broken"
                      title="Edit"
                      className="ms-1"
                      onClick={() => {
                        setEditingMilestone(m)
                        milestoneModal.show()
                      }}
                    />
                  )}
                  {can.update && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      title="Delete"
                      className="ms-1"
                      onClick={() => deleteMilestone(m)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default MilestonesTab
