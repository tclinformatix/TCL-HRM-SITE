'use client'

import { useMemo, useState, useRef } from 'react'
import { Badge } from 'react-bootstrap'
import { showToast } from '@/utils/toast'

/**
 * KanbanBoard — generic column-per-status board.
 * Supports professional drag and drop (Jira/Trello-like) with transition gating.
 * Uses native HTML5 DOM events, manual element positioning, and requestAnimationFrame auto-scroller.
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
  const draggingItemRef = useRef(null)
  const placeholderRef = useRef(null)

  const containerRef = useRef(null)
  const scrollSpeedRef = useRef(0)
  const scrollIntervalRef = useRef(null)
  const lastDragOverTimeRef = useRef(0)
  const lastClientYRef = useRef(0)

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

  const startScrollLoop = () => {
    if (scrollIntervalRef.current) return

    const loop = () => {
      if (scrollSpeedRef.current !== 0 && containerRef.current) {
        containerRef.current.scrollLeft += scrollSpeedRef.current
        scrollIntervalRef.current = requestAnimationFrame(loop)
      } else {
        scrollIntervalRef.current = null
      }
    }
    scrollIntervalRef.current = requestAnimationFrame(loop)
  }

  const stopScrollLoop = () => {
    scrollSpeedRef.current = 0
    if (scrollIntervalRef.current) {
      cancelAnimationFrame(scrollIntervalRef.current)
      scrollIntervalRef.current = null
    }
  }

  const handleDragStart = (e, item) => {
    setDraggingItem(item)
    draggingItemRef.current = item
    lastClientYRef.current = e.clientY

    // Measure the actual height of the dragged card
    const cardEl = e.currentTarget
    const cardHeight = cardEl.offsetHeight || 140

    // Create a dynamic card placeholder matching the exact height
    const placeholder = document.createElement('div')
    placeholder.className = 'card border border-primary border-dashed bg-primary bg-opacity-10 w-100'
    placeholder.style.height = `${cardHeight}px`
    placeholder.style.pointerEvents = 'none'
    placeholder.id = 'kanban-drag-placeholder'
    placeholderRef.current = placeholder

    e.dataTransfer.setData('text/plain', item.id)
    e.dataTransfer.effectAllowed = 'move'

    // Visually fade the dragging card
    cardEl.classList.add('opacity-25', 'border-dashed', 'border-primary')
  }

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('opacity-25', 'border-dashed', 'border-primary')
    cleanupDrag()
  }

  const handleDragOverBoard = (e) => {
    if (!draggingItemRef.current) return
    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const x = e.clientX - rect.left

    const scrollThreshold = 100
    const maxSpeed = 16

    if (x > rect.width - scrollThreshold) {
      const ratio = (x - (rect.width - scrollThreshold)) / scrollThreshold
      scrollSpeedRef.current = Math.min(maxSpeed, Math.ceil(ratio * maxSpeed))
    } else if (x < scrollThreshold) {
      const ratio = (scrollThreshold - x) / scrollThreshold
      scrollSpeedRef.current = -Math.min(maxSpeed, Math.ceil(ratio * maxSpeed))
    } else {
      scrollSpeedRef.current = 0
      stopScrollLoop()
    }

    if (scrollSpeedRef.current !== 0) {
      startScrollLoop()
    }
  }

  const handleDragOverColumn = (e, colKey) => {
    if (!draggingItemRef.current) return
    const currentStatus = getColumn(draggingItemRef.current)
    const isAllowed = colKey === currentStatus || (!allowedTransitions || allowedTransitions[currentStatus]?.includes(colKey))
    if (!isAllowed) return

    e.preventDefault()

    const body = e.currentTarget
    body.classList.add('bg-primary-subtle', 'border-primary', 'border-dashed')
    body.classList.remove('bg-light', 'bg-opacity-50')

    const placeholder = placeholderRef.current
    if (placeholder) {
      if ((e.target === body || e.target.classList.contains('empty-indicator')) && body.lastChild !== placeholder) {
        body.appendChild(placeholder)
        const emptyInd = body.querySelector('.empty-indicator')
        if (emptyInd) emptyInd.style.display = 'none'
      }
    }
  }

  const handleDragOverCard = (e, colKey, cardItem) => {
    if (!draggingItemRef.current) return
    if (draggingItemRef.current.id === cardItem.id) return // Ignore dragging over itself
    const currentStatus = getColumn(draggingItemRef.current)
    const isAllowed = colKey === currentStatus || (!allowedTransitions || allowedTransitions[currentStatus]?.includes(colKey))
    if (!isAllowed) return

    e.preventDefault()
    e.stopPropagation() // Prevent event bubbling and fighting with Column event

    const now = performance.now()
    if (now - lastDragOverTimeRef.current < 16) {
      return
    }
    lastDragOverTimeRef.current = now

    const currentClientY = e.clientY
    if (currentClientY === lastClientYRef.current) {
      return
    }
    const isDraggingDown = currentClientY > lastClientYRef.current
    lastClientYRef.current = currentClientY

    const placeholder = placeholderRef.current
    const cardEl = e.currentTarget
    const parent = cardEl.parentNode

    if (parent && placeholder) {
      const targetSibling = isDraggingDown ? cardEl.nextSibling : cardEl
      if (placeholder.nextSibling === targetSibling || placeholder === targetSibling) {
        return
      }

      parent.insertBefore(placeholder, targetSibling)

      const emptyInd = parent.querySelector('.empty-indicator')
      if (emptyInd) emptyInd.style.display = 'none'
    }
  }

  const handleDragLeaveColumn = (e) => {
    const body = e.currentTarget
    const related = e.relatedTarget
    if (related && body.contains(related)) {
      return
    }

    body.classList.remove('bg-primary-subtle', 'border-primary', 'border-dashed')
    body.classList.add('bg-light', 'bg-opacity-50')
  }

  const handleDrop = (e, colKey) => {
    e.preventDefault()
    const item = draggingItemRef.current
    if (!item) return

    const currentStatus = getColumn(item)
    const isAllowed = colKey === currentStatus || (!allowedTransitions || allowedTransitions[currentStatus]?.includes(colKey))

    if (isAllowed && colKey !== currentStatus) {
      if (onMove) {
        onMove(item, colKey)
      }
    } else if (!isAllowed) {
      showToast('Status transition not allowed.', 'danger')
    }

    cleanupDrag()
  }

  const cleanupDrag = () => {
    setDraggingItem(null)
    draggingItemRef.current = null
    stopScrollLoop()

    if (placeholderRef.current) {
      placeholderRef.current.remove()
      placeholderRef.current = null
    }

    document.querySelectorAll('.kanban-column-body').forEach((el) => {
      el.classList.remove('bg-primary-subtle', 'border-primary', 'border-dashed')
      el.classList.add('bg-light', 'bg-opacity-50')
    })
  }

  return (
    <>
      <style>{`
        .kanban-card {
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          border: 1px solid #e2e8f0;
          background-color: #ffffff;
        }
        .kanban-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08) !important;
          border-color: #cbd5e1;
        }
        .text-truncate-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>

      <div
        ref={containerRef}
        className="d-flex gap-2 overflow-auto pb-2 w-100"
        style={{ minHeight: 250 }}
        onDragOver={handleDragOverBoard}
      >
        {columns.map((col) => {
          const colItems = grouped[col.key] || []
          const currentStatus = draggingItem ? getColumn(draggingItem) : null
          const isValidTarget = draggingItem && col.key !== currentStatus && (!allowedTransitions || allowedTransitions[currentStatus]?.includes(col.key))

          let bodyClass = "border border-top-0 rounded-bottom p-2 d-flex flex-column gap-2 bg-light bg-opacity-50 kanban-column-body"
          let bodyStyle = {
            minHeight: 180,
            maxHeight: 'calc(100vh - 290px)',
            overflowY: 'auto',
            transition: 'all 0.2s ease-in-out',
            flexGrow: 1
          }
          let wrapperStyle = { minWidth: 310, width: 310, transition: 'all 0.2s ease-in-out' }

          if (draggingItem) {
            if (isValidTarget) {
              bodyClass = "border border-top-0 border-secondary-subtle rounded-bottom p-2 d-flex flex-column gap-2 bg-secondary bg-opacity-5 kanban-column-body"
              bodyStyle.borderStyle = 'dashed'
            } else if (col.key !== currentStatus) {
              wrapperStyle.opacity = 0.4
            }
          }

          return (
            <div
              key={col.key}
              className="flex-grow-1 flex-shrink-0 d-flex flex-column kanban-column-wrapper"
              style={wrapperStyle}
            >
              <div className={`d-flex align-items-center justify-content-between px-2 py-1 rounded-top bg-${col.variant || 'secondary'}-subtle border border-${col.variant || 'secondary'}-subtle`}>
                <span className="fw-semibold fs-13 text-capitalize">{col.label}</span>
                <Badge bg={col.variant || 'secondary'}>{colItems.length}</Badge>
              </div>
              <div
                className={bodyClass}
                style={bodyStyle}
                onDragOver={(e) => handleDragOverColumn(e, col.key)}
                onDragLeave={handleDragLeaveColumn}
                onDrop={(e) => handleDrop(e, col.key)}
              >
                {colItems.map((it) => {
                  return (
                    <div
                      key={it.id}
                      className="card shadow-sm mb-0 kanban-card"
                      draggable={onMove ? true : false}
                      onDragStart={(e) => handleDragStart(e, it)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => handleDragOverCard(e, col.key, it)}
                      style={{
                        cursor: onMove ? 'grab' : 'default',
                        transition: 'opacity 0.15s ease',
                      }}
                    >
                      <div className="card-body p-2">
                        {renderCard(it)}
                      </div>
                    </div>
                  )
                })}

                {colItems.length === 0 && (
                  <span className="text-muted small text-center py-4 my-auto empty-indicator">—</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

export default KanbanBoard
