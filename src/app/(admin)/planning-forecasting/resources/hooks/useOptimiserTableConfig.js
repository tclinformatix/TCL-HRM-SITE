import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

export const useOptimiserTableConfig = ({ can, onAccept, onDismiss }) => {
  const columns = useMemo(
    () => [
      {
        key: 'task_name',
        label: 'Task',
        render: (v, r) => {
          const name = r.task_name || (typeof r.task === 'object' ? r.task?.name || r.task?.title || r.task?.schedule__title : r.task)
          return <span className="text-dark fs-13">{name || '—'}</span>
        },
      },
      {
        key: 'skill_name',
        label: 'Required Skill',
        render: (v, r) => {
          const name = r.skill_name || (typeof r.required_skill === 'object' ? r.required_skill?.name : r.required_skill)
          return <span className="text-dark fs-13">{name || '—'}</span>
        },
      },
      {
        key: 'recommended_resource_name',
        label: 'Recommended',
        render: (v, r) => (
          <div className="d-flex align-items-center flex-wrap gap-2">
            <span className="fw-medium text-dark fs-13">{v || '—'}</span>
            {r.resource_type && (
              <Badge bg="light" className="text-dark border text-capitalize fs-12">
                {r.resource_type}
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: 'score',
        label: 'Score',
        align: 'center',
        render: (v) => (
          <Badge bg="info" className="fs-12">
            {v ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v) => <StatusBadge value={v} />,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'accept',
        label: 'Accept',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        visible: () => can.update,
        visibleWhen: (r) => r.status !== 'accepted',
        onClick: onAccept,
      },
      {
        key: 'dismiss',
        label: 'Dismiss',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visible: () => can.update,
        visibleWhen: (r) => r.status !== 'dismissed',
        onClick: onDismiss,
      },
    ],
    [can.update, onAccept, onDismiss]
  )

  return { columns, actions }
}

export default useOptimiserTableConfig
