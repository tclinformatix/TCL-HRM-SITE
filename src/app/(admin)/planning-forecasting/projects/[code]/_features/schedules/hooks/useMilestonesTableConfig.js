import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeTextColumn } from '@/core'

export const useMilestonesTableConfig = ({
  can = {},
  formatDate,
  setEditingMilestone,
  milestoneModal,
  signOffMilestone,
  deleteMilestone,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'name',
        label: 'Name',
        weight: 'medium',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'milestone_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize text-dark">{val}</span>,
      }),
      defineColumn({
        key: 'target_date',
        label: 'Target',
        render: (val) => <span>{val ? formatDate(val) : '—'}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
      }),
      defineColumn({
        key: 'flags',
        label: 'Flags',
        render: (_, m) => (
          <>
            {m.is_contractual && (
              <Badge bg="info" className="me-1">
                Contractual
              </Badge>
            )}
            {m.requires_sign_off && <Badge bg="warning">Sign-off</Badge>}
          </>
        ),
      }),
    ],
    [formatDate]
  )

  const actions = useMemo(
    () => [
      {
        key: 'signOff',
        label: 'Sign off',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        visible: can?.update,
        visibleWhen: (m) => m.requires_sign_off && m.status !== 'achieved',
        onClick: signOffMilestone,
      },
      {
        key: 'edit',
        onClick: (m) => {
          setEditingMilestone(m)
          milestoneModal.show()
        },
      },
      {
        key: 'delete',
        onClick: deleteMilestone,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [can?.update, setEditingMilestone, milestoneModal, signOffMilestone, deleteMilestone, onHistory]
  )

  return { columns, actions }
}
