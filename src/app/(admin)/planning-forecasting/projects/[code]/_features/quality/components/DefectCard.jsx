import React from 'react'
import { Badge } from 'react-bootstrap'
import { Icon } from '@iconify/react'
import formatDate from '@/utils/formatDate'

const DefectCard = ({ defect }) => {
  // Determine severity accent border and text colors
  const sev = defect.severity?.toLowerCase() || 'minor'
  let accentColor = '#6c757d' // cosmetic / default
  if (['critical', 'blocker'].includes(sev)) {
    accentColor = '#dc3545' // critical / blocker (danger red)
  } else if (['major', 'high'].includes(sev)) {
    accentColor = '#fd7e14' // major / high (orange)
  } else if (['minor'].includes(sev)) {
    accentColor = '#0d6efd' // minor (blue)
  }

  // Detect if the defect is past due
  const isOverdue = useMemoOverdue(defect.due_date, defect.status)

  // Get initials for the assignee circle avatar
  const assigneeName = defect.assigned_to_details?.employee_full_name || defect.assigned_to
  const initials = getInitials(assigneeName)

  return (
    <div
      className="d-flex flex-column h-100"
      style={{
        borderLeft: `4px solid ${accentColor}`,
        paddingLeft: '10px',
      }}
    >
      {/* Top Header line: Bug reference ID and Severity Badge */}
      <div className="d-flex align-items-center justify-content-between mb-1">
        <span className="text-primary font-monospace fw-semibold fs-11">
          {defect.defect_ref}
        </span>
        <Badge
          bg="light"
          text="dark"
          className="border text-capitalize px-2 py-0.5"
          style={{ fontSize: '9px', fontWeight: '500' }}
        >
          {defect.severity}
        </Badge>
      </div>

      {/* Defect Title */}
      <div className="fw-semibold fs-13 text-dark mb-1 text-wrap text-break" style={{ lineHeight: '1.2' }}>
        {defect.title}
      </div>

      {/* Truncated Description Preview */}
      {defect.description && (
        <div className="text-muted fs-11 mb-2 text-truncate-2" style={{ lineHeight: '1.3' }}>
          {defect.description}
        </div>
      )}

      {/* Divider line */}
      <div className="border-top my-1 opacity-50" />

      {/* Footer Info line */}
      <div className="d-flex align-items-center justify-content-between mt-1 pt-1">
        {/* Due Date & Type Badge */}
        <div className="d-flex flex-column gap-0.5">
          {defect.due_date ? (
            <div className={`d-flex align-items-center gap-1 fs-11 ${isOverdue ? 'text-danger fw-semibold' : 'text-muted'}`}>
              <Icon icon={isOverdue ? "solar:alarm-play-broken" : "solar:calendar-date-broken"} width="13" />
              <span>{formatDate(defect.due_date)}</span>
            </div>
          ) : (
            <div className="text-muted fs-11">—</div>
          )}
          {defect.defect_type && (
            <div className="text-muted font-monospace" style={{ fontSize: '9px' }}>
              type: <span className="text-capitalize text-secondary">{defect.defect_type.replace(/_/g, ' ')}</span>
            </div>
          )}
        </div>

        {/* Assignee Avatar Circle */}
        {assigneeName ? (
          <div
            className="d-flex align-items-center justify-content-center rounded-circle text-white fw-semibold"
            style={{
              width: '24px',
              height: '24px',
              backgroundColor: '#4e73df',
              fontSize: '9px',
              letterSpacing: '0.2px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            }}
            title={`Assigned to: ${assigneeName}`}
          >
            {initials}
          </div>
        ) : (
          <div
            className="d-flex align-items-center justify-content-center rounded-circle bg-light border text-muted"
            style={{ width: '24px', height: '24px' }}
            title="Unassigned"
          >
            <Icon icon="solar:user-circle-broken" width="14" />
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

function getInitials(name) {
  if (!name) return ''
  // If it's a code or ID like TCL10095, return first two characters
  if (/^[A-Z]{2,4}\d+$/i.test(name.trim())) {
    return name.trim().substring(0, 2).toUpperCase()
  }
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default DefectCard
