import { Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * A universal panel that evaluates generic workflow conditions to render appropriate
 * action buttons like Submit, Resubmit, and Reverse/Cancel.
 */
const WorkflowActionPanel = ({
  status,
  resubmitable,
  uiPermissions,
  onAction,
  disableSubmit = false,
  loadingAction = false,
  reverseLabel = 'Reverse',
  submitLabel = 'Submit',
  resubmitLabel = 'Resubmit',
  children,
}) => {
  // Common global status conditions
  const isDraft = status === 'DRAFT' || status === 'Draft' || status === 'Rejected' || status === 'REJECTED'
  const isApproved = status === 'POSTED' || status === 'Approved' || status === 'APPROVED'
  const isRejected = status === 'Rejected' || status === 'REJECTED'

  // If status is Rejected, it's always considered a resubmission state globally
  const effectiveResubmitable = resubmitable || isRejected

  return (
    <div className="d-flex gap-2">
      {/* Any prepend injected actions (like Export) */}
      {children}

      {/* Global Submit Condition: Must be draft, allowed to submit, not resubmitable */}
      {!effectiveResubmitable && uiPermissions.canSubmit && isDraft && (
        <Button variant="success" disabled={loadingAction || disableSubmit} onClick={() => onAction('submit')}>
          <IconifyIcon icon="solar:check-circle-broken" className="me-1" /> {submitLabel}
        </Button>
      )}

      {/* Global Resubmit Condition: Must be draft, allowed to resubmit, is flagged resubmitable */}
      {effectiveResubmitable && uiPermissions.canResubmit && isDraft && (
        <Button variant="primary" disabled={loadingAction || disableSubmit} onClick={() => onAction('resubmit')}>
          <IconifyIcon icon="solar:restart-broken" className="me-1" /> {resubmitLabel}
        </Button>
      )}

      {/* Global Reverse/Cancel Condition: Must be approved/posted, allowed to override */}
      {isApproved && uiPermissions.canOverride && (
        <Button variant="info" disabled={loadingAction} onClick={() => onAction('reverse')}>
          <IconifyIcon icon="solar:restart-broken" className="me-1" /> {reverseLabel}
        </Button>
      )}
    </div>
  )
}

export default WorkflowActionPanel
