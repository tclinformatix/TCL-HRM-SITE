import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

export const useMilestonesTableConfig = ({
  canUpdate,
  formatDate,
  setEditingMilestone,
  milestoneModal,
  signOffMilestone,
  deleteMilestone,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (val) => <span className="fw-medium text-dark">{val}</span>,
      },
      {
        key: 'milestone_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize text-dark">{val}</span>,
      },
      {
        key: 'target_date',
        label: 'Target',
        render: (val) => <span>{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
      },
      {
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
      },
    ],
    [formatDate]
  )

  const actions = useMemo(
    () => [
      {
        key: 'signOff',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        title: 'Sign off',
        visible: canUpdate,
        visibleWhen: (m) => m.requires_sign_off && m.status !== 'achieved',
        onClick: (m) => signOffMilestone(m),
      },
      {
        key: 'edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-info',
        title: 'Edit',
        visible: canUpdate,
        onClick: (m) => {
          setEditingMilestone(m)
          milestoneModal.show()
        },
      },
      {
        key: 'delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        title: 'Delete',
        visible: canUpdate,
        onClick: (m) => deleteMilestone(m),
      },
    ],
    [canUpdate, setEditingMilestone, milestoneModal, signOffMilestone, deleteMilestone]
  )

  return { columns, actions }
}
