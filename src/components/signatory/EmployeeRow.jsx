import { Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'

export const STATUS_MAP = {
  Pending: {
    badgeStyle: {
      backgroundColor: 'rgba(245, 158, 11, 0.08)',
      color: 'rgb(180, 83, 9)',
      borderColor: 'rgba(245, 158, 11, 0.2)'
    },
    icon: 'solar:clock-circle-bold'
  },
  Approved: {
    badgeStyle: {
      backgroundColor: 'rgba(16, 185, 129, 0.08)',
      color: 'rgb(4, 120, 87)',
      borderColor: 'rgba(16, 185, 129, 0.2)'
    },
    icon: 'solar:check-circle-bold'
  },
  Rejected: {
    badgeStyle: {
      backgroundColor: 'rgba(239, 68, 68, 0.08)',
      color: 'rgb(185, 28, 28)',
      borderColor: 'rgba(239, 68, 68, 0.2)'
    },
    icon: 'solar:close-circle-bold'
  },
  default: {
    badgeStyle: {
      backgroundColor: 'rgba(148, 163, 184, 0.08)',
      color: 'rgb(71, 85, 105)',
      borderColor: 'rgba(148, 163, 184, 0.2)'
    },
    icon: 'solar:question-circle-bold'
  }
}

export const getStatus = (s) => STATUS_MAP[s] ?? STATUS_MAP.default
export const getPremiumStatus = getStatus

export const normalizeEmployeeGroup = (group) => {
  if (Array.isArray(group)) return group.filter(Boolean)
  if (!group || typeof group !== 'object') return []

  return Object.values(group)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .filter(Boolean)
}

const getInitials = (name) => {
  if (!name) return '—'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const getAvatarStyle = (name, id) => {
  const colors = [
    {
      bg: 'rgba(var(--bs-primary-rgb, 96, 74, 227), 0.08)',
      text: 'var(--bs-primary, #604ae3)'
    },
    {
      bg: 'rgba(var(--bs-info-rgb, 13, 202, 240), 0.08)',
      text: 'var(--bs-info, #0dcaf0)'
    },
    {
      bg: 'rgba(var(--bs-success-rgb, 92, 193, 132), 0.08)',
      text: 'var(--bs-success, #5cc184)'
    },
    {
      bg: 'rgba(var(--bs-secondary-rgb, 108, 117, 125), 0.08)',
      text: 'var(--bs-secondary, #6c757d)'
    }
  ]
  const hash = (name || id || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

const SignatoryActionButton = ({ variant, icon, label, disabled, onClick }) => {
  return (
    <Button
      size="sm"
      variant={variant}
      className="d-inline-flex align-items-center gap-2 px-2.5 py-1"
      disabled={disabled}
      onClick={onClick}
      style={{
        fontSize: 10.5,
        fontWeight: '500',
        borderRadius: '6px',
        borderWidth: '1.2px',
        transition: 'all 0.15s ease-in-out'
      }}
    >
      <IconifyIcon icon={icon} className="fs-12" />
      {label}
    </Button>
  )
}

const EmployeeRow = ({ emp, uiPermissions, onAction, actionLoading, isMultiApprover, isActive }) => {
  const approver = emp.sequence_approver_informtion ?? emp.sequence_approver_information ?? {}
  const empStatus = emp.status
  const layerFinalStatus = emp.layer_final_status

  const actionById = emp.action_by_information?.id
  const approverId = (emp.sequence_approver_informtion ?? emp.sequence_approver_information)?.id
  const didAction = actionById && approverId && actionById === approverId

  let displayStatus = empStatus

  // For layers with multiple members, only show the badge for the person who actually acted
  if (isMultiApprover && layerFinalStatus !== 'Pending' && !didAction) {
    displayStatus = null
  }

  // Read permission flags directly from API-provided `emp` fields.
  const canApproveFlag = emp.can_approve === true
  const canRejectFlag = emp.can_reject === true
  const canOverrideApproveFlag = emp.can_override_approve === true
  const canOverrideRejectFlag = emp.can_override_reject === true

  // Decide visibility purely from API flags.
  const showApproveBtn = canApproveFlag
  const showRejectBtn = canRejectFlag
  const showOverrideApproveBtn = canOverrideApproveFlag
  const showOverrideRejectBtn = canOverrideRejectFlag

  const approveBtnLabel = 'Approve'
  const rejectBtnLabel = 'Reject'
  const approveAction = 'approve'
  const rejectAction = 'reject'

  const recordHistoryModal = useModal()
  
  const initials = getInitials(approver.full_name)
  const avatarStyle = getAvatarStyle(approver.full_name, approver.id)
  const statusConfig = isActive || displayStatus !== 'Pending'
    ? getStatus(displayStatus)
    : getStatus('default')

  return (
    <>
      <div className="employee-row-hover d-flex align-items-center justify-content-between gap-3 py-2 px-2">
        {/* Left: Avatar & Info */}
        <div className="d-flex align-items-center gap-3 min-w-0 flex-grow-1">
          <div 
            className="rounded-circle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
            style={{ 
              width: 36, 
              height: 36, 
              fontSize: 12, 
              backgroundColor: avatarStyle.bg, 
              color: avatarStyle.text,
              letterSpacing: '0.5px'
            }}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <div className="fw-semibold lh-sm text-truncate text-dark fs-13">
              {approver.full_name || '—'}
            </div>
            <div className="text-muted small" style={{
 fontSize: 11,
marginTop: '2px' 
}}>
              ID: {approver.id || 'N/A'}
            </div>
          </div>
        </div>

        {/* Right: Actions, Status & Audit View */}
        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {/* Action buttons */}
          <div className="d-flex align-items-center gap-2">
            {showApproveBtn && (
              <SignatoryActionButton
                variant="success"
                icon="solar:check-circle-bold"
                label={approveBtnLabel}
                disabled={actionLoading}
                onClick={() => onAction(approveAction, emp.pk)}
              />
            )}

            {showRejectBtn && (
              <SignatoryActionButton
                variant="danger"
                icon="solar:close-circle-bold"
                label={rejectBtnLabel}
                disabled={actionLoading}
                onClick={() => onAction(rejectAction, emp.pk)}
              />
            )}

            {showOverrideApproveBtn && (
              <SignatoryActionButton
                variant="outline-success"
                icon="solar:check-circle-bold"
                label="Override Approve"
                disabled={actionLoading}
                onClick={() => onAction('overrideApprove', emp.pk)}
              />
            )}
            {showOverrideRejectBtn && (
              <SignatoryActionButton
                variant="outline-danger"
                icon="solar:close-circle-bold"
                label="Override Reject"
                disabled={actionLoading}
                onClick={() => onAction('overrideReject', emp.pk)}
              />
            )}
          </div>

          {/* Status badge */}
          {displayStatus ? (
            <span
              className="badge d-flex align-items-center gap-1 py-1 px-2"
              style={{
                fontSize: 10,
                fontWeight: 500,
                borderRadius: 6,
                border: '1px solid',
                ...statusConfig.badgeStyle
              }}
            >
              <IconifyIcon icon={statusConfig.icon} className="fs-12" />
              {displayStatus}
            </span>
          ) : (
            <span className="text-muted" style={{ fontSize: 11 }}>
              —
            </span>
          )}

          {/* Audit View Button */}
          {uiPermissions.canAuditView && (
            <Button
              size="sm"
              variant="light"
              disabled={actionLoading}
              onClick={recordHistoryModal.show}
              title="View History"
              className="rounded-pill p-1 border d-flex align-items-center justify-content-center"
              style={{
 width: 22,
height: 22 
}}>
              <IconifyIcon icon="solar:info-circle-broken" className="text-secondary fs-14" />
            </Button>
          )}
        </div>
      </div>

      {/* Comment section under the row (indented) */}
      {approver.comments && (
        <div className="ms-5 mb-2 mt-1">
          <div
            className={`p-2 px-3 rounded-3 border-start border-3 small d-inline-block`}
            style={{ 
              fontSize: 11, 
              maxWidth: '85%',
              backgroundColor: empStatus === 'Rejected' ? 'rgba(220, 53, 69, 0.05)' : 'rgba(0, 0, 0, 0.02)',
              borderColor: empStatus === 'Rejected' ? '#dc3545' : '#6c757d',
              color: empStatus === 'Rejected' ? '#b02a37' : 'var(--bs-secondary-color)'
            }}
          >
            <div className="d-flex align-items-start gap-2">
              <IconifyIcon 
                icon={empStatus === 'Rejected' ? 'solar:info-circle-bold' : 'solar:notes-bold'} 
                className={`mt-1 ${empStatus === 'Rejected' ? 'text-danger' : 'text-secondary'}`}
                width={12} 
              />
              <div>
                <span className="fw-medium me-1">Comment:</span>
                {approver.comments}
              </div>
            </div>
          </div>
        </div>
      )}

      <RecordHistoryModal
        show={recordHistoryModal.open}
        title={`Action History for ${approver.full_name || 'this approver'}`}
        fetchData={() => signatoryApprovalApi.getHistory(emp.pk)}
        onHide={recordHistoryModal.hide}
      />
    </>
  )
}

export default EmployeeRow
