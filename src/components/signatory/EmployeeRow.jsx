import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'

const STATUS_MAP = {
  Pending: { bg: 'warning', text: 'dark', icon: 'solar:clock-circle-broken' },
  Approved: { bg: 'success', text: 'white', icon: 'solar:check-circle-broken' },
  Rejected: { bg: 'danger', text: 'white', icon: 'solar:close-circle-broken' },
  default: { bg: 'secondary', text: 'white', icon: 'solar:question-circle-broken' },
}
export const getStatus = (s) => STATUS_MAP[s] ?? STATUS_MAP.default

const EmployeeRow = ({ emp, layerStatus, canAct, actionMessage, canOverride, isTaskRejected, uiPermissions, onAction, actionLoading, allowReversion }) => {
  const approver = emp.sequence_approver_informtion ?? {}
  const empStatus = emp.status
  const isLayerPending = layerStatus === 'Pending'

  const isTimeLimitRevert = canAct && actionMessage?.includes('change decision within time limit')
  const isOverrideLower = canAct && actionMessage?.includes('override permission')

  const showRealStatus = isLayerPending || empStatus === 'Approved' || empStatus === 'Rejected'
  const displayStatus = showRealStatus ? empStatus : null
  const { bg, text, icon } = getStatus(displayStatus)

  // Time-limit revert: only the opposite button is meaningful
  const showApproveBtn = canAct && uiPermissions.canApprove && (isTimeLimitRevert ? empStatus === 'Rejected' : displayStatus !== 'Approved')
  const showRejectBtn = canAct && uiPermissions.canReject && (isTimeLimitRevert ? empStatus === 'Approved' : displayStatus !== 'Rejected')

  const approveBtnLabel = isTimeLimitRevert ? 'Change to Approve' : 'Approve'
  const rejectBtnLabel = isTimeLimitRevert ? 'Change to Reject' : 'Reject'

  const recordHistoryModal = useModal()

  return (
    <>
      <div className="d-flex align-items-center justify-content-between gap-2 py-1">
        <div className="min-w-0">
          <div className="fw-medium lh-sm text-truncate" style={{ fontSize: 13 }}>
            {approver.full_name || '—'}
          </div>
          <div className="text-muted" style={{ fontSize: 11 }}>
            ID: {approver.id}
          </div>
          {approver.comments && <div className="text-muted small">Comment: {approver.comments}</div>}
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {showApproveBtn && (
            <Button
              size="sm"
              variant="success"
              disabled={actionLoading}
              onClick={() => onAction('approve', emp.pk)}
              style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
              <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
              {approveBtnLabel}
            </Button>
          )}

          {showRejectBtn && (
            <Button
              size="sm"
              variant="danger"
              disabled={actionLoading}
              onClick={() => onAction('reject', emp.pk)}
              style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
              <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
              {rejectBtnLabel}
            </Button>
          )}

          {/* Last-layer override — only shown on the override-eligible employee's own row */}
          {!(showApproveBtn || showRejectBtn) && canOverride && uiPermissions.canOverride && (
            <>
              {/* Only show Override Approve if not already approved, OR if rejected and we allow reversion */}
              {(layerStatus === 'Pending' || (layerStatus === 'Rejected' && allowReversion)) && (
                <Button
                  size="sm"
                  variant="success"
                  disabled={actionLoading}
                  onClick={() => onAction('overrideApprove', null)}
                  style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
                  <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                  Override Approve
                </Button>
              )}
              {/* Only show Override Reject if not already rejected, OR if approved and we allow reversion */}
              {!isTaskRejected && (layerStatus === 'Pending' || (layerStatus === 'Approved' && allowReversion)) && (
                <Button
                  size="sm"
                  variant="danger"
                  disabled={actionLoading}
                  onClick={() => onAction('overrideReject', null)}
                  style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
                  <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                  Override Reject
                </Button>
              )}
            </>
          )}

          {displayStatus ? (
            <Badge bg={bg} text={text} className="d-flex align-items-center gap-1" style={{ fontSize: 10 }}>
              <IconifyIcon icon={icon} /> {displayStatus}
            </Badge>
          ) : (
            <span className="text-muted" style={{ fontSize: 11 }}>
              —
            </span>
          )}

          {uiPermissions.canAuditView && (
            <Button
              size="sm"
              disabled={actionLoading}
              onClick={recordHistoryModal.show}
              title="View History"
              className="rounded-pill"
              style={{ fontSize: 10, padding: '2px 4px', lineHeight: 1.5, backgroundColor: '#C0C0C0', borderColor: '#C0C0C0', color: '#fff' }}>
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
