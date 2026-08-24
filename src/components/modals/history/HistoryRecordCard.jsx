import { useState } from 'react'
import { Badge, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatTime from '@/utils/formatTime'
import formatDateText from '@/utils/formatDateText'
import ChangesTable from '../ChangesTable'

const ACTION_CONFIG = {
  CREATE: {
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    bgTint: 'rgba(16, 185, 129, 0.08)',
    borderTint: 'rgba(16, 185, 129, 0.20)',
    icon: 'solar:add-circle-bold',
    label: 'Created',
  },
  READ: {
    color: '#6d44d6',
    gradient: 'linear-gradient(135deg, #8b67e8, #6d44d6)',
    bgTint: 'rgba(109, 68, 214, 0.08)',
    borderTint: 'rgba(109, 68, 214, 0.20)',
    icon: 'solar:eye-bold',
    label: 'Read',
  },
  UPDATE: {
    color: '#3b82f6',
    gradient: 'linear-gradient(135deg, #60a5fa, #3b82f6)',
    bgTint: 'rgba(59, 130, 246, 0.08)',
    borderTint: 'rgba(59, 130, 246, 0.20)',
    icon: 'solar:pen-2-bold',
    label: 'Updated',
  },
  DELETE: {
    color: '#ef4444',
    gradient: 'linear-gradient(135deg, #f87171, #ef4444)',
    bgTint: 'rgba(239, 68, 68, 0.08)',
    borderTint: 'rgba(239, 68, 68, 0.20)',
    icon: 'solar:trash-bin-minimalistic-bold',
    label: 'Deleted',
  },
  GRANT: {
    color: '#10b981',
    gradient: 'linear-gradient(135deg, #34d399, #10b981)',
    bgTint: 'rgba(16, 185, 129, 0.08)',
    borderTint: 'rgba(16, 185, 129, 0.20)',
    icon: 'solar:shield-check-bold',
    label: 'Granted',
  },
  REVOKE: {
    color: '#f59e0b',
    gradient: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
    bgTint: 'rgba(245, 158, 11, 0.08)',
    borderTint: 'rgba(245, 158, 11, 0.20)',
    icon: 'solar:shield-cross-bold',
    label: 'Revoked',
  },
  DENY: {
    color: '#ef4444',
    gradient: 'linear-gradient(135deg, #f87171, #ef4444)',
    bgTint: 'rgba(239, 68, 68, 0.08)',
    borderTint: 'rgba(239, 68, 68, 0.20)',
    icon: 'solar:forbidden-circle-bold',
    label: 'Denied',
  },
  ASSIGN: {
    color: '#3b82f6',
    gradient: 'linear-gradient(135deg, #60a5fa, #3b82f6)',
    bgTint: 'rgba(59, 130, 246, 0.08)',
    borderTint: 'rgba(59, 130, 246, 0.20)',
    icon: 'solar:user-plus-bold',
    label: 'Assigned',
  },
  UNASSIGN: {
    color: '#64748b',
    gradient: 'linear-gradient(135deg, #94a3b8, #64748b)',
    bgTint: 'rgba(100, 116, 139, 0.08)',
    borderTint: 'rgba(100, 116, 139, 0.20)',
    icon: 'solar:user-minus-bold',
    label: 'Unassigned',
  },
  SYNC: {
    color: '#06b6d4',
    gradient: 'linear-gradient(135deg, #22d3ee, #06b6d4)',
    bgTint: 'rgba(6, 182, 212, 0.08)',
    borderTint: 'rgba(6, 182, 212, 0.20)',
    icon: 'solar:refresh-circle-bold',
    label: 'Synced',
  },
}

const getActionConfig = (action) =>
  ACTION_CONFIG[action?.toUpperCase()] || {
    color: '#64748b',
    gradient: 'linear-gradient(135deg, #94a3b8, #64748b)',
    bgTint: 'rgba(100, 116, 139, 0.08)',
    borderTint: 'rgba(100, 116, 139, 0.20)',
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
        position: 'relative',
        marginBottom: 12,
        animation: `hmSlideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.04}s both`,
      }}
    >
      {/* Timeline dot */}
      <div
        style={{
          position: 'absolute',
          left: -22,
          top: 18,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: config.gradient,
          boxShadow: `0 0 0 3px var(--bs-body-bg, #fff), 0 0 8px ${config.color}40`,
          zIndex: 2,
        }}
      />

      {/* Card */}
      <div
        style={{
          background: 'var(--bs-card-bg, #fff)',
          borderRadius: 14,
          border: `1px solid var(--bs-border-color, #e2e8f0)`,
          borderLeft: `3.5px solid ${config.color}`,
          padding: '16px 18px',
          transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 2px 8px rgba(0,0,0,0.03)',
          cursor: hasCollapsibleContent && onToggle ? 'pointer' : 'default',
        }}
        className="hm-record-card-inner"
        onClick={hasCollapsibleContent && onToggle ? handleToggle : undefined}
      >
        {/* Header Row */}
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0 flex-wrap flex-sm-nowrap">
            {hasCollapsibleContent && onToggle && (
              <IconifyIcon
                icon={showChanges ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                className="fs-14"
                style={{ color: config.color, transition: 'transform 0.2s ease' }}
              />
            )}

            {/* Action badge with gradient icon circle */}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px 5px 6px',
                borderRadius: 8,
                background: config.bgTint,
                border: `1px solid ${config.borderTint}`,
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: config.color,
                userSelect: 'none',
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: config.gradient,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconifyIcon icon={config.icon} style={{ color: '#fff', fontSize: 12 }} />
              </span>
              {actionLabel}
            </span>

            <span className="text-body fs-14 me-auto text-wrap fw-medium">
              {summaryText}
            </span>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {hasChanges && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 10px',
                  borderRadius: 7,
                  background: 'rgba(59, 130, 246, 0.08)',
                  border: '1px solid rgba(59, 130, 246, 0.15)',
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#3b82f6',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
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
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 7,
                  background: 'rgba(109, 68, 214, 0.06)',
                  border: '1px solid rgba(109, 68, 214, 0.10)',
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--bs-body-color)',
                  whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <IconifyIcon icon="solar:clock-circle-bold" style={{ fontSize: 13, color: '#8b67e8' }} />
                {record.time ? formatTime(record.time) : formatTimestamp(record.timestamp)}
              </span>
            )}
          </div>
        </div>

        {/* Metadata Pills */}
        <div className="d-flex flex-wrap align-items-center gap-2">
          {record.performed_by && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 8,
                background: 'rgba(109, 68, 214, 0.05)',
                border: '1px solid rgba(109, 68, 214, 0.10)',
                fontSize: 12,
                lineHeight: 1.3,
              }}
            >
              <span
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #8b67e8, #6d44d6)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconifyIcon icon="solar:user-bold" style={{ color: '#fff', fontSize: 10 }} />
              </span>
              <span className="text-muted">Performed by:</span>
              <strong className="text-body">{record.performed_by}</strong>
            </span>
          )}

          {record.user_type && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 8,
                background: 'rgba(6, 182, 212, 0.05)',
                border: '1px solid rgba(6, 182, 212, 0.10)',
                fontSize: 12,
                lineHeight: 1.3,
              }}
            >
              <IconifyIcon icon="solar:shield-user-bold" style={{ color: '#06b6d4', fontSize: 14 }} />
              <span className="text-muted">User Type:</span>
              <strong className="text-body">{record.user_type}</strong>
            </span>
          )}

          {ipAddress && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 8,
                background: 'rgba(100, 116, 139, 0.05)',
                border: '1px solid rgba(100, 116, 139, 0.10)',
                fontSize: 12,
                lineHeight: 1.3,
              }}
            >
              <IconifyIcon icon="solar:global-bold" style={{ color: '#64748b', fontSize: 14 }} />
              <span className="text-muted">IP:</span>
              <strong className="font-monospace text-body" style={{ fontSize: 11.5 }}>{ipAddress}</strong>
            </span>
          )}
        </div>

        {/* Field Changes Table */}
        {hasCollapsibleContent && (
          <Collapse in={showChanges}>
            <div>
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: `1px dashed rgba(109, 68, 214, 0.15)`,
                }}
              >
                {hasDescription && (
                  <div
                    style={{
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: 'rgba(109, 68, 214, 0.04)',
                      border: '1px solid rgba(109, 68, 214, 0.08)',
                      fontSize: 13,
                      marginBottom: 10,
                      color: 'var(--bs-body-color)',
                    }}
                  >
                    {record.description}
                  </div>
                )}

                {hasChanges && (
                  <>
                    <div
                      className="d-flex align-items-center gap-2 mb-2"
                      style={{ fontSize: 12, fontWeight: 600, color: '#6d44d6' }}
                    >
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
