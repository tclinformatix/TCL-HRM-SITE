import React, { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const PowerInterestGrid = ({ rows = [] }) => {
  // Power & Interest Matrix grid calculation
  const grid = useMemo(() => {
    const order = {
 high: 2,
medium: 1,
low: 0 
}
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
        subtitle: 'Key players: Focus efforts & update frequently',
        bg: 'linear-gradient(135deg, rgba(239, 68, 68, 0.05) 0%, rgba(239, 68, 68, 0.01) 100%)',
        border: 'rgba(239, 68, 68, 0.15)',
        color: '#e11d48', // rose-600
        badgeBg: 'rgba(255, 228, 230, 0.8)', // rose-100
        avatarBg: 'linear-gradient(135deg, #ffe4e6 0%, #fecaca 100%)',
        avatarText: '#9f1239',
        icon: 'solar:fire-bold-duotone',
        emptyText: 'No critical key players',
        activeBorder: 'rgba(225, 29, 72, 0.4)'
      }
    }
    // High-Low: Keep Satisfied
    if (inf === 2 && intr === 0) {
      return {
        strategy: 'Keep Satisfied',
        subtitle: 'Meet their needs & avoid information overload',
        bg: 'linear-gradient(135deg, rgba(245, 158, 11, 0.05) 0%, rgba(245, 158, 11, 0.01) 100%)',
        border: 'rgba(245, 158, 11, 0.15)',
        color: '#d97706', // amber-600
        badgeBg: 'rgba(254, 243, 199, 0.8)', // amber-100
        avatarBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
        avatarText: '#78350f',
        icon: 'solar:crown-bold-duotone',
        emptyText: 'No high-influence stakeholders',
        activeBorder: 'rgba(245, 158, 11, 0.4)'
      }
    }
    // Low-High: Keep Informed
    if (inf === 0 && intr === 2) {
      return {
        strategy: 'Keep Informed',
        subtitle: 'Consult & show consideration; keep updated',
        bg: 'linear-gradient(135deg, rgba(14, 165, 233, 0.05) 0%, rgba(14, 165, 233, 0.01) 100%)',
        border: 'rgba(14, 165, 233, 0.15)',
        color: '#0284c7', // sky-600
        badgeBg: 'rgba(224, 242, 254, 0.8)', // sky-100
        avatarBg: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
        avatarText: '#0369a1',
        icon: 'solar:bell-bing-bold-duotone',
        emptyText: 'No high-interest stakeholders',
        activeBorder: 'rgba(14, 165, 233, 0.4)'
      }
    }
    // Low-Low: Monitor
    if (inf === 0 && intr === 0) {
      return {
        strategy: 'Monitor',
        subtitle: 'Minimal effort; monitor periodically',
        bg: 'linear-gradient(135deg, rgba(100, 116, 139, 0.05) 0%, rgba(100, 116, 139, 0.01) 100%)',
        border: 'rgba(100, 116, 139, 0.15)',
        color: '#475569', // slate-600
        badgeBg: 'rgba(241, 245, 249, 0.8)', // slate-100
        avatarBg: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
        avatarText: '#334155',
        icon: 'solar:eye-scan-bold-duotone',
        emptyText: 'No low-priority stakeholders',
        activeBorder: 'rgba(100, 116, 139, 0.4)'
      }
    }
    // Neutral middle / other cells
    return {
      strategy: '',
      subtitle: '',
      bg: 'linear-gradient(135deg, rgba(248, 250, 252, 0.6) 0%, rgba(241, 245, 249, 0.3) 100%)',
      border: 'rgba(226, 232, 240, 0.8)',
      color: '#64748b',
      badgeBg: 'transparent',
      avatarBg: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)',
      avatarText: '#4b5563',
      icon: null,
      emptyText: '',
      activeBorder: 'rgba(203, 213, 225, 0.5)'
    }
  }

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  return (
    <div className="card h-100 border p-4 shadow-sm bg-white rounded-4">
      <style>{`
        .grid-cell {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          border-radius: 12px;
          position: relative;
        }
        .grid-cell:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 24px -10px rgba(0, 0, 0, 0.08), 0 4px 8px -2px rgba(0, 0, 0, 0.03);
          border-color: var(--active-border) !important;
        }
        .dot-grid {
          background-image: radial-gradient(rgba(148, 163, 184, 0.08) 1.2px, transparent 1.2px);
          background-size: 14px 14px;
        }
        .stakeholder-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 8px 12px;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02), 0 1px 2px rgba(0, 0, 0, 0.03);
          display: flex;
          align-items: center;
          gap: 10px;
          max-width: 220px;
          flex: 1 1 180px;
          position: relative;
          cursor: default;
        }
        .stakeholder-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 18px -4px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04);
          border-color: var(--hover-border) !important;
        }
        .avatar-gradient {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          font-size: 10px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.8);
        }
        .sentiment-glow {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          position: absolute;
          top: 8px;
          right: 8px;
        }
        .sentiment-glow.positive {
          background-color: #10b981;
          box-shadow: 0 0 6px #34d399;
        }
        .sentiment-glow.negative {
          background-color: #ef4444;
          box-shadow: 0 0 6px #f87171;
        }
        .sentiment-glow.neutral {
          background-color: #94a3b8;
        }
        .cell-description {
          font-size: 9px;
          font-weight: 500;
          color: #64748b;
          margin-top: 2px;
          opacity: 0.8;
        }
      `}</style>

      <div className="d-flex align-items-center justify-content-between mb-4 border-bottom pb-3">
        <div className="d-flex align-items-center gap-2.5">
          <div className="p-2 rounded-3 d-flex align-items-center justify-content-center" style={{ background: 'rgba(99, 102, 241, 0.08)' }}>
            <IconifyIcon icon="solar:tuning-square-2-bold-duotone" className="text-primary" style={{ fontSize: '20px' }} />
          </div>
          <div>
            <h6 className="fw-bold mb-0" style={{
 color: '#0f172a',
fontSize: '15px',
letterSpacing: '-0.2px' 
}}>
              Power / Interest Matrix
            </h6>
            <span className="text-muted" style={{ fontSize: '11.5px' }}>Stakeholder classification & engagement strategy</span>
          </div>
        </div>
        <span className="badge bg-light text-secondary border px-2.5 py-1.5 rounded-pill fw-semibold" style={{ fontSize: '11px' }}>
          {rows.length} Stakeholders Registered
        </span>
      </div>

      <div className="d-flex">
        {/* Y-Axis Label: Influence */}
        <div
          className="d-flex align-items-center justify-content-center text-muted fw-bold gap-2 select-none"
          style={{
            fontSize: '10px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
            paddingRight: '16px',
            borderRight: '1.5px solid #f1f5f9',
            marginRight: '12px',
            color: '#64748b'
          }}
        >
          <span className="text-secondary" style={{ fontWeight: 700 }}>Influence</span>
          <IconifyIcon icon="solar:arrow-up-linear" className="text-muted" style={{ fontSize: '14px' }} />
        </div>

        <div className="flex-grow-1">
          {/* Grid representation using CSS grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr 1fr 1fr',
              gap: '16px',
              alignItems: 'stretch'
            }}
          >
            {[2, 1, 0].map((inf) => (
              <React.Fragment key={`row-${inf}`}>
                {/* Y-Axis Row Headers */}
                <div
                  className="d-flex align-items-center justify-content-end pe-3 text-muted fw-semibold select-none"
                  style={{
 fontSize: '11px',
width: '60px',
letterSpacing: '0.3px',
color: '#64748b' 
}}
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
                      className="grid-cell p-3 border dot-grid d-flex flex-column justify-content-start gap-3"
                      style={{
                        background: config.bg,
                        borderColor: config.border,
                        minHeight: '145px',
                        '--active-border': config.activeBorder
                      }}
                    >
                      {/* Strategy Header */}
                      {config.strategy && (
                        <div className="d-flex flex-column">
                          <span
                            className="fw-bold text-uppercase select-none px-2 py-0.5 rounded d-inline-block align-self-start"
                            style={{
                              fontSize: '8.5px',
                              letterSpacing: '0.6px',
                              color: config.color,
                              backgroundColor: config.badgeBg,
                              zIndex: 1
                            }}
                          >
                            {config.strategy}
                          </span>
                          <span className="cell-description select-none">{config.subtitle}</span>
                        </div>
                      )}

                      {/* Content Area */}
                      {hasItems ? (
                        <div className="d-flex flex-wrap gap-2.5" style={{ width: '100%' }}>
                          {items.map((s) => {
                            const displayName = s.display_name || s.external_name || s.employee_name || ''
                            const initialText = getInitials(displayName)
                            const roleDisplay = s.role ? s.role.replace(/_/g, ' ') : ''

                            return (
                              <div
                                key={s.id}
                                className="stakeholder-card"
                                style={{
                                  '--hover-border': config.color,
                                  borderLeft: `3.5px solid ${config.color}`
                                }}
                                title={`Name: ${displayName}\nRole: ${roleDisplay || 'N/A'}\nKind: ${s.stakeholder_kind || 'N/A'}\nSentiment: ${s.sentiment || 'N/A'}`}
                              >
                                {/* Circle Initials Avatar */}
                                <div
                                  className="avatar-gradient"
                                  style={{
                                    background: config.avatarBg,
                                    color: config.avatarText
                                  }}
                                >
                                  {initialText}
                                </div>
                                <div className="d-flex flex-column text-truncate" style={{ flexGrow: 1 }}>
                                  <span className="text-truncate fw-semibold" style={{
 fontSize: '11px',
color: '#1e293b' 
}}>
                                    {displayName}
                                  </span>
                                  {roleDisplay && (
                                    <span className="text-truncate text-muted text-capitalize" style={{
 fontSize: '9px',
marginTop: '1px' 
}}>
                                      {roleDisplay}
                                    </span>
                                  )}
                                </div>
                                {s.sentiment && (
                                  <div className={`sentiment-glow ${s.sentiment.toLowerCase()}`} />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        // Empty states
                        (config.strategy ? (
                          <div
                            className="d-flex flex-column align-items-center justify-content-center flex-grow-1 text-center py-3 px-2 rounded-3 select-none"
                            style={{
                              border: '1.5px dashed rgba(148, 163, 184, 0.2)',
                              background: 'rgba(255, 255, 255, 0.4)',
                              minHeight: '80px'
                            }}
                          >
                            <IconifyIcon
                              icon={config.icon || "solar:users-group-two-round-broken"}
                              style={{
 fontSize: '20px',
color: config.color,
opacity: 0.5 
}}
                              className="mb-1.5"
                            />
                            <span style={{
 fontSize: '10px',
color: '#94a3b8',
fontWeight: 500 
}}>
                              {config.emptyText || 'No stakeholders'}
                            </span>
                          </div>
                        ) : (
                          // Neutral cells placeholder
                          <div className="d-flex align-items-center justify-content-center flex-grow-1 text-muted opacity-25 select-none py-4">
                            <IconifyIcon icon="solar:add-circle-linear" style={{ fontSize: '14px' }} />
                          </div>
                        ))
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
                className="text-center text-muted fw-semibold pt-2 select-none"
                style={{
 fontSize: '11px',
letterSpacing: '0.3px',
color: '#64748b' 
}}
              >
                {interestLabels[intr]}
              </div>
            ))}
          </div>

          {/* X-Axis Label: Interest */}
          <div
            className="text-center text-muted fw-bold mt-4 d-flex justify-content-center align-items-center gap-2 select-none pt-3"
            style={{
              fontSize: '10px',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              borderTop: '1.5px solid #f1f5f9',
              marginTop: '16px',
              color: '#64748b'
            }}
          >
            <span className="text-secondary" style={{ fontWeight: 700 }}>Interest</span>
            <IconifyIcon icon="solar:arrow-right-linear" className="text-muted" style={{ fontSize: '14px' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default PowerInterestGrid
