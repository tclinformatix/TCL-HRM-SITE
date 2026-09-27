'use client'

import { useMemo, useState, useRef } from 'react'
import { Icon } from '@iconify/react'
import { showToast } from '@/utils/toast'

const themeColors = {
  primary: '#0f62fe',
  success: '#24a148',
  danger: '#da1e28',
  warning: '#f59e0b',
  info: '#06b6d4',
  secondary: '#64748b',
  dark: '#0f172a',
}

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

    // Measure the actual height of the dragged card
    const cardEl = e.currentTarget
    const cardHeight = cardEl.offsetHeight || 140

    // Create a dynamic card placeholder matching the exact height
    const placeholder = document.createElement('div')
    placeholder.className = 'w-100'
    placeholder.style.height = `${cardHeight}px`
    placeholder.style.pointerEvents = 'none'
    placeholder.id = 'kanban-drag-placeholder'
    placeholderRef.current = placeholder

    e.dataTransfer.setData('text/plain', item.id)
    e.dataTransfer.effectAllowed = 'move'

    // Visually fade the dragging card in the next tick to ensure
    // the browser captures a clean drag image first
    setTimeout(() => {
      cardEl.classList.add('kanban-card-dragging')
    }, 0)
  }

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('kanban-card-dragging')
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

    const now = performance.now()
    if (now - lastDragOverTimeRef.current < 16) {
      return
    }
    lastDragOverTimeRef.current = now

    const body = e.currentTarget
    body.classList.add('kanban-column-hover')

    const placeholder = placeholderRef.current
    if (!placeholder) return

    // Find all cards in this column except the one that is currently being dragged
    const cards = Array.from(body.querySelectorAll('.kanban-card:not(.opacity-25)'))

    // Find the first card whose vertical midpoint is below the cursor
    const targetCard = cards.find((cardEl) => {
      const rect = cardEl.getBoundingClientRect()
      const centerY = rect.top + rect.height / 2
      return e.clientY < centerY
    })

    if (targetCard) {
      if (placeholder.nextSibling !== targetCard) {
        body.insertBefore(placeholder, targetCard)
      }
    } else {
      if (body.lastChild !== placeholder) {
        body.appendChild(placeholder)
      }
    }

    const emptyInd = body.querySelector('.empty-indicator')
    if (emptyInd) emptyInd.style.display = 'none'
  }

  const handleDragLeaveColumn = (e) => {
    const body = e.currentTarget
    const related = e.relatedTarget
    if (related && body.contains(related)) {
      return
    }

    body.classList.remove('kanban-column-hover')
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
      el.classList.remove('kanban-column-hover')
    })
  }

  return (
    <>
      <style>{`
        /* Kanban Board Scroller */
        .kanban-board-container::-webkit-scrollbar {
          height: 8px;
        }
        .kanban-board-container::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .kanban-board-container::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .kanban-board-container::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }

        /* Column Custom Scrollbars */
        .kanban-column-body::-webkit-scrollbar {
          width: 6px;
        }
        .kanban-column-body::-webkit-scrollbar-track {
          background: transparent;
        }
        .kanban-column-body::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .kanban-column-body::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }

        /* Kanban Column Header & Body */
        .kanban-column-wrapper {
          border-radius: 12px;
          overflow: hidden;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.02);
        }
        
        .kanban-column-header {
          border-bottom: 1px solid #f1f5f9 !important;
          padding: 0.75rem 1rem !important;
        }

        .kanban-column-body {
          background-color: #f8fafc !important;
          border: none !important;
          padding: 0.75rem !important;
          transition: background-color 0.2s ease, border-color 0.2s ease;
        }

        .kanban-column-hover {
          background-color: rgba(15, 98, 254, 0.03) !important;
          border: 1px dashed #0f62fe !important;
        }

        /* Kanban Card Styling */
        .kanban-card {
          transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), 
                      box-shadow 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), 
                      border-color 0.2s ease, 
                      opacity 0.2s ease;
          border: 1px solid #e2e8f0;
          background-color: #ffffff;
          border-radius: 8px;
        }
        
        .kanban-card:hover {
          transform: translateY(-3px) scale(1.01);
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04) !important;
          border-color: #cbd5e1;
        }

        /* Active dragging state */
        .kanban-card-dragging {
          height: 0 !important;
          min-height: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          overflow: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }

        /* Dark mode: every surface above is a fixed light-mode colour, so the
           board came back as white columns and white cards on a dark page. The
           trough stays a step darker than the cards it holds, which is what
           makes a card read as sitting *in* a column. */
        [data-bs-theme="dark"] .kanban-board-container::-webkit-scrollbar-track {
          background: #1c252e;
        }
        [data-bs-theme="dark"] .kanban-board-container::-webkit-scrollbar-thumb,
        [data-bs-theme="dark"] .kanban-column-body::-webkit-scrollbar-thumb {
          background: #3b4754;
        }
        [data-bs-theme="dark"] .kanban-board-container::-webkit-scrollbar-thumb:hover,
        [data-bs-theme="dark"] .kanban-column-body::-webkit-scrollbar-thumb:hover {
          background: #4b5563;
        }
        [data-bs-theme="dark"] .kanban-column-wrapper {
          background: #161d24;
          border-color: #29333d;
        }
        [data-bs-theme="dark"] .kanban-column-header {
          border-bottom-color: #29333d !important;
        }
        [data-bs-theme="dark"] .kanban-column-body {
          background-color: #161d24 !important;
        }
        [data-bs-theme="dark"] .kanban-column-hover {
          background-color: rgba(15, 98, 254, 0.10) !important;
        }
        [data-bs-theme="dark"] .kanban-card {
          background-color: #1c252e;
          border-color: #2e3a47;
        }
        [data-bs-theme="dark"] .kanban-card:hover {
          border-color: #3b4754;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.45), 0 4px 6px -2px rgba(0, 0, 0, 0.3) !important;
        }

        /* Placeholder */
        #kanban-drag-placeholder {
          border: 2px dashed #0f62fe !important;
          background-color: rgba(15, 98, 254, 0.05) !important;
          box-shadow: inset 0 0 10px rgba(15, 98, 254, 0.04);
          border-radius: 8px;
          animation: kanban-fade-in 0.18s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        @keyframes kanban-fade-in {
          from {
            opacity: 0;
            transform: scale(0.96);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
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
        className="d-flex gap-3 overflow-auto pb-2 w-100 kanban-board-container"
        style={{ minHeight: 250 }}
        onDragOver={handleDragOverBoard}
      >
        {columns.map((col) => {
          const colItems = grouped[col.key] || []
          const currentStatus = draggingItem ? getColumn(draggingItem) : null
          const isValidTarget = draggingItem && col.key !== currentStatus && (!allowedTransitions || allowedTransitions[currentStatus]?.includes(col.key))
          const isRestricted = draggingItem && col.key !== currentStatus && !isValidTarget
          const themeColor = themeColors[col.variant] || themeColors.secondary

          let bodyClass = "d-flex flex-column gap-2 kanban-column-body"
          let bodyStyle = {
            minHeight: 180,
            maxHeight: 'calc(100vh - 290px)',
            overflowY: 'auto',
            flexGrow: 1
          }
          let wrapperStyle = { minWidth: 310, width: 310, transition: 'all 0.2s ease-in-out' }

          if (draggingItem) {
            if (isValidTarget) {
              bodyStyle.backgroundColor = 'rgba(15, 98, 254, 0.02)'
              bodyStyle.border = '1px dashed rgba(15, 98, 254, 0.2)'
              bodyStyle.borderRadius = '0 0 12px 12px'
            } else if (col.key !== currentStatus) {
              wrapperStyle.opacity = 0.45
              wrapperStyle.filter = 'grayscale(40%)'
              wrapperStyle.cursor = 'not-allowed'
              bodyStyle.backgroundColor = 'rgba(218, 30, 40, 0.04)'
              bodyStyle.border = '1px dashed rgba(218, 30, 40, 0.3)'
              bodyStyle.borderRadius = '0 0 12px 12px'
              bodyStyle.cursor = 'not-allowed'
            }
          }

          const headerBorderColor = isRestricted ? '#da1e28' : themeColor
          const headerBgColor = isRestricted ? 'rgba(218, 30, 40, 0.06)' : `${themeColor}09`

          return (
            <div
              key={col.key}
              className="flex-grow-1 flex-shrink-0 d-flex flex-column kanban-column-wrapper"
              style={wrapperStyle}
            >
              <div 
                className="d-flex align-items-center justify-content-between rounded-top kanban-column-header"
                style={{ 
                  borderTop: `3px solid ${headerBorderColor}`,
                  backgroundColor: headerBgColor
                }}
              >
                <span className="fw-semibold fs-13 text-capitalize text-dark d-flex align-items-center gap-1.5">
                  {col.label}
                  {isRestricted && (
                    <Icon 
                      icon="solar:forbidden-circle-bold" 
                      className="text-danger" 
                      width="15" 
                      title="Transition restricted"
                    />
                  )}
                </span>
                <span 
                  className="badge rounded-pill fw-semibold"
                  style={{
                    backgroundColor: `${themeColor}12`,
                    color: themeColor,
                    fontSize: '11px',
                    padding: '4px 8px'
                  }}
                >
                  {colItems.length}
                </span>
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
                      style={{
                        cursor: onMove ? 'grab' : 'default',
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
