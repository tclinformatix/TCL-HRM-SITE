'use client'

import { useMemo, useState } from 'react'
import { Badge, Form } from 'react-bootstrap'

/**
 * KanbanBoard — generic column-per-status board (frontend doc `00 §7`). Used for the defect board.
 * Supports native HTML5 Drag and Drop with transition gating.
 *
 * @param {Array} columns - [{ key, label, variant }]
 * @param {Array} items
 * @param {function} getColumn - (item) => column key
 * @param {function} renderCard - (item) => ReactNode (card body)
 * @param {function} [onMove] - (item, toKey) => void  (omit to disable moving)
 * @param {function} [renderActions] - (item) => ReactNode (extra card footer actions)
 * @param {Object} [allowedTransitions] - { [statusKey]: [targetStatusKeys...] }
 */
const KanbanBoard = ({
  columns = [],
  items = [],
  getColumn,
  renderCard,
  onMove,
  renderActions,
  allowedTransitions = null,
}) => {
  const [draggingItem, setDraggingItem] = useState(null)
  const [dragOverColumn, setDragOverColumn] = useState(null)

  const grouped = useMemo(() => {
    const g = {}
    columns.forEach((c) => (g[c.key] = []))
    items.forEach((it) => {
      const k = getColumn(it)
      if (g[k]) g[k].push(it)
      else (g.__other = g.__other || []).push(it)
    })
    return g
  }, [columns, items, getColumn])

  const handleDragStart = (e, item) => {
    setDraggingItem(item)
    e.dataTransfer.setData('text/plain', item.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggingItem(null)
    setDragOverColumn(null)
  }

  const handleDragOver = (e, colKey) => {
    if (!draggingItem) return
    const currentStatus = getColumn(draggingItem)
    const isAllowed = colKey === currentStatus || (!allowedTransitions || allowedTransitions[currentStatus]?.includes(colKey))
    if (isAllowed) {
      e.preventDefault()
      if (dragOverColumn !== colKey) {
        setDragOverColumn(colKey)
      }
    }
  }

  const handleDragLeave = () => {
    setDragOverColumn(null)
  }

  const handleDrop = (e, colKey) => {
    e.preventDefault()
    if (!draggingItem) return
    const currentStatus = getColumn(draggingItem)
    const isAllowed = colKey === currentStatus || (!allowedTransitions || allowedTransitions[currentStatus]?.includes(colKey))
    if (isAllowed && colKey !== currentStatus) {
      onMove(draggingItem, colKey)
    }
    setDraggingItem(null)
    setDragOverColumn(null)
  }

  return (
    <div className="d-flex gap-2 overflow-auto pb-2 w-100" style={{ minHeight: 250 }}>
      {columns.map((col) => {
        const colItems = grouped[col.key] || []
        const currentStatus = draggingItem ? getColumn(draggingItem) : null
        const isValidTarget = draggingItem && col.key !== currentStatus && (!allowedTransitions || allowedTransitions[currentStatus]?.includes(col.key))
        const isOver = dragOverColumn === col.key

        let bodyClass = "border border-top-0 rounded-bottom p-2 d-flex flex-column gap-2 bg-light bg-opacity-50"
        let bodyStyle = { minHeight: 180, transition: 'all 0.2s ease-in-out' }
        let wrapperStyle = { minWidth: 200, width: 0, transition: 'all 0.2s ease-in-out' }

        if (draggingItem) {
          if (isValidTarget) {
            if (isOver) {
              bodyClass = "border border-top-0 border-primary rounded-bottom p-2 d-flex flex-column gap-2 bg-primary bg-opacity-10"
              bodyStyle.borderStyle = 'dashed'
              wrapperStyle.transform = 'scale(1.02)'
            } else {
              bodyClass = "border border-top-0 border-secondary-subtle rounded-bottom p-2 d-flex flex-column gap-2 bg-secondary bg-opacity-5"
              bodyStyle.borderStyle = 'dashed'
            }
          } else if (col.key !== currentStatus) {
            wrapperStyle.opacity = 0.4
          }
        }

        return (
          <div
            key={col.key}
            className="flex-grow-1 flex-shrink-0 d-flex flex-column"
            style={wrapperStyle}
            onDragOver={(e) => handleDragOver(e, col.key)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.key)}
          >
            <div className={`d-flex align-items-center justify-content-between px-2 py-1 rounded-top bg-${col.variant || 'secondary'}-subtle border border-${col.variant || 'secondary'}-subtle`}>
              <span className="fw-semibold fs-13 text-capitalize">{col.label}</span>
              <Badge bg={col.variant || 'secondary'}>{colItems.length}</Badge>
            </div>
            <div className={bodyClass} style={bodyStyle}>
              {colItems.length === 0 ? (
                <span className="text-muted small text-center py-4 my-auto">—</span>
              ) : (
                colItems.map((it) => (
                  <div
                    key={it.id}
                    className={`card border shadow-sm mb-0 ${draggingItem?.id === it.id ? 'opacity-25 border-dashed' : ''}`}
                    draggable={onMove ? true : false}
                    onDragStart={(e) => handleDragStart(e, it)}
                    onDragEnd={handleDragEnd}
                    style={{ cursor: onMove ? 'grab' : 'default', transition: 'opacity 0.15s ease' }}
                  >
                    <div className="card-body p-2">
                      {renderCard(it)}
                      {renderActions && (
                        <div className="d-flex align-items-center justify-content-end gap-1 mt-2">
                          {renderActions(it)}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default KanbanBoard
