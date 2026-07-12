import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { STATUS_COLORS } from '../utils/helper'

export const useAccountHistoryTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'from_status',
        label: 'From',
        align: 'center',
        render: (v) => (
          v ? (
            <Badge bg={STATUS_COLORS[v] ?? 'secondary'} className="text-capitalize fw-semibold">
              {String(v).toLowerCase()}
            </Badge>
          ) : '—'
        ),
      },
      {
        key: 'to_status',
        label: 'To',
        align: 'center',
        render: (v) => (
          v ? (
            <Badge bg={STATUS_COLORS[v] ?? 'secondary'} className="text-capitalize fw-semibold">
              {String(v).toLowerCase()}
            </Badge>
          ) : '—'
        ),
      },
      {
 key: 'action_note',
label: 'Note',
render: (v) => <small className="text-muted">{v || '—'}</small> 
},
      {
        key: 'acted_at',
        label: 'When',
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleString('en-GB') : '—'),
      },
    ],
    [],
  )

  return { columns }
}
