import { Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ChangesTable = ({ changes }) => {
  if (!changes?.length) {
    return <p className="text-muted small mb-0 ps-2">No field-level changes recorded.</p>
  }

  return (
    <div className="table-responsive rounded border">
      <Table size="sm" className="mb-0 align-middle small">
        <thead className="table-light text-secondary">
          <tr>
            <th className="py-2 ps-3" style={{ width: '30%' }}>
              Field Name
            </th>
            <th className="py-2" style={{ width: '35%' }}>
              Previous Value
            </th>
            <th className="py-2 pe-3" style={{ width: '35%' }}>
              New Value
            </th>
          </tr>
        </thead>
        <tbody>
          {changes.map((change, idx) => (
            <tr key={idx}>
              <td className="fw-semibold text-dark text-nowrap py-2 ps-3">
                {change.field_name || change.field}
              </td>
              <td className="py-2">
                {change.old_value !== null && change.old_value !== undefined && change.old_value !== '' ? (
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle fw-normal text-wrap text-break text-start py-1 px-2">
                    <IconifyIcon icon="solar:minus-circle-bold" className="me-1" />
                    {change.old_value}
                  </span>
                ) : (
                  <em className="text-muted small">—</em>
                )}
              </td>
              <td className="py-2 pe-3">
                {change.new_value !== null && change.new_value !== undefined && change.new_value !== '' ? (
                  <span className="badge bg-success-subtle text-success border border-success-subtle fw-normal text-wrap text-break text-start py-1 px-2">
                    <IconifyIcon icon="solar:add-circle-bold" className="me-1" />
                    {change.new_value}
                  </span>
                ) : (
                  <em className="text-muted small">—</em>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  )
}

export default ChangesTable