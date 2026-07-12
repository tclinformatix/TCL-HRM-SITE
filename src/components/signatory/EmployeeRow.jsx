import { Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'

export const PREMIUM_STATUS_MAP = {
  Pending: {
 bgClass: 'bg-warning-subtle text-warning-emphasis border-warning-subtle',
icon: 'solar:clock-circle-bold' 
},
  Approved: {
 bgClass: 'bg-success-subtle text-success-emphasis border-success-subtle',
icon: 'solar:check-circle-bold' 
},
  Rejected: {
 bgClass: 'bg-danger-subtle text-danger-emphasis border-danger-subtle',
icon: 'solar:close-circle-bold' 
},
  default: {
 bgClass: 'bg-secondary-subtle text-secondary-emphasis border-secondary-subtle',
icon: 'solar:question-circle-bold' 
}
}

export const getPremiumStatus = (s) => PREMIUM_STATUS_MAP[s] ?? PREMIUM_STATUS_MAP.default

export const normalizeEmployeeGroup = (group) => {
  if (Array.isArray(group)) return group.filter(Boolean)
  if (!group || typeof group !== 'object') return []

  return Object.values(group)
    .flatMap((value) => (Array.isArray(value) ? value : value ? [value] : []))
    .filter(Boolean)
}

// Legacy compatibility
const STATUS_MAP = {
  Pending: {
 bg: 'warning',
text: 'dark',
icon: 'solar:clock-circle-broken' 
},
  Approved: {
 bg: 'success',
text: 'white',
icon: 'solar:check-circle-broken' 
},
  Rejected: {
 bg: 'danger',
text: 'white',
icon: 'solar:close-circle-broken' 
},
  default: {
 bg: 'secondary',
text: 'white',
icon: 'solar:question-circle-broken' 
},
}
export const getStatus = (s) => STATUS_MAP[s] ?? STATUS_MAP.default

const getInitials = (name) => {
  if (!name) return '—'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const getAvatarStyle = (name, id) => {
  const colors = [
    {
 bg: '#e0f2fe',
text: '#0369a1' 
}, // Cyan / Sky
    {
 bg: '#f3e8ff',
text: '#6b21a8' 
}, // Purple
    {
 bg: '#e0e7ff',
text: '#3730a3' 
}, // Indigo
    {
 bg: '#dcfce7',
text: '#166534' 
}, // Emerald / Green
    {
 bg: '#ffedd5',
text: '#9a3412' 
}, // Orange / Amber
    {
 bg: '#fce7f3',
text: '#9d174d' 
}, // Pink
  ]
  const hash = (name || id || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colors[hash % colors.length]
}

const SignatoryActionButton = ({ variant, icon, label, disabled, onClick }) => {
  let customClass = ''
  if (variant === 'success') {
    customClass = 'btn-action-approve'
  } else if (variant === 'danger') {
    customClass = 'btn-action-reject'
  } else if (variant === 'outline-success') {
    customClass = 'btn-action-override-approve'
  } else if (variant === 'outline-danger') {
    customClass = 'btn-action-override-reject'
  }

  return (
    <Button
      size="sm"
      variant="none"
      className={`d-inline-flex align-items-center gap-2 px-2.5 py-1 ${customClass}`}
      disabled={disabled}
      onClick={onClick}
      style={{
        fontSize: 10.5,
        fontWeight: '500',
        borderRadius: '6px'
      }}
    >
      <IconifyIcon icon={icon} className="fs-12" />
      {label}
    </Button>
  )
}

const EmployeeRow = ({ emp, uiPermissions, onAction, actionLoading, isMultiApprover }) => {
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

  const hasActions = showApproveBtn || showRejectBtn || showOverrideApproveBtn || showOverrideRejectBtn
  const shouldShowBadge = displayStatus && (!hasActions || displayStatus !== 'Pending')

  const approveBtnLabel = 'Approve'
  const rejectBtnLabel = 'Reject'
  const approveAction = 'approve'
  const rejectAction = 'reject'

  const recordHistoryModal = useModal()
  
  const initials = getInitials(approver.full_name)
  const avatarStyle = getAvatarStyle(approver.full_name, approver.id)
  const badgeConfig = getPremiumStatus(displayStatus)

  return (
    <>
      <style>{`
        .btn-action-approve {
          background-color: #10b981 !important;
          color: #ffffff !important;
          border: 1px solid #059669 !important;
          font-weight: 500 !important;
          padding: 6px 14px !important;
          transition: all 0.15s ease-in-out;
        }
        .btn-action-approve:hover:not(:disabled) {
          background-color: #059669 !important;
          border-color: #047857 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(16, 185, 129, 0.15);
        }
        .btn-action-reject {
          background-color: #ffffff !important;
          color: #ef4444 !important;
          border: 1px solid #fca5a5 !important;
          font-weight: 500 !important;
          padding: 6px 14px !important;
          transition: all 0.15s ease-in-out;
        }
        .btn-action-reject:hover:not(:disabled) {
          background-color: #fef2f2 !important;
          border-color: #f87171 !important;
          color: #dc2626 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(239, 68, 68, 0.05);
        }
        .btn-action-override-approve {
          background-color: #3b82f6 !important;
          color: #ffffff !important;
          border: 1px solid #2563eb !important;
          font-weight: 500 !important;
          padding: 6px 14px !important;
          transition: all 0.15s ease-in-out;
        }
        .btn-action-override-approve:hover:not(:disabled) {
          background-color: #2563eb !important;
          border-color: #1d4ed8 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(59, 130, 246, 0.15);
        }
        .btn-action-override-reject {
          background-color: #ffffff !important;
          color: #d97706 !important;
          border: 1px solid #fcd34d !important;
          font-weight: 500 !important;
          padding: 6px 14px !important;
          transition: all 0.15s ease-in-out;
        }
        .btn-action-override-reject:hover:not(:disabled) {
          background-color: #fffbeb !important;
          border-color: #fbbf24 !important;
          color: #b45309 !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(217, 119, 6, 0.05);
        }
      `}</style>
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
          {shouldShowBadge ? (
            <span className={`badge ${badgeConfig.bgClass} border d-flex align-items-center gap-1 py-1 px-2`} style={{
              fontSize: 10,
              fontWeight: 500,
              borderRadius: 6
            }}>
              <IconifyIcon icon={badgeConfig.icon} className="fs-12" />
              {displayStatus}
            </span>
          ) : (
            !hasActions && (
              <span className="text-muted" style={{ fontSize: 11 }}>
                —
              </span>
            )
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
