import { Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'

export const STATUS_MAP = {
  Pending: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    color: '#b45309',
    border: '1px solid rgba(245, 158, 11, 0.2)',
    icon: 'solar:clock-circle-broken',
  },
  Approved: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    color: '#047857',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    icon: 'solar:check-circle-broken',
  },
  Rejected: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    color: '#b91c1c',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    icon: 'solar:close-circle-broken',
  },
  default: {
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    color: '#64748b',
    border: '1px solid rgba(148, 163, 184, 0.2)',
    icon: 'solar:question-circle-broken',
  },
}

export const getStatus = (s, isLayerLevel = false) => {
  const base = STATUS_MAP[s] ?? STATUS_MAP.default
  if (isLayerLevel) {
    return base
  }
  let bg = base.backgroundColor
  if (s === 'Pending') {
    bg = 'rgba(245, 158, 11, 0.06)'
  } else if (s === 'Approved') {
    bg = 'rgba(16, 185, 129, 0.06)'
  } else if (s === 'Rejected') {
    bg = 'rgba(239, 68, 68, 0.06)'
  } else {
    bg = 'rgba(148, 163, 184, 0.06)'
  }
  return {
    ...base,
    backgroundColor: bg,
  }
}

export const getBadgeStyle = (status, isLayerLevel = false) => {
  const styleData = getStatus(status, isLayerLevel)
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    borderRadius: '4px',
    padding: '4px 10px',
    fontSize: isLayerLevel ? 11 : 10,
    fontWeight: isLayerLevel ? 600 : 500,
    backgroundColor: styleData.backgroundColor,
    color: styleData.color,
    border: styleData.border,
  }
}

const SignatoryActionButton = ({ variant, icon, label, disabled, onClick }) => (
  <Button
    size="sm"
    variant={variant}
    className="d-inline-flex align-items-center gap-1"
    disabled={disabled}
    onClick={onClick}
    style={{
      fontSize: 10,
      padding: '2px 6px',
      lineHeight: 1.5,
    }}>
    <IconifyIcon icon={icon} style={{ marginTop: '2px' }} />
    {label}
  </Button>
)

const getInitials = (name) => {
  if (!name) return '—'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 0) return '—'
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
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

  const styleData = getStatus(displayStatus)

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
  const shouldShowBadge = displayStatus && !hasActions

  const approveBtnLabel = 'Approve'
  const rejectBtnLabel = 'Reject'
  const approveAction = 'approve'
  const rejectAction = 'reject'

  const recordHistoryModal = useModal()

  return (
    <>
      <div className="d-flex align-items-center justify-content-between gap-2 py-1">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <div
            className="rounded-circle d-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
            style={{
              width: 36,
              height: 36,
              fontSize: 13,
              backgroundColor: '#f1f5f9',
              color: '#64748b',
              border: '1px solid #e2e8f0',
            }}>
            {getInitials(approver.full_name)}
          </div>
          <div className="min-w-0">
            <div
              className="lh-sm text-truncate"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#1e293b',
              }}>
              {approver.full_name || '—'}
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 400,
                color: '#94a3b8',
              }}>
              ID: {approver.id}
            </div>
            {approver.comments && (
              <div
                className={`small mt-1 p-1 px-2 rounded-2 ${empStatus === 'Rejected'
                  ? 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-10 fw-medium'
                  : 'text-muted bg-light border'
                  }`}
                style={{
                  fontSize: 11,
                  width: 'fit-content',
                }}>
                <IconifyIcon icon={empStatus === 'Rejected' ? 'solar:info-circle-broken' : 'solar:notes-broken'} className="me-2" width={12} />
                {`Comment: ${approver.comments}`}
              </div>
            )}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {showApproveBtn && (
            <SignatoryActionButton
              variant="success"
              icon="solar:check-circle-broken"
              label={approveBtnLabel}
              disabled={actionLoading}
              onClick={() => onAction(approveAction, emp.pk)}
            />
          )}

          {showRejectBtn && (
            <SignatoryActionButton
              variant="danger"
              icon="solar:close-circle-broken"
              label={rejectBtnLabel}
              disabled={actionLoading}
              onClick={() => onAction(rejectAction, emp.pk)}
            />
          )}

          {/* Override buttons based entirely on API can_override */}
          <>
            {showOverrideApproveBtn && (
              <SignatoryActionButton
                variant="success"
                icon="solar:check-circle-broken"
                label="Override Approve"
                disabled={actionLoading}
                onClick={() => onAction('overrideApprove', emp.pk)}
              />
            )}
            {showOverrideRejectBtn && (
              <SignatoryActionButton
                variant="danger"
                icon="solar:close-circle-broken"
                label="Override Reject"
                disabled={actionLoading}
                onClick={() => onAction('overrideReject', emp.pk)}
              />
            )}
          </>

          {shouldShowBadge ? (
            <span
              style={getBadgeStyle(displayStatus, false)}>
              <IconifyIcon icon={styleData.icon} /> {displayStatus}
            </span>
          ) : !hasActions ? (
            <span
              className="text-secondary"
              style={{
                fontSize: 11,
              }}>
              —
            </span>
          ) : null}

          {uiPermissions.canAuditView && (
            <Button
              size="sm"
              disabled={actionLoading}
              onClick={recordHistoryModal.show}
              title="View History"
              className="rounded-pill"
              style={{
                fontSize: 10,
                padding: '2px 4px',
                lineHeight: 1.5,
                backgroundColor: '#C0C0C0',
                borderColor: '#C0C0C0',
                color: '#fff',
              }}>
              <IconifyIcon icon="solar:info-circle-broken" style={{ color: '#000' }} />
            </Button>
          )}
        </div>
      </div>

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
