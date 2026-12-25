import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeBooleanColumn } from '@/core'

export const useChangeLinesTableConfig = () => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'action',
      label: 'Action',
      render: (v) => <span className="text-capitalize fw-semibold text-dark">{v}</span>,
    }),
    defineColumn({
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
    }),
    makeBooleanColumn({
      key: 'applied',
      label: 'Status',
      trueLabel: 'Applied',
      falseLabel: 'Pending',
      pill: false,
    }),
  ], [])

  const actions = useMemo(() => [], [])

  return { columns, actions }
}

export default useChangeLinesTableConfig
