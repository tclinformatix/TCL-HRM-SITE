import { useState } from 'react'
import { Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import formatDateText from '@/utils/formatDateText'
import ChangesTable from '../ChangesTable'

const ACTION_CONFIG = {
  CREATE: {
    type: 'create',
    badgeClass: 'bg-success-subtle text-success border border-success-subtle',
    dotColor: '#10b981',
    icon: 'solar:check-circle-bold',
    label: 'Created',
  },
  READ: {
    type: 'read',
    badgeClass: 'bg-body-tertiary text-secondary border',
    dotColor: '#94a3b8',
    icon: 'solar:eye-outline',
    label: 'Read',
  },
  UPDATE: {
    type: 'update',
    badgeClass: 'bg-primary-subtle text-primary border border-primary-subtle',
    dotColor: '#3b82f6',
    icon: 'solar:pen-2-bold',
    label: 'Updated',
  },
  DELETE: {
    type: 'delete',
    badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle',
    dotColor: '#ef4444',
    icon: 'solar:trash-bin-minimalistic-bold',
    label: 'Deleted',
  },
  GRANT: {
    type: 'grant',
    badgeClass: 'bg-success-subtle text-success border border-success-subtle',
    dotColor: '#10b981',
    icon: 'solar:shield-check-bold',
    label: 'Granted',
  },
  REVOKE: {
    type: 'revoke',
    badgeClass: 'bg-warning-subtle text-warning border border-warning-subtle',
    dotColor: '#f59e0b',
    icon: 'solar:shield-cross-bold',
    label: 'Revoked',
  },
  DENY: {
    type: 'deny',
    badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle',
    dotColor: '#ef4444',
    icon: 'solar:forbidden-circle-bold',
    label: 'Denied',
  },
  ASSIGN: {
    type: 'assign',
    badgeClass: 'bg-info-subtle text-info border border-info-subtle',
    dotColor: '#06b6d4',
    icon: 'solar:user-plus-bold',
    label: 'Assigned',
  },
  UNASSIGN: {
    type: 'unassign',
    badgeClass: 'bg-secondary-subtle text-secondary border',
    dotColor: '#94a3b8',
    icon: 'solar:user-minus-bold',
    label: 'Unassigned',
  },
  SYNC: {
    type: 'sync',
    badgeClass: 'bg-info-subtle text-info border border-info-subtle',
    dotColor: '#06b6d4',
    icon: 'solar:refresh-circle-bold',
    label: 'Synced',
  },
}

const getActionConfig = (action) =>
  ACTION_CONFIG[action?.toUpperCase()] || {
    type: 'neutral',
    badgeClass: 'bg-body-tertiary text-secondary border',
    dotColor: '#94a3b8',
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
    <div className="hm-record-card">
      {/* Timeline dot */}
      <div
        className="hm-timeline-dot"
        style={{
          borderColor: config.dotColor,
        }}
      />

      {/* Card */}
      <div
        className="hm-record-card-inner"
        style={{
          cursor: hasCollapsibleContent && onToggle ? 'pointer' : 'default',
        }}
        onClick={hasCollapsibleContent && onToggle ? handleToggle : undefined}
      >
        {/* Header Row */}
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0 flex-wrap flex-sm-nowrap">
            {hasCollapsibleContent && onToggle && (
              <IconifyIcon
                icon={showChanges ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                className="fs-13 text-muted flex-shrink-0"
              />
            )}

            {/* Action badge */}
            <span className={`badge ${config.badgeClass} d-inline-flex align-items-center gap-1 px-2 py-1 fs-11 fw-medium text-uppercase`}>
              <IconifyIcon icon={config.icon} className="fs-13" />
              {actionLabel}
            </span>

            <span className="hm-record-summary fw-medium text-body text-break fs-13">
              {summaryText}
            </span>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {hasChanges && (
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary py-0.5 px-2 fs-11 fw-medium d-flex align-items-center gap-1"
                onClick={(e) => {
                  if (onToggle) e.stopPropagation()
                  handleToggle()
                }}
              >
                <IconifyIcon icon="solar:pen-new-square-bold" className="fs-12 text-muted" />
                <span>{record.changes_made.length} change{record.changes_made.length > 1 ? 's' : ''}</span>
                <IconifyIcon
                  icon={showChanges ? 'solar:alt-arrow-up-bold' : 'solar:alt-arrow-down-bold'}
                  className="fs-10 text-muted"
                />
              </button>
            )}

            {timestamp && (
              <span className="text-muted fs-12 d-flex align-items-center gap-1 text-nowrap">
                <IconifyIcon icon="solar:clock-circle-outline" className="fs-13 text-muted" />
                {record.time ? formatTime(record.time) : formatTimestamp(record.timestamp)}
              </span>
            )}
          </div>
        </div>

        {/* Metadata Row */}
        <div className="d-flex flex-wrap align-items-center text-muted fs-12 gap-3 pt-1">
          {record.performed_by && (
            <span className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:user-outline" className="fs-13 text-muted" />
              <span>Performed by:</span>
              <span className="text-body fw-medium">{record.performed_by}</span>
            </span>
          )}

          {record.user_type && (
            <span className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:shield-user-outline" className="fs-13 text-muted" />
              <span>User Type:</span>
              <span className="text-body">{record.user_type}</span>
            </span>
          )}

          {ipAddress && (
            <span className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:global-outline" className="fs-13 text-muted" />
              <span>IP:</span>
              <span className="font-monospace text-body">{ipAddress}</span>
            </span>
          )}
        </div>

        {/* Field Changes Table */}
        {hasCollapsibleContent && (
          <Collapse in={showChanges}>
            <div>
              <div className="hm-changes-collapsible-wrap">
                {hasDescription && (
                  <div className="p-2 rounded bg-body-tertiary border text-muted fs-12 text-break mb-2">
                    {record.description}
                  </div>
                )}

                {hasChanges && (
                  <>
                    <div className="d-flex align-items-center gap-1.5 text-secondary fw-semibold fs-12 mb-2">
                      <IconifyIcon icon="solar:document-text-outline" className="fs-14" />
                      Recorded Field Changes ({record.changes_made.length})
                    </div>
                    <ChangesTable changes={record.changes_made} />
                  </>
                )}
              </div>
            </div>
          </Collapse>
        )}
      </div>
    </div>
  )
}

export default HistoryRecordCard
