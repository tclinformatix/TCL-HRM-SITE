import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const formatValueDisplay = (val) => {
  if (val === null || val === undefined || val === '') {
    return null
  }

  // Handle object or JSON string
  if (typeof val === 'object') {
    return (
      <div
        className="font-monospace small p-2 rounded-2"
        style={{
          background: 'rgba(0, 0, 0, 0.03)',
          border: '1px solid rgba(0, 0, 0, 0.06)',
          fontSize: '11.5px',
          lineHeight: '1.4',
          maxHeight: '120px',
          overflowY: 'auto',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {JSON.stringify(val, null, 2)}
      </div>
    )
  }

  const strVal = String(val).trim()

  // Check if string looks like python dict or json: e.g. {'key': 'value'} or {"key": "value"}
  if ((strVal.startsWith('{') && strVal.endsWith('}')) || (strVal.startsWith('[') && strVal.endsWith(']'))) {
    try {
      // replace single quotes with double quotes for valid JSON attempt if needed
      const jsonCandidate = strVal.replace(/'/g, '"')
      const parsed = JSON.parse(jsonCandidate)
      return (
        <div
          className="font-monospace small p-2 rounded-2"
          style={{
            background: 'rgba(0, 0, 0, 0.03)',
            border: '1px solid rgba(0, 0, 0, 0.06)',
            fontSize: '11.5px',
            lineHeight: '1.4',
            maxHeight: '120px',
            overflowY: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {JSON.stringify(parsed, null, 2)}
        </div>
      )
    } catch {
      // Fallback if not valid JSON
    }
  }

  return strVal
}

const ChangesTable = ({ changes }) => {
  if (!changes?.length) {
    return (
      <div
        className="d-flex align-items-center gap-2 p-3 rounded-3"
        style={{ background: 'rgba(109, 68, 214, 0.03)', border: '1px dashed rgba(109, 68, 214, 0.15)' }}
      >
        <IconifyIcon icon="solar:info-circle-bold" className="text-muted fs-16" />
        <span className="text-muted small">No field-level changes recorded.</span>
      </div>
    )
  }

  return (
    <div
      className="hm-changes-table-container rounded-3 overflow-hidden"
      style={{
        border: '1px solid var(--bs-border-color, #e2e8f0)',
        background: 'var(--bs-card-bg, #ffffff)',
        boxShadow: '0 1px 4px rgba(0, 0, 0, 0.02)',
      }}
    >
      <div className="table-responsive m-0">
        <table className="table align-middle mb-0" style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr
              style={{
                background: 'linear-gradient(180deg, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.9) 100%)',
                borderBottom: '1px solid var(--bs-border-color, #e2e8f0)',
              }}
            >
              <th
                className="py-2.5 ps-3"
                style={{
                  width: '28%',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--bs-secondary-color, #64748b)',
                }}
              >
                <div className="d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:tag-bold" style={{ fontSize: 13, color: '#6d44d6' }} />
                  <span>Field Name</span>
                </div>
              </th>
              <th
                className="py-2.5 px-3"
                style={{
                  width: '36%',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--bs-secondary-color, #64748b)',
                }}
              >
                <div className="d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:history-bold" style={{ fontSize: 13, color: '#ef4444' }} />
                  <span>Previous Value</span>
                </div>
              </th>
              <th
                className="py-2.5 pe-3 ps-2"
                style={{
                  width: '36%',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--bs-secondary-color, #64748b)',
                }}
              >
                <div className="d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:check-circle-bold" style={{ fontSize: 13, color: '#10b981' }} />
                  <span>New Value</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {changes.map((change, idx) => {
              const oldValFormatted = formatValueDisplay(change.old_value)
              const newValFormatted = formatValueDisplay(change.new_value)
              const fieldName = change.field_name || change.field || 'Field'

              const isOldEmpty = oldValFormatted === null || oldValFormatted === 'N/A'
              const isNewEmpty = newValFormatted === null || newValFormatted === 'N/A'

              return (
                <tr
                  key={idx}
                  style={{
                    borderBottom: idx === changes.length - 1 ? 'none' : '1px solid rgba(226, 232, 240, 0.6)',
                    transition: 'background-color 0.15s ease',
                  }}
                  className="hm-change-row"
                >
                  {/* Field Name */}
                  <td className="py-2.5 ps-3 pe-2 align-middle">
                    <div className="d-flex align-items-center gap-2">
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #8b67e8, #6d44d6)',
                          flexShrink: 0,
                        }}
                      />
                      <span className="fw-semibold text-body fs-13 text-wrap" style={{ wordBreak: 'break-word' }}>
                        {fieldName}
                      </span>
                    </div>
                  </td>

                  {/* Previous Value */}
                  <td className="py-2.5 px-3 align-middle">
                    {isOldEmpty ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 9px',
                          borderRadius: 6,
                          background: 'rgba(239, 68, 68, 0.05)',
                          border: '1px solid rgba(239, 68, 68, 0.12)',
                          color: '#ef4444',
                          fontSize: '11.5px',
                          fontWeight: 500,
                          opacity: 0.85,
                        }}
                      >
                        <IconifyIcon icon="solar:minus-circle-bold" style={{ fontSize: 11 }} />
                        <span>N/A</span>
                      </span>
                    ) : (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 10px',
                          borderRadius: 7,
                          background: 'rgba(239, 68, 68, 0.06)',
                          border: '1px solid rgba(239, 68, 68, 0.16)',
                          color: '#dc2626',
                          fontSize: '12.5px',
                          fontWeight: 500,
                          wordBreak: 'break-word',
                          maxWidth: '100%',
                        }}
                      >
                        <IconifyIcon icon="solar:minus-circle-bold" style={{ fontSize: 13, flexShrink: 0, marginTop: 1 }} />
                        <span className="text-wrap">{oldValFormatted}</span>
                      </div>
                    )}
                  </td>

                  {/* New Value */}
                  <td className="py-2.5 pe-3 ps-2 align-middle">
                    {isNewEmpty ? (
                      <span className="text-muted small fs-12 ps-1">—</span>
                    ) : (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '4px 11px',
                          borderRadius: 7,
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(16, 185, 129, 0.04) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.20)',
                          color: '#059669',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          wordBreak: 'break-word',
                          maxWidth: '100%',
                        }}
                      >
                        <IconifyIcon icon="solar:add-circle-bold" style={{ fontSize: 13, flexShrink: 0, color: '#10b981', marginTop: 1 }} />
                        <span className="text-wrap">{newValFormatted}</span>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ChangesTable