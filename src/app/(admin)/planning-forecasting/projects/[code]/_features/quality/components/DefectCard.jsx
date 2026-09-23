import React from 'react'
import { Icon } from '@iconify/react'
import formatDate from '@/utils/formatDate'
import AppButton from '@/components/ui/AppButton'

const DefectCard = ({ defect, can, onView, onEdit, onDelete, onHistory }) => {
  // Determine severity accent border and text colors
  const sev = defect.severity?.toLowerCase() || 'minor'
  let accentColor = '#94a3b8' // Slate 400 default
  if (['critical', 'blocker'].includes(sev)) {
    accentColor = '#ef4444' // red
  } else if (['major', 'high'].includes(sev)) {
    accentColor = '#f59e0b' // orange
  } else if (['minor'].includes(sev)) {
    accentColor = '#0f62fe' // blue
  }

  // Detect if the defect is past due
  const isOverdue = useMemoOverdue(defect.due_date, defect.status)

  // Get initials for the assignee circle avatar
  const assigneeName = defect.assigned_to_details?.employee_full_name || defect.assigned_to
  const initials = getInitials(assigneeName)

  // Modern severity style badge
  const severityStyles = {
    critical: { bg: 'rgba(239, 68, 68, 0.08)', text: '#dc3545', border: '1px solid rgba(239, 68, 68, 0.2)' },
    blocker: { bg: 'rgba(239, 68, 68, 0.08)', text: '#dc3545', border: '1px solid rgba(239, 68, 68, 0.2)' },
    major: { bg: 'rgba(245, 158, 11, 0.08)', text: '#d97706', border: '1px solid rgba(245, 158, 11, 0.2)' },
    high: { bg: 'rgba(245, 158, 11, 0.08)', text: '#d97706', border: '1px solid rgba(245, 158, 11, 0.2)' },
    minor: { bg: 'rgba(15, 98, 254, 0.08)', text: '#0f62fe', border: '1px solid rgba(15, 98, 254, 0.2)' },
    low: { bg: 'rgba(100, 116, 139, 0.08)', text: '#64748b', border: '1px solid rgba(100, 116, 139, 0.2)' },
  }
  const sevStyle = severityStyles[sev] || severityStyles.low

  const buttonStyle = {
    padding: '5px 8px',
    fontSize: '11px',
    borderRadius: '6px',
    border: 'none',
    boxShadow: 'none',
    transition: 'all 0.15s ease-in-out',
  }

  return (
    <div
      className="d-flex flex-column h-100 py-1"
      style={{
        borderLeft: `4px solid ${accentColor}`,
        paddingLeft: '14px',
        paddingRight: '2px',
      }}
    >
      {/* Top Header line: Bug reference ID and Severity Badge */}
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="text-secondary font-monospace fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>
          {defect.defect_ref}
        </span>
        <span
          className="text-capitalize px-2 py-0.5 rounded fw-semibold"
          style={{ 
            fontSize: '10px',
            backgroundColor: sevStyle.bg,
            color: sevStyle.text,
            border: sevStyle.border
          }}
        >
          {defect.severity}
        </span>
      </div>

      {/* Defect Title */}
      <div className="fw-semibold fs-13 text-dark mb-1 text-wrap text-break" style={{ lineHeight: '1.4', letterSpacing: '-0.1px' }}>
        {defect.title}
      </div>

      {/* Truncated Description Preview */}
      {defect.description && (
        <div className="text-muted fs-11 mb-2 text-truncate-2" style={{ lineHeight: '1.4' }}>
          {defect.description}
        </div>
      )}

      {/* Middle section: Metadata Badges (Due Date & Type) */}
      <div className="d-flex flex-wrap gap-2 align-items-center mt-1 mb-2">
        {defect.due_date && (
          <span
            className="d-inline-flex align-items-center gap-1 py-1 px-2 rounded"
            style={{ 
              fontSize: '10px', 
              fontWeight: '500',
              backgroundColor: isOverdue ? 'rgba(239, 68, 68, 0.08)' : 'var(--bs-tertiary-bg)',
              color: isOverdue ? '#ef4444' : 'var(--bs-secondary-color)',
              border: isOverdue ? '1px solid rgba(239, 68, 68, 0.15)' : '1px solid var(--bs-border-color)'
            }}
          >
            <Icon icon={isOverdue ? "solar:alarm-play-broken" : "solar:calendar-date-broken"} width="12" className={isOverdue ? "text-danger" : "text-secondary"} />
            <span>{formatDate(defect.due_date)}</span>
          </span>
        )}
        {defect.defect_type && (
          <span
            className="text-capitalize py-1 px-2 rounded"
            style={{ 
              fontSize: '10px', 
              fontWeight: '500',
              backgroundColor: 'var(--bs-tertiary-bg)',
              color: 'var(--bs-secondary-color)',
              border: '1px solid var(--bs-border-color)'
            }}
          >
            {defect.defect_type.replace(/_/g, ' ')}
          </span>
        )}
      </div>

      {/* Divider line */}
      <div style={{ borderTop: '1px solid #f1f5f9', margin: '8px 0' }} />

      {/* Bottom Footer Section: Actions & Assignee */}
      <div className="d-flex align-items-center justify-content-between mt-auto pt-1 pb-1">
        {/* Left Section: Actions */}
        <div className="d-flex align-items-center gap-2">
          {onView && (
            <AppButton
              variant="soft-info"
              size="sm"
              icon="solar:eye-broken"
              onClick={(e) => {
                e.stopPropagation()
                onView()
              }}
              title="View Defect Details"
              style={buttonStyle}
            />
          )}
          {can?.update && onEdit && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:pen-broken"
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              title="Edit Defect"
              style={buttonStyle}
            />
          )}
          {can?.delete && onDelete && (
            <AppButton
              variant="soft-danger"
              size="sm"
              icon="solar:trash-bin-trash-broken"
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              title="Delete Defect"
              style={buttonStyle}
            />
          )}
          {can?.auditView && onHistory && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:history-bold"
              onClick={(e) => {
                e.stopPropagation()
                onHistory()
              }}
              title="View History"
              style={buttonStyle}
            />
          )}
        </div>

        {/* Right Section: Assignee Circle Avatar */}
        {assigneeName ? (
          <div
            className="d-flex align-items-center justify-content-center rounded-circle fw-semibold"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: 'var(--bs-tertiary-bg)',
              color: 'var(--bs-secondary-color)',
              border: '1px solid var(--bs-border-color)',
              fontSize: '10px',
              letterSpacing: '0.5px',
              flexShrink: 0,
            }}
            title={`Assigned to: ${assigneeName}`}
          >
            {initials}
          </div>
        ) : (
          <div
            className="d-flex align-items-center justify-content-center rounded-circle bg-light border text-muted"
            style={{ width: '28px', height: '28px', flexShrink: 0 }}
            title="Unassigned"
          >
            <Icon icon="solar:user-circle-broken" width="16" />
          </div>
        )}
      </div>
    </div>
  )
}

// Helpers
function useMemoOverdue(dueDate, status) {
  if (!dueDate) return false
  const activeStatus = status?.toLowerCase()
  if (['closed', 'verified', 'resolved'].includes(activeStatus)) return false
  return new Date(dueDate) < new Date()
}

// Get initials for avatar
function getInitials(name) {
  if (!name) return ''
  if (/^[A-Z]{2,4}\d+$/i.test(name.trim())) {
    return name.trim().substring(0, 2).toUpperCase()
  }
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default DefectCard
