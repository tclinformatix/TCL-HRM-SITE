import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const PowerInterestGrid = ({ rows = [] }) => {
  // Power & Interest Matrix grid calculation
  const grid = useMemo(() => {
    const order = { high: 2, medium: 1, low: 0 }
    const cells = {}
    rows.forEach((s) => {
      const key = `${order[s.influence] ?? 0}-${order[s.interest] ?? 0}`
      ;(cells[key] = cells[key] || []).push(s)
    })
    return cells
  }, [rows])

  return (
    <div className="card h-100 border p-3">
      <h6 className="fw-semibold d-flex align-items-center gap-2 mb-3">
        <IconifyIcon icon="solar:widget-5-broken" className="text-primary" />Power / Interest Grid
      </h6>
      <div className="d-flex">
        <div
          className="d-flex flex-column justify-content-around pe-1 text-muted"
          style={{ fontSize: 10, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          Influence →
        </div>
        <div className="flex-grow-1">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
            {[2, 1, 0].map((inf) =>
              [0, 1, 2].map((intr) => {
                const items = grid[`${inf}-${intr}`] || []
                const isManage = inf === 2 && intr === 2
                const isMonitor = inf === 0 && intr === 0
                return (
                  <div
                    key={`${inf}-${intr}`}
                    className={`border rounded p-1 ${
                      isManage ? 'bg-danger-subtle' : isMonitor ? 'bg-light' : 'bg-warning-subtle bg-opacity-25'
                    }`}
                    style={{ minHeight: 70 }}
                  >
                    {items.map((s) => (
                      <Badge
                        key={s.id}
                        bg="primary"
                        className="d-block text-truncate mb-1"
                        style={{ fontSize: 9 }}
                      >
                        {s.display_name || s.external_name || s.employee_name}
                      </Badge>
                    ))}
                  </div>
                )
              })
            )}
          </div>
          <div className="text-center text-muted mt-1" style={{ fontSize: 10 }}>Interest →</div>
        </div>
      </div>
    </div>
  )
}

export default PowerInterestGrid
