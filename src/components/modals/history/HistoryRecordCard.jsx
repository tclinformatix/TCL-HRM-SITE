import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import ChangesTable from '../ChangesTable'

const getActionBadgeVariant = (action) => {
  switch (action?.toUpperCase()) {
    case 'CREATE':
      return 'success'
    case 'UPDATE':
      return 'primary'
    case 'DELETE':
      return 'danger'
    default:
      return 'secondary'
  }
}

const getActionIcon = (action) => {
  switch (action?.toUpperCase()) {
    case 'CREATE':
      return 'solar:add-circle-bold'
    case 'UPDATE':
      return 'solar:pen-2-bold'
    case 'DELETE':
      return 'solar:trash-bin-minimalistic-bold'
    default:
      return 'solar:history-bold'
  }
}

const HistoryRecordCard = ({ record }) => {
  const variant = getActionBadgeVariant(record.action)

  return (
    <div className="p-3 rounded bg-white shadow-sm position-relative">
      {/* Header row: Action + Summary + Timestamp */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
          <Badge
            bg={variant}
            className="d-inline-flex align-items-center gap-1 px-2 py-1 fs-12 fw-semibold text-uppercase">
            <IconifyIcon icon={getActionIcon(record.action)} style={{ fontSize: '0.85rem' }} />
            {record.action_display || record.action}
          </Badge>
          <span className="fw-bold text-dark fs-14 text-truncate me-auto">
            {record.summary || record.object_display}
          </span>
        </div>
        <small className="text-muted d-inline-flex align-items-center gap-1 bg-light px-2 py-1 rounded border fs-12">
          <IconifyIcon icon="solar:clock-circle-bold" className="text-secondary" />
          {formatTime(record.time)}
        </small>
      </div>

      {/* Performer & Metadata tags row */}
      <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
        <span className="badge bg-light text-dark border fw-normal py-1 px-2 d-inline-flex align-items-center gap-1 fs-12">
          <IconifyIcon icon="solar:user-bold" className="text-primary" />
          <span className="text-muted">By:</span> <strong>{record.performed_by}</strong>
        </span>
        {record.user_type && (
          <span className="badge bg-light text-dark border fw-normal py-1 px-2 d-inline-flex align-items-center gap-1 fs-12">
            <IconifyIcon icon="solar:shield-user-bold" className="text-info" />
            <span className="text-muted">Type:</span> <strong>{record.user_type}</strong>
          </span>
        )}
        {record.ip_address && (
          <span className="badge bg-light text-dark border fw-normal py-1 px-2 d-inline-flex align-items-center gap-1 fs-12">
            <IconifyIcon icon="solar:global-bold" className="text-secondary" />
            <span className="text-muted">IP:</span> <strong>{record.ip_address}</strong>
          </span>
        )}
      </div>

      {/* Changes Table if any */}
      {record.changes_made && record.changes_made.length > 0 && (
        <div className="mt-3 pt-2 border-top">
          <div className="small text-muted fw-semibold mb-2 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:pen-new-square-bold" className="text-primary" />
            Field Changes ({record.changes_made.length}):
          </div>
          <ChangesTable changes={record.changes_made} />
        </div>
      )}
    </div>
  )
}

export default HistoryRecordCard
