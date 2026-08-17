'use client'

import { Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

/**
 * What the applicant has raised that is not yet money — drafts they still have
 * to submit, and submissions waiting on an approver.
 *
 * Kept apart from the settled history deliberately: a draft nobody has been
 * asked to look at and a loan that was repaid years ago are different problems,
 * and listing them together is what makes the existing request table hard to
 * act on. The controls follow the record's own `can_edit` / `can_submit` /
 * `can_delete` flags, which the backend sets from the status, so this cannot
 * offer an action the server will refuse.
 *
 * View is the exception — it is always offered, because a request that is with
 * an approver is exactly the one whose signatory chain the applicant wants to
 * read, and that is the row with no other action available.
 */
const PendingRequestsTab = ({
  rows = [],
  loading = false,
  busyId = null,
  onEdit,
  onSubmit,
  onDelete,
  onView,
  canUpdate = false,
  canSubmit = false,
  canDelete = false,
  emptyMessage = 'Nothing awaiting approval. Anything you apply for shows up here until it is decided.',
}) => {
  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading your requests…
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="text-center py-5 text-muted fs-13">
        <IconifyIcon icon="solar:inbox-line-broken" className="fs-32 text-muted d-block mx-auto mb-2" />
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="border rounded overflow-hidden">
      <div className="table-responsive">
        <Table hover className="mb-0 align-middle fs-13">
          <thead className="table-light">
            <tr>
              <th style={{ width: '56px' }}>#</th>
              <th>Type</th>
              <th>Applied</th>
              <th className="text-end">Amount</th>
              <th className="text-end">Per Period</th>
              <th style={{ width: '140px' }}>Status</th>
              <th style={{ width: '300px' }} className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const busy = busyId === row.id
              return (
                <tr key={row.id}>
                  <td className="text-muted">{index + 1}</td>
                  <td className="fw-medium">{row.loan_type || row.purpose_display || '—'}</td>
                  <td>{formatDate(row.loan_date || row.advance_date, '—')}</td>
                  <td className="text-end font-monospace fw-semibold">
                    {formatCurrency(row.loan_amount ?? row.advance_amount)}
                  </td>
                  <td className="text-end font-monospace text-muted">
                    {formatCurrency(row.installment_amount)}
                    <small className="d-block">
                      × {row.total_installments ?? row.recovery_installments ?? 0}
                    </small>
                  </td>
                  <td>
                    <StatusBadge value={row.status} status_display={row.status_display} />
                  </td>
                  {/* Destructive leftmost, neutral in the middle, the forward
                      action rightmost — so the button nearest the thumb is the
                      one that moves the request on, not the one that bins it. */}
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      {canDelete && row.can_delete && (
                        <AppButton
                          variant="soft-danger"
                          size="sm"
                          icon="solar:trash-bin-trash-broken"
                          disabled={busy}
                          onClick={() => onDelete?.(row)}>
                          Delete
                        </AppButton>
                      )}
                      <AppButton
                        variant="soft-secondary"
                        size="sm"
                        icon="solar:eye-broken"
                        disabled={busy}
                        onClick={() => onView?.(row)}>
                        View
                      </AppButton>
                      {canUpdate && row.can_edit && (
                        <AppButton
                          variant="soft-secondary"
                          size="sm"
                          icon="solar:pen-broken"
                          disabled={busy}
                          onClick={() => onEdit?.(row)}>
                          Edit
                        </AppButton>
                      )}
                      {canSubmit && row.can_submit && (
                        <AppButton
                          variant="soft-primary"
                          size="sm"
                          icon="solar:plain-broken"
                          loading={busy}
                          disabled={busy}
                          onClick={() => onSubmit?.(row)}>
                          Submit
                        </AppButton>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </div>
    </div>
  )
}

export default PendingRequestsTab
