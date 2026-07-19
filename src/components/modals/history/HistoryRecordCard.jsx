import { useState } from 'react'
import { Badge, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import ChangesTable from '../ChangesTable'

const ACTION_CONFIG = {
  CREATE: {
    variant: 'success',
    subtleBg: 'bg-success-subtle',
    textColor: 'text-success',
    borderColor: 'border-success-subtle',
    icon: 'solar:add-circle-bold',
    label: 'Created',
  },
  UPDATE: {
    variant: 'primary',
    subtleBg: 'bg-primary-subtle',
    textColor: 'text-primary',
    borderColor: 'border-primary-subtle',
    icon: 'solar:pen-2-bold',
    label: 'Updated',
  },
  DELETE: {
    variant: 'danger',
    subtleBg: 'bg-danger-subtle',
    textColor: 'text-danger',
    borderColor: 'border-danger-subtle',
    icon: 'solar:trash-bin-minimalistic-bold',
    label: 'Deleted',
  },
}

const getActionConfig = (action) =>
  ACTION_CONFIG[action?.toUpperCase()] || {
    variant: 'secondary',
    subtleBg: 'bg-secondary-subtle',
    textColor: 'text-secondary',
    borderColor: 'border-secondary-subtle',
    icon: 'solar:history-bold',
    label: action || 'Action',
  }

const HistoryRecordCard = ({ record }) => {
  const [showChanges, setShowChanges] = useState(true)
  const config = getActionConfig(record.action)
  const hasChanges = record.changes_made && record.changes_made.length > 0

  return (
    <div className="position-relative ps-4 py-2 border-start border-2 border-light-subtle">
      {/* Timeline Node Icon Indicator */}
      <div
        className={`position-absolute start-0 top-0 translate-middle-x rounded-circle d-flex align-items-center justify-content-center shadow-sm ${config.subtleBg} ${config.textColor} border ${config.borderColor}`}
        style={{
 width: 26,
height: 26,
marginTop: 14,
zIndex: 2 
}}>
        <IconifyIcon icon={config.icon} style={{ fontSize: '0.85rem' }} />
      </div>

      {/* Main Content Card Container */}
      <div className="card border-0 shadow-sm rounded-3 p-3 bg-white transition-all hover-shadow">
        {/* Header Row: Action Badge + Main Summary + Time */}
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
            <Badge
              bg={config.variant}
              className="d-inline-flex align-items-center gap-1 px-2.5 py-1 fs-12 fw-bold text-uppercase rounded-2">
              <IconifyIcon icon={config.icon} className="fs-13" />
              {record.action_display || config.label}
            </Badge>
            <span className="fw-bold text-dark fs-14 me-auto line-clamp-1">
              {record.summary || record.object_display}
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            {hasChanges && (
              <Badge
                bg="light"
                text="dark"
                className="border text-muted font-normal cursor-pointer py-1 px-2 fs-11"
                onClick={() => setShowChanges(!showChanges)}>
                <IconifyIcon icon="solar:pen-new-square-bold" className="me-1 text-primary" />
                {record.changes_made.length} field change{record.changes_made.length > 1 ? 's' : ''}
                <IconifyIcon
                  icon={showChanges ? 'solar:alt-arrow-up-bold' : 'solar:alt-arrow-down-bold'}
                  className="ms-1"
                />
              </Badge>
            )}

            <small className="text-muted d-inline-flex align-items-center gap-1 bg-light px-2 py-1 rounded border fs-12 text-nowrap">
              <IconifyIcon icon="solar:clock-circle-bold" className="text-secondary" />
              {formatTime(record.time)}
            </small>
          </div>
        </div>

        {/* Performer & Metadata Pills */}
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="badge bg-light text-dark border fw-normal py-1.5 px-2.5 d-inline-flex align-items-center justify-content-center lh-1 fs-12 rounded-2">
            <IconifyIcon icon="solar:user-bold" className="text-primary fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">Performed by:</span>
            <strong className="text-dark align-middle">{record.performed_by}</strong>
          </span>

          {record.user_type && (
            <span className="badge bg-light text-dark border fw-normal py-1.5 px-2.5 d-inline-flex align-items-center justify-content-center lh-1 fs-12 rounded-2">
              <IconifyIcon icon="solar:shield-user-bold" className="text-info fs-13 me-1 d-inline-block align-middle" />
              <span className="text-muted me-1 align-middle">User Type:</span>
              <strong className="text-dark align-middle">{record.user_type}</strong>
            </span>
          )}

          {record.ip_address && (
            <span className="badge bg-light text-dark border fw-normal py-1.5 px-2.5 d-inline-flex align-items-center justify-content-center lh-1 fs-12 rounded-2">
              <IconifyIcon icon="solar:global-bold" className="text-secondary fs-13 me-1 d-inline-block align-middle" />
              <span className="text-muted me-1 align-middle">IP Address:</span>
              <strong className="font-monospace text-dark align-middle">{record.ip_address}</strong>
            </span>
          )}
        </div>

        {/* Field Changes Table */}
        {hasChanges && (
          <Collapse in={showChanges}>
            <div className="mt-3 pt-2.5 border-top">
              <div className="small text-muted fw-semibold mb-2 d-flex align-items-center gap-1 fs-12">
                <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-14" />
                Recorded Field Changes ({record.changes_made.length}):
              </div>
              <ChangesTable changes={record.changes_made} />
            </div>
          </Collapse>
        )}
      </div>
    </div>
  )
}

export default HistoryRecordCard
