import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useChangeLinesTableConfig = () => {
  const columns = useMemo(() => [
    {
      key: 'action',
      label: 'Action',
      render: (v) => <span className="text-capitalize fw-semibold text-dark">{v}</span>,
    },
    {
      key: 'target_payload',
      label: 'Target Item / Proposed Payload',
      render: (_, l) => (
        <>
          {l.target_scope_item_name || l.target_scope_item ? (
            <div>
              <span className="text-muted small">Target:</span> {l.target_scope_item_name || l.target_scope_item}
            </div>
          ) : null}
          {l.proposed_payload?.name ? (
            <div>
              <span className="text-muted small">Proposed:</span> {l.proposed_payload.name}
              {l.proposed_payload.inclusion && (
                <Badge bg="light" className="text-dark border ms-1 text-capitalize">
                  {String(l.proposed_payload.inclusion).replace(/_/g, ' ')}
                </Badge>
              )}
            </div>
          ) : null}
        </>
      ),
    },
    {
      key: 'applied',
      label: 'Status',
      align: 'center',
      render: (v) => (
        v ? <Badge bg="success">Applied</Badge> : <Badge bg="secondary">Pending</Badge>
      ),
    },
  ], [])

  const actions = useMemo(() => [], [])

  return {
 columns,
actions 
}
}

export default useChangeLinesTableConfig
