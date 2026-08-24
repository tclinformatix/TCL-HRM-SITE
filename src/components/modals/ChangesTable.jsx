import React from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const formatValueDisplay = (val) => {
  if (val === null || val === undefined || val === '') {
    return null
  }

  // Handle object or JSON string
  if (typeof val === 'object') {
    return (
      <div className="hm-json-block font-monospace">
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
        <div className="hm-json-block font-monospace">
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
      <div className="hm-no-changes-box d-flex align-items-center gap-2 p-3 rounded-3">
        <IconifyIcon icon="solar:info-circle-bold" className="text-muted fs-16" />
        <span className="text-muted small">No field-level changes recorded.</span>
      </div>
    )
  }

  return (
    <div className="hm-changes-table-container rounded-3 overflow-hidden">
      <div className="table-responsive m-0">
        <table className="table align-middle mb-0" style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr className="hm-table-header-row">
              <th className="py-2.5 ps-3 hm-col-field" style={{ width: '28%' }}>
                <div className="d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:tag-bold" className="hm-col-icon-field" />
                  <span>Field Name</span>
                </div>
              </th>
              <th className="py-2.5 px-3 hm-col-prev" style={{ width: '36%' }}>
                <div className="d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:history-bold" className="hm-col-icon-prev" />
                  <span>Previous Value</span>
                </div>
              </th>
              <th className="py-2.5 pe-3 ps-2 hm-col-new" style={{ width: '36%' }}>
                <div className="d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:check-circle-bold" className="hm-col-icon-new" />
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
                <tr key={idx} className="hm-change-row">
                  {/* Field Name */}
                  <td className="py-2.5 ps-3 pe-2 align-middle">
                    <div className="d-flex align-items-center gap-2">
                      <span className="hm-field-dot" />
                      <span className="hm-field-name text-wrap">
                        {fieldName}
                      </span>
                    </div>
                  </td>

                  {/* Previous Value */}
                  <td className="py-2.5 px-3 align-middle">
                    {isOldEmpty ? (
                      <span className="hm-val-na">
                        <IconifyIcon icon="solar:minus-circle-bold" style={{ fontSize: 11 }} />
                        <span>N/A</span>
                      </span>
                    ) : (
                      <div className="hm-val-old">
                        <IconifyIcon icon="solar:minus-circle-bold" className="hm-val-icon-old" />
                        <span className="text-wrap">{oldValFormatted}</span>
                      </div>
                    )}
                  </td>

                  {/* New Value */}
                  <td className="py-2.5 pe-3 ps-2 align-middle">
                    {isNewEmpty ? (
                      <span className="text-muted small fs-12 ps-1">—</span>
                    ) : (
                      <div className="hm-val-new">
                        <IconifyIcon icon="solar:add-circle-bold" className="hm-val-icon-new" />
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