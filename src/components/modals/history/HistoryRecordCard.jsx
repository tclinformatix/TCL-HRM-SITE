import { useState } from 'react'
import { Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import formatDateText from '@/utils/formatDateText'
import ChangesTable from '../ChangesTable'

const ACTION_CONFIG = {
  CREATE: {
    type: 'create',
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    icon: 'solar:add-circle-bold',
    label: 'Created',
  },
  READ: {
    type: 'read',
    color: '#8b67e8',
    gradient: 'linear-gradient(135deg, #a78bfa, #7c3aed)',
    icon: 'solar:eye-bold',
    label: 'Read',
  },
  UPDATE: {
    type: 'update',
    color: '#3b82f6',
    gradient: 'linear-gradient(135deg, #60a5fa, #2563eb)',
    icon: 'solar:pen-2-bold',
    label: 'Updated',
  },
  DELETE: {
    type: 'delete',
    color: '#ef4444',
    gradient: 'linear-gradient(135deg, #f87171, #dc2626)',
    icon: 'solar:trash-bin-minimalistic-bold',
    label: 'Deleted',
  },
  GRANT: {
    type: 'create',
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #34d399, #059669)',
    icon: 'solar:shield-check-bold',
    label: 'Granted',
  },
  REVOKE: {
    type: 'warning',
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #fbbf24, #d97706)',
    icon: 'solar:shield-cross-bold',
    label: 'Revoked',
  },
  DENY: {
    type: 'delete',
    color: '#ef4444',
    gradient: 'linear-gradient(135deg, #f87171, #dc2626)',
    icon: 'solar:forbidden-circle-bold',
    label: 'Denied',
  },
  ASSIGN: {
    type: 'update',
    color: '#3b82f6',
    gradient: 'linear-gradient(135deg, #60a5fa, #2563eb)',
    icon: 'solar:user-plus-bold',
    label: 'Assigned',
  },
  UNASSIGN: {
    type: 'neutral',
    color: '#94a3b8',
    gradient: 'linear-gradient(135deg, #94a3b8, #64748b)',
    icon: 'solar:user-minus-bold',
    label: 'Unassigned',
  },
  SYNC: {
    type: 'sync',
    color: '#06b6d4',
    gradient: 'linear-gradient(135deg, #22d3ee, #0891b2)',
    icon: 'solar:refresh-circle-bold',
    label: 'Synced',
  },
}

const getActionConfig = (action) =>
  ACTION_CONFIG[action?.toUpperCase()] || {
    type: 'neutral',
    color: '#94a3b8',
    gradient: 'linear-gradient(135deg, #94a3b8, #64748b)',
    icon: 'solar:history-bold',
    label: action || 'Action',
  }

const formatTimestamp = (ts) => {
  if (!ts) return '—'
  return `${formatDateText(ts)} ${formatTime(ts)}`
}

const HistoryRecordCard = ({ record, isExpanded, onToggle, fallbackIp, index = 0 }) => {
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
    <div
      className="hm-record-card"
      style={{
        animation: `hmSlideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.04}s both`,
      }}
    >
      {/* Timeline dot */}
      <div
        className={`hm-timeline-dot hm-dot-${config.type}`}
        style={{
          background: config.gradient,
        }}
      />

      {/* Card */}
      <div
        className={`hm-record-card-inner hm-card-accent-${config.type}`}
        style={{
          cursor: hasCollapsibleContent && onToggle ? 'pointer' : 'default',
        }}
        onClick={hasCollapsibleContent && onToggle ? handleToggle : undefined}
      >
        {/* Header Row */}
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-1">
          <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0 flex-wrap flex-sm-nowrap">
            {hasCollapsibleContent && onToggle && (
              <IconifyIcon
                icon={showChanges ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                className="fs-14 hm-expand-chevron"
              />
            )}

            {/* Action badge with gradient icon circle */}
            <span className={`hm-action-badge hm-badge-${config.type}`}>
              <span
                className="hm-action-icon-wrap"
                style={{ background: config.gradient }}
              >
                <IconifyIcon icon={config.icon} style={{ color: '#fff', fontSize: 12 }} />
              </span>
              {actionLabel}
            </span>

            <span className="hm-record-summary text-wrap">
              {summaryText}
            </span>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {hasChanges && (
              <span
                className="hm-changes-counter-pill"
                onClick={(e) => {
                  if (onToggle) e.stopPropagation()
                  handleToggle()
                }}
              >
                <IconifyIcon icon="solar:pen-new-square-bold" style={{ fontSize: 12 }} />
                {record.changes_made.length} change{record.changes_made.length > 1 ? 's' : ''}
                <IconifyIcon
                  icon={showChanges ? 'solar:alt-arrow-up-bold' : 'solar:alt-arrow-down-bold'}
                  style={{ fontSize: 10, marginLeft: 2 }}
                />
              </span>
            )}

            {timestamp && (
              <span className="hm-time-pill">
                <IconifyIcon icon="solar:clock-circle-bold" className="hm-time-icon" />
                {record.time ? formatTime(record.time) : formatTimestamp(record.timestamp)}
              </span>
            )}
          </div>
        </div>

        {/* Metadata Pills */}
        <div className="d-flex flex-wrap align-items-center" style={{ gap: '10px' }}>
          {record.performed_by && (
            <span className="hm-meta-pill hm-meta-performer">
              <span className="hm-meta-avatar">
                <IconifyIcon icon="solar:user-bold" style={{ color: '#fff', fontSize: 10 }} />
              </span>
              <span className="hm-meta-label">Performed by:</span>
              <strong className="hm-meta-val">{record.performed_by}</strong>
            </span>
          )}

          {record.user_type && (
            <span className="hm-meta-pill hm-meta-usertype">
              <IconifyIcon icon="solar:shield-user-bold" className="hm-meta-icon-cyan" />
              <span className="hm-meta-label">User Type:</span>
              <strong className="hm-meta-val">{record.user_type}</strong>
            </span>
          )}

          {ipAddress && (
            <span className="hm-meta-pill hm-meta-ip">
              <IconifyIcon icon="solar:global-bold" className="hm-meta-icon-slate" />
              <span className="hm-meta-label">IP:</span>
              <strong className="font-monospace hm-meta-val" style={{ fontSize: 11.5 }}>{ipAddress}</strong>
            </span>
          )}
        </div>

        {/* Field Changes Table */}
        {hasCollapsibleContent && (
          <Collapse in={showChanges}>
            <div>
              <div className="hm-changes-collapsible-wrap">
                {hasDescription && (
                  <div className="hm-desc-box">
                    {record.description}
                  </div>
                )}

                {hasChanges && (
                  <>
                    <div className="hm-changes-title mb-2">
                      <IconifyIcon icon="solar:document-text-bold" style={{ fontSize: 14 }} />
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
