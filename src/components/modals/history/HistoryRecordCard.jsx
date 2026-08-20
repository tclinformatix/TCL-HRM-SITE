import { useState } from 'react'
import { Badge, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import formatDateText from '@/utils/formatDateText'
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
  // Access-control verbs. Without these, a permission grant fell through to the
  // grey default and read as an unlabelled generic change.
  GRANT: {
    variant: 'success',
    subtleBg: 'bg-success-subtle',
    textColor: 'text-success',
    borderColor: 'border-success-subtle',
    icon: 'solar:shield-check-bold',
    label: 'Granted',
  },
  REVOKE: {
    variant: 'warning',
    subtleBg: 'bg-warning-subtle',
    textColor: 'text-warning',
    borderColor: 'border-warning-subtle',
    icon: 'solar:shield-cross-bold',
    label: 'Revoked',
  },
  DENY: {
    variant: 'danger',
    subtleBg: 'bg-danger-subtle',
    textColor: 'text-danger',
    borderColor: 'border-danger-subtle',
    icon: 'solar:forbidden-circle-bold',
    label: 'Denied',
  },
  ASSIGN: {
    variant: 'primary',
    subtleBg: 'bg-primary-subtle',
    textColor: 'text-primary',
    borderColor: 'border-primary-subtle',
    icon: 'solar:user-plus-bold',
    label: 'Assigned',
  },
  UNASSIGN: {
    variant: 'secondary',
    subtleBg: 'bg-secondary-subtle',
    textColor: 'text-secondary',
    borderColor: 'border-secondary-subtle',
    icon: 'solar:user-minus-bold',
    label: 'Unassigned',
  },
  SYNC: {
    variant: 'info',
    subtleBg: 'bg-info-subtle',
    textColor: 'text-info',
    borderColor: 'border-info-subtle',
    icon: 'solar:refresh-circle-bold',
    label: 'Synced',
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

const formatTimestamp = (ts) => {
  if (!ts) return '—'
  return `${formatDateText(ts)} ${formatTime(ts)}`
}

const HistoryRecordCard = ({ record, isExpanded, onToggle, fallbackIp }) => {
  const [internalExpanded, setInternalExpanded] = useState(false)
  const isControlled = isExpanded !== undefined
  const showChanges = isControlled ? isExpanded : internalExpanded
  const handleToggle = isControlled ? onToggle : () => setInternalExpanded((prev) => !prev)

  const config = getActionConfig(record.action || record.action_type)
  const hasChanges = record.changes_made && record.changes_made.length > 0
  const summaryText = record.summary || record.description || record.object_display
  const hasDescription = record.description && record.description !== summaryText
  const hasCollapsibleContent = hasChanges || hasDescription

  const ipAddress = record.ip_address || fallbackIp
  const timestamp = record.time || record.timestamp
  const actionLabel = record.action_display || record.action_type || config.label

  return (
    <div className="card shadow-sm rounded-3 p-3 mb-2 history-card transition-all hover-shadow">
      {/* Header Row: Action Badge + Main Summary + Time */}
      <div
        className={`d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2 ${hasCollapsibleContent && onToggle ? 'cursor-pointer user-select-none' : ''}`}
        onClick={hasCollapsibleContent && onToggle ? handleToggle : undefined}>
        <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0 flex-wrap flex-sm-nowrap">
          {hasCollapsibleContent && onToggle && (
            <IconifyIcon
              icon={showChanges ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
              className="text-muted fs-14 me-1"
            />
          )}
          <span
            className={`badge ${config.subtleBg} ${config.textColor} border ${config.borderColor} d-inline-flex align-items-center gap-1 px-2.5 py-1 fs-12 fw-bold text-uppercase rounded-2`}>
            <IconifyIcon icon={config.icon} className="fs-13" />
            {actionLabel}
          </span>
          <span className="text-body fs-14 me-auto text-wrap">
            {summaryText}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2">
          {hasChanges && (
            <Badge
              bg="secondary-subtle"
              text="secondary"
              className="border font-normal cursor-pointer py-1 px-2 fs-11"
              onClick={(e) => {
                if (onToggle) {
                  e.stopPropagation()
                }
                handleToggle()
              }}>
              <IconifyIcon icon="solar:pen-new-square-bold" className="me-1 text-primary" />
              {record.changes_made.length} field change{record.changes_made.length > 1 ? 's' : ''}
              <IconifyIcon
                icon={showChanges ? 'solar:alt-arrow-up-bold' : 'solar:alt-arrow-down-bold'}
                className="ms-1"
              />
            </Badge>
          )}

          {timestamp && (
            <small className="text-muted d-inline-flex align-items-center gap-1 bg-secondary-subtle px-2 py-1 rounded border border-light-subtle fs-12 text-nowrap">
              <IconifyIcon icon="solar:clock-circle-bold" className="text-secondary" />
              {record.time ? formatTime(record.time) : formatTimestamp(record.timestamp)}
            </small>
          )}
        </div>
      </div>

      {/* Performer & Metadata Pills */}
      <div className="d-flex flex-wrap align-items-center gap-2">
        {record.performed_by && (
          <span className="border bg-secondary-subtle text-secondary fw-normal py-1.5 px-2.5 d-inline-flex flex-wrap align-items-center justify-content-start lh-sm fs-12 rounded-2">
            <IconifyIcon icon="solar:user-bold" className="text-primary fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">Performed by:</span>
            <strong className="text-body align-middle">{record.performed_by}</strong>
          </span>
        )}

        {record.user_type && (
          <span className="border bg-secondary-subtle text-secondary fw-normal py-1.5 px-2.5 d-inline-flex flex-wrap align-items-center justify-content-start lh-sm fs-12 rounded-2">
            <IconifyIcon icon="solar:shield-user-bold" className="text-info fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">User Type:</span>
            <strong className="text-body align-middle">{record.user_type}</strong>
          </span>
        )}

        {ipAddress && (
          <span className="border bg-secondary-subtle text-secondary fw-normal py-1.5 px-2.5 d-inline-flex flex-wrap align-items-center justify-content-start lh-sm fs-12 rounded-2">
            <IconifyIcon icon="solar:global-bold" className="text-secondary fs-13 me-1 d-inline-block align-middle" />
            <span className="text-muted me-1 align-middle">IP Address:</span>
            <strong className="font-monospace text-body align-middle">{ipAddress}</strong>
          </span>
        )}
      </div>

      {/* Field Changes Table */}
      {hasCollapsibleContent && (
        <Collapse in={showChanges}>
          <div>
            <div className="mt-3 pt-2.5 border-top">
              {hasDescription && (
                <div className="alert alert-secondary bg-body-secondary border-0 py-2 px-3 mb-2 fs-13">
                  {record.description}
                </div>
              )}

              {hasChanges && (
                <>
                  <div className="small text-muted fw-semibold mb-2 fs-12">
                    Recorded Field Changes ({record.changes_made.length}):
                  </div>
                  <ChangesTable changes={record.changes_made} />
                </>
              )}
            </div>
          </div>
        </Collapse>
      )}
    </div>
  )
}

export default HistoryRecordCard
