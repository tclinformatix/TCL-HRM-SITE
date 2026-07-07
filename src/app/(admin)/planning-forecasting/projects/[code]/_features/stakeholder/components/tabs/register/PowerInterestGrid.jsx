import React, { useMemo } from 'react'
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

  const influenceLabels = {
    2: 'High',
    1: 'Medium',
    0: 'Low'
  }

  const interestLabels = {
    0: 'Low',
    1: 'Medium',
    2: 'High'
  }

  const getCellConfig = (inf, intr) => {
    // High-High: Manage Closely
    if (inf === 2 && intr === 2) {
      return {
        strategy: 'Manage Closely',
        bg: 'rgba(239, 68, 68, 0.02)', // very soft red
        border: '#fee2e2',
        color: '#dc2626',
        avatarBg: '#fecaca',
        avatarText: '#991b1b'
      }
    }
    // High-Low: Keep Satisfied
    if (inf === 2 && intr === 0) {
      return {
        strategy: 'Keep Satisfied',
        bg: 'rgba(245, 158, 11, 0.02)', // very soft amber
        border: '#fef3c7',
        color: '#d97706',
        avatarBg: '#fde68a',
        avatarText: '#92400e'
      }
    }
    // Low-High: Keep Informed
    if (inf === 0 && intr === 2) {
      return {
        strategy: 'Keep Informed',
        bg: 'rgba(14, 165, 233, 0.02)', // very soft sky
        border: '#e0f2fe',
        color: '#0284c7',
        avatarBg: '#bae6fd',
        avatarText: '#075985'
      }
    }
    // Low-Low: Monitor
    if (inf === 0 && intr === 0) {
      return {
        strategy: 'Monitor',
        bg: 'rgba(100, 116, 139, 0.02)', // very soft slate
        border: '#f1f5f9',
        color: '#475569',
        avatarBg: '#e2e8f0',
        avatarText: '#334155'
      }
    }
    // Neutral middle / other cells
    return {
      strategy: '',
      bg: '#fafafa',
      border: '#f8fafc',
      color: '#64748b',
      avatarBg: '#e5e7eb',
      avatarText: '#4b5563'
    }
  }

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  return (
    <div className="card h-100 border p-3 shadow-sm bg-white rounded-3">
      <div className="d-flex align-items-center justify-content-between mb-4 border-bottom pb-2">
        <h6 className="fw-semibold d-flex align-items-center gap-2 mb-0" style={{ color: '#1e293b', fontSize: '14px' }}>
          <IconifyIcon icon="solar:widget-5-broken" className="text-primary" style={{ fontSize: '18px' }} />
          Power / Interest Grid
        </h6>
        <span className="badge bg-light text-secondary border fw-medium" style={{ fontSize: '10px' }}>
          {rows.length} Stakeholders
        </span>
      </div>

      <div className="d-flex">
        {/* Y-Axis Label: Influence */}
        <div
          className="d-flex align-items-center justify-content-center text-muted fw-bold gap-1 select-none"
          style={{
            fontSize: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
            paddingRight: '8px'
          }}
        >
          <span>Influence</span>
          <IconifyIcon icon="solar:arrow-up-linear" className="text-muted" style={{ fontSize: '12px' }} />
        </div>

        <div className="flex-grow-1">
          {/* 4x4 Grid representation using CSS grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr 1fr 1fr',
              gap: '6px',
              alignItems: 'stretch'
            }}
          >
            {[2, 1, 0].map((inf) => (
              <React.Fragment key={`row-${inf}`}>
                {/* Y-Axis Row Headers */}
                <div
                  className="d-flex align-items-center justify-content-end pe-2 text-muted fw-semibold select-none"
                  style={{ fontSize: '11px', width: '50px' }}
                >
                  {influenceLabels[inf]}
                </div>

                {/* Grid Cells */}
                {[0, 1, 2].map((intr) => {
                  const items = grid[`${inf}-${intr}`] || []
                  const config = getCellConfig(inf, intr)
                  const hasItems = items.length > 0

                  return (
                    <div
                      key={`${inf}-${intr}`}
                      className="rounded p-2 position-relative d-flex flex-column justify-content-between"
                      style={{
                        backgroundColor: config.bg,
                        border: '1px solid #e2e8f0',
                        minHeight: '85px',
                        transition: 'all 0.15s ease-in-out'
                      }}
                    >
                      {/* Strategy Label */}
                      {config.strategy && (
                        <span
                          className="fw-bold text-uppercase select-none"
                          style={{
                            fontSize: '8px',
                            letterSpacing: '0.4px',
                            color: config.color,
                            opacity: hasItems ? 0.5 : 0.8,
                            position: hasItems ? 'absolute' : 'static',
                            top: hasItems ? '4px' : 'auto',
                            right: hasItems ? '6px' : 'auto',
                            textAlign: hasItems ? 'right' : 'center',
                            width: hasItems ? 'auto' : '100%',
                            pointerEvents: 'none'
                          }}
                        >
                          {config.strategy}
                        </span>
                      )}

                      {/* Content Area */}
                      {hasItems ? (
                        <div className={config.strategy ? 'mt-3' : 'mt-0'} style={{ width: '100%' }}>
                          {items.map((s) => {
                            const displayName = s.display_name || s.external_name || s.employee_name || ''
                            return (
                              <div
                                key={s.id}
                                className="d-flex align-items-center gap-2 bg-white border rounded px-2 py-1.5 mb-1 shadow-sm text-truncate"
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 500,
                                  color: '#334155',
                                  cursor: 'default',
                                  borderLeft: `3px solid ${config.color}`
                                }}
                                title={displayName}
                              >
                                {/* Circle Initials Avatar */}
                                <div
                                  style={{
                                    width: '20px',
                                    height: '20px',
                                    borderRadius: '50%',
                                    fontSize: '9px',
                                    fontWeight: '700',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: config.avatarBg,
                                    color: config.avatarText,
                                    flexShrink: 0
                                  }}
                                >
                                  {getInitials(displayName)}
                                </div>
                                <span className="text-truncate flex-grow-1">{displayName}</span>
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        // Centered dot placeholder for non-corner empty cells
                        !config.strategy && (
                          <div className="d-flex align-items-center justify-content-center flex-grow-1 text-muted opacity-25 select-none" style={{ fontSize: '14px' }}>
                            •
                          </div>
                        )
                      )}
                    </div>
                  )
                })}
              </React.Fragment>
            ))}

            {/* Bottom Row: X-Axis Columns Headers */}
            <div /> {/* Empty top-left cell spacer */}
            {[0, 1, 2].map((intr) => (
              <div
                key={`col-label-${intr}`}
                className="text-center text-muted fw-semibold pt-1 select-none"
                style={{ fontSize: '11px' }}
              >
                {interestLabels[intr]}
              </div>
            ))}
          </div>

          {/* X-Axis Label: Interest */}
          <div
            className="text-center text-muted fw-bold mt-2 d-flex justify-content-center align-items-center gap-1 select-none"
            style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}
          >
            <span>Interest</span>
            <IconifyIcon icon="solar:arrow-right-linear" className="text-muted" style={{ fontSize: '12px' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default PowerInterestGrid
