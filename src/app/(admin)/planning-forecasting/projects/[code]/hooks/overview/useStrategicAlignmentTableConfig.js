import { useMemo } from 'react'

export const useStrategicAlignmentTableConfig = ({ can, onHistory, onUnalign }) => {
  const columns = useMemo(() => [
    {
      key: 'strategic_goal_title',
      label: 'Strategic Goal',
      whiteSpace: 'normal',
      render: (val, record) => (
        <div>
          <div className="fw-semibold text-dark text-wrap">{record.strategic_goal_title || record.goal_title || record.title || 'Goal'}</div>
          {record.notes && <div className="text-muted fs-11 mt-1 font-normal text-wrap">{record.notes}</div>}
        </div>
      )
    },
    {
      key: 'contribution_weight',
      label: 'Contribution Weight',
      align: 'center',
      width: '25%',
      render: (val) => (
        <span className="font-monospace text-dark fw-medium fs-13">{val ?? '—'}</span>
      )
    }
  ], [])

  const actions = useMemo(() => [
    {
      key: 'delete',
      title: 'Unalign goal',
      onClick: onUnalign
    },
    {
      key: 'history',
      title: 'Goal alignment history',
      onClick: onHistory
    }
  ], [onUnalign, onHistory])

  return {
 columns,
actions 
}
}

export default useStrategicAlignmentTableConfig
