import React from 'react'
import { Badge } from 'react-bootstrap'
import { Icon } from '@iconify/react'
import formatDate from '@/utils/formatDate'
import AppButton from '@/components/ui/AppButton'

const DefectCard = ({ defect, can, onEdit, onDelete, onHistory }) => {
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
      className="d-flex flex-column h-100 py-1"
      style={{
        borderLeft: `4px solid ${accentColor}`,
        paddingLeft: '12px',
        paddingRight: '4px',
      }}
    >
      {/* Top Header line: Bug reference ID and Severity Badge */}
      <div className="d-flex align-items-center justify-content-between mb-2">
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
      <div className="fw-semibold fs-13 text-dark mb-1 text-wrap text-break" style={{ lineHeight: '1.3' }}>
        {defect.title}
      </div>

      {/* Truncated Description Preview */}
      {defect.description && (
        <div className="text-muted fs-11 mb-2 text-truncate-2" style={{ lineHeight: '1.3' }}>
          {defect.description}
        </div>
      )}

      {/* Middle section: Metadata Badges (Due Date & Type) */}
      <div className="d-flex flex-wrap gap-1.5 align-items-center mt-1 mb-2">
        {defect.due_date && (
          <Badge
            bg={isOverdue ? 'danger-subtle' : 'light'}
            text={isOverdue ? 'danger' : 'dark'}
            className="border d-flex align-items-center gap-1 py-1 px-2"
            style={{ fontSize: '10px', fontWeight: 'normal' }}
          >
            <Icon icon={isOverdue ? "solar:alarm-play-broken" : "solar:calendar-date-broken"} width="12" />
            <span>{formatDate(defect.due_date)}</span>
          </Badge>
        )}
        {defect.defect_type && (
          <Badge
            bg="secondary-subtle"
            text="secondary"
            className="border-0 text-capitalize py-1 px-2"
            style={{ fontSize: '10px', fontWeight: 'normal' }}
          >
            {defect.defect_type.replace(/_/g, ' ')}
          </Badge>
        )}
      </div>

      {/* Divider line */}
      <div className="border-top my-1.5 opacity-50" />

      {/* Bottom Footer Section: Actions & Assignee */}
      <div className="d-flex align-items-center justify-content-between mt-auto pt-1 pb-1">
        {/* Left Section: Actions */}
        <div className="d-flex align-items-center gap-1">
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
              style={{
                padding: '4px 8px',
                fontSize: '11px',
                borderRadius: '6px',
              }}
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
              style={{
                padding: '4px 8px',
                fontSize: '11px',
                borderRadius: '6px',
              }}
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
              style={{
                padding: '4px 8px',
                fontSize: '11px',
                borderRadius: '6px',
              }}
            />
          )}
        </div>

        {/* Right Section: Assignee Circle Avatar */}
        {assigneeName ? (
          <div
            className="d-flex align-items-center justify-content-center rounded-circle text-white fw-semibold"
            style={{
              width: '26px',
              height: '26px',
              backgroundColor: '#4e73df',
              fontSize: '10px',
              letterSpacing: '0.2px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              flexShrink: 0,
            }}
            title={`Assigned to: ${assigneeName}`}
          >
            {initials}
          </div>
        ) : (
          <div
            className="d-flex align-items-center justify-content-center rounded-circle bg-light border text-muted"
            style={{ width: '26px', height: '26px', flexShrink: 0 }}
            title="Unassigned"
          >
            <Icon icon="solar:user-circle-broken" width="15" />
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
