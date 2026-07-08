'use client'

import { useMemo } from 'react'
import { Badge, Form } from 'react-bootstrap'

/**
 * KanbanBoard — generic column-per-status board (frontend doc `00 §7`). Used for the defect board
 * (and reusable for any status-driven list). Movement is via a per-card status select that calls
 * `onMove(item, toColumnKey)` — a robust alternative to drag for transition-guarded backends.
 *
 * @param {Array} columns - [{ key, label, variant }]
 * @param {Array} items
 * @param {function} getColumn - (item) => column key
 * @param {function} renderCard - (item) => ReactNode (card body)
 * @param {function} [onMove] - (item, toKey) => void  (omit to disable moving)
 * @param {function} [renderActions] - (item) => ReactNode (extra card footer actions)
 */
const KanbanBoard = ({ columns = [], items = [], getColumn, renderCard, onMove, renderActions }) => {
  const grouped = useMemo(() => {
    const g = {}
    columns.forEach((c) => (g[c.key] = []))
    items.forEach((it) => { const k = getColumn(it); if (g[k]) g[k].push(it); else (g.__other = g.__other || []).push(it) })
    return g
  }, [columns, items, getColumn])

  return (
    <div className="d-flex gap-2 overflow-auto pb-2 w-100" style={{ minHeight: 200 }}>
      {columns.map((col) => {
        const colItems = grouped[col.key] || []
        return (
          <div key={col.key} className="flex-grow-1 flex-shrink-0" style={{ minWidth: 200, width: 0 }}>
            <div className={`d-flex align-items-center justify-content-between px-2 py-1 rounded-top bg-${col.variant || 'secondary'}-subtle border border-${col.variant || 'secondary'}-subtle`}>
              <span className="fw-semibold fs-13 text-capitalize">{col.label}</span>
              <Badge bg={col.variant || 'secondary'}>{colItems.length}</Badge>
            </div>
            <div className="border border-top-0 rounded-bottom p-2 d-flex flex-column gap-2 bg-light bg-opacity-50" style={{ minHeight: 140 }}>
              {colItems.length === 0 ? <span className="text-muted small text-center py-3">—</span> : colItems.map((it) => (
                <div key={it.id} className="card border shadow-sm">
                  <div className="card-body p-2">
                    {renderCard(it)}
                    <div className="d-flex align-items-center justify-content-between gap-1 mt-2">
                      {onMove ? (
                        <Form.Select size="sm" value={col.key} onChange={(e) => e.target.value !== col.key && onMove(it, e.target.value)} style={{ fontSize: 11, maxWidth: 130 }}>
                          {columns.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                        </Form.Select>
                      ) : <span />}
                      <div className="d-flex gap-1">{renderActions ? renderActions(it) : null}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default KanbanBoard
