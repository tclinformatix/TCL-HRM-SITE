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
        className="p-2 rounded bg-light border font-monospace text-body"
        style={{ fontSize: '11.5px', maxHeight: '140px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}
      >
        {JSON.stringify(val, null, 2)}
      </div>
    )
  }

  const strVal = String(val).trim()

  // Check if string looks like python dict or json
  if ((strVal.startsWith('{') && strVal.endsWith('}')) || (strVal.startsWith('[') && strVal.endsWith(']'))) {
    try {
      const jsonCandidate = strVal.replace(/'/g, '"')
      const parsed = JSON.parse(jsonCandidate)
      return (
        <div
          className="p-2 rounded bg-light border font-monospace text-body"
          style={{ fontSize: '11.5px', maxHeight: '140px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}
        >
          {JSON.stringify(parsed, null, 2)}
        </div>
      )
    } catch {
      // Fallback
    }
  }

  return strVal
}

const ChangesTable = ({ changes }) => {
  if (!changes?.length) {
    return (
      <div className="d-flex align-items-center gap-2 p-2.5 rounded bg-light border">
        <IconifyIcon icon="solar:info-circle-outline" className="text-muted fs-15" />
        <span className="text-muted fs-12">No field-level changes recorded.</span>
      </div>
    )
  }

  return (
    <div className="table-responsive rounded border bg-card">
      <table className="table table-sm table-hover align-middle mb-0" style={{ fontSize: '12.5px' }}>
        <thead className="table-light">
          <tr>
            <th className="py-2 ps-3 text-muted text-uppercase fs-11 fw-semibold border-bottom" style={{ width: '28%' }}>
              Field Name
            </th>
            <th className="py-2 px-3 text-muted text-uppercase fs-11 fw-semibold border-bottom" style={{ width: '36%' }}>
              Previous Value
            </th>
            <th className="py-2 pe-3 ps-2 text-muted text-uppercase fs-11 fw-semibold border-bottom" style={{ width: '36%' }}>
              New Value
            </th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change, idx) => {
            const oldValFormatted = formatValueDisplay(change.old_value)
            const newValFormatted = formatValueDisplay(change.new_value)
            const fieldName = change.field_name || change.field || 'Field'

            const isOldEmpty = oldValFormatted === null || oldValFormatted === 'N/A' || oldValFormatted === ''
            const isNewEmpty = newValFormatted === null || newValFormatted === 'N/A' || newValFormatted === ''

            return (
              <tr key={idx}>
                {/* Field Name */}
                <td className="py-2 ps-3 pe-2 align-middle">
                  <span className="fw-medium text-body">{fieldName}</span>
                </td>

                {/* Previous Value */}
                <td className="py-2 px-3 align-middle">
                  {isOldEmpty ? (
                    <span className="text-muted fs-12">—</span>
                  ) : typeof oldValFormatted === 'object' ? (
                    oldValFormatted
                  ) : (
                    <span className="text-secondary text-break">{oldValFormatted}</span>
                  )}
                </td>

                {/* New Value */}
                <td className="py-2 pe-3 ps-2 align-middle">
                  {isNewEmpty ? (
                    <span className="text-muted fs-12">—</span>
                  ) : typeof newValFormatted === 'object' ? (
                    newValFormatted
                  ) : (
                    <span className="fw-medium text-body text-break">{newValFormatted}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default ChangesTable