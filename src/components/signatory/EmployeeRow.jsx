import { Badge } from 'react-bootstrap'
import Button from '@/components/AppButton';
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

  const { bg, text, icon } = getStatus(displayStatus)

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
          {approver.comments && (
            <div
              className={`small mt-1 p-1 px-2 rounded-2 ${
                empStatus === 'Rejected'
                  ? 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-10 fw-medium'
                  : 'text-muted bg-light border'
              }`}
              style={{ fontSize: 11, width: 'fit-content' }}>
              <IconifyIcon icon={empStatus === 'Rejected' ? 'solar:info-circle-broken' : 'solar:notes-broken'} className="" width={12} />
              {approver.comments}
            </div>
          )}
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {showApproveBtn && (
            <Button
              size="sm"
              variant="success"
              disabled={actionLoading}
              onClick={() => onAction(approveAction, emp.pk)}
              style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
              <IconifyIcon icon="solar:check-circle-broken" className="" />
              {approveBtnLabel}
            </Button>
          )}

          {showRejectBtn && (
            <Button
              size="sm"
              variant="danger"
              disabled={actionLoading}
              onClick={() => onAction(rejectAction, emp.pk)}
              style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
              <IconifyIcon icon="solar:close-circle-broken" className="" />
              {rejectBtnLabel}
            </Button>
          )}

          {/* Override buttons based entirely on API can_override */}
          <>
            {showOverrideApproveBtn && (
              <Button
                size="sm"
                variant="success"
                disabled={actionLoading}
                onClick={() => onAction('overrideApprove', emp.pk)}
                style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
                <IconifyIcon icon="solar:check-circle-broken" className="" />
                Override Approve
              </Button>
            )}
            {showOverrideRejectBtn && (
              <Button
                size="sm"
                variant="danger"
                disabled={actionLoading}
                onClick={() => onAction('overrideReject', emp.pk)}
                style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5 }}>
                <IconifyIcon icon="solar:close-circle-broken" className="" />
                Override Reject
              </Button>
            )}
          </>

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
