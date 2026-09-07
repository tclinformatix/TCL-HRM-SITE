'use client'

import { Form } from 'react-bootstrap'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { normaliseApprovalActions } from '@/utils/approvalActions'

/**
 * The Approve/Reject confirmation, wired to `useInlineApproval`.
 *
 * The dialog is the same wherever a decision is offered, so it is written once
 * and driven entirely by the hook's state. That matters beyond tidiness: the
 * comment box is REQUIRED on rejection for most workflows, and a second copy of
 * this dialog is the obvious place for that rule to be forgotten -- the engine
 * would then answer 400 to a rejection the user believed they had submitted.
 *
 * `nameOf` exists because the two callers name a row differently: an approval
 * queue row carries a composed `title`, a leave row carries the employee's
 * `name` and dates. Neither is wrong, and hardcoding either here would print an
 * empty confirmation for the other.
 *
 * @param {object}   decision  the object returned by `useInlineApproval`
 * @param {function} [nameOf]  `(row) => string` for the highlighted item name
 */
const ApprovalDecisionModal = ({ decision, nameOf }) => {
  const { pending, comments, submitting, error, setComments, close, confirm } = decision
  const rejecting = pending?.verb === 'reject'
  const commentRequired = Boolean(
    rejecting && normaliseApprovalActions(pending?.row)?.commentRequiredOnReject,
  )

  return (
    <ActionConfirmModal
      show={Boolean(pending)}
      onHide={close}
      onConfirm={confirm}
      actionName={rejecting ? 'Reject' : 'Approve'}
      variant={rejecting ? 'danger' : 'success'}
      icon={rejecting ? 'solar:close-circle-broken' : 'solar:check-circle-broken'}
      itemName={(nameOf ? nameOf(pending?.row) : pending?.row?.title) || ''}
      message={
        rejecting
          ? 'This sends the request back to whoever raised it.'
          : 'This passes the request to the next approver, or completes it if you are the last.'
      }
      submitting={submitting}
      error={error}>
      <Form.Group className="mt-3 text-start">
        <Form.Label style={{ fontSize: '0.8rem' }}>
          Comment
          {commentRequired && <span className="text-danger"> *</span>}
        </Form.Label>
        <Form.Control
          as="textarea"
          rows={2}
          value={comments}
          autoFocus
          placeholder={rejecting
            ? 'Why is this being sent back?'
            : 'Optional note for the record'}
          onChange={(event) => setComments(event.target.value)}
        />
      </Form.Group>
    </ActionConfirmModal>
  )
}

export default ApprovalDecisionModal
