'use client'

import Link from 'next/link'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * A link from an HRM record to the ERP voucher it produced.
 *
 * Used from loans, advances and payroll runs, so the rules about what a voucher looks like
 * live here once. Two of those rules are worth knowing:
 *
 * ERP addresses a voucher by its **journal entry id**, not by the document number a human
 * reads. A reference with a number but no id is shown as plain text rather than a link that
 * goes nowhere — that happens for legacy backfilled disbursements, which deliberately have
 * no voucher at all.
 *
 * A REVERSED voucher still exists and is still worth opening: reversal posts a mirror entry
 * rather than deleting anything, and the pair is the audit trail. So it renders muted but
 * remains a link, unlike FAILED, which has no entry to open.
 */

const STATUS_META = {
  // Raised in ERP and balanced, but not yet in the ledger — finance posts payroll vouchers
  // deliberately, so this is where one rests for most of its life. It had no entry here and
  // fell through to POSTED's, which told the reader the money was in the ledger when it was
  // not; the two facts are exactly what these badges exist to tell apart.
  SUBMITTED: { variant: 'warning', icon: 'solar:clock-circle-bold', label: 'Awaiting posting' },
  POSTED: { variant: 'success', icon: 'solar:check-circle-bold', label: 'Posted' },
  REVERSED: { variant: 'secondary', icon: 'solar:undo-left-round-bold', label: 'Reversed' },
  // Undone before it was ever posted: archived in ERP, no mirror voucher, no GL effect.
  CANCELLED: { variant: 'secondary', icon: 'solar:close-circle-bold', label: 'Cancelled' },
  FAILED: { variant: 'danger', icon: 'solar:danger-triangle-bold', label: 'Failed' },
}

export const voucherHref = (voucher, companyId) => {
  if (!voucher?.journal_entry_id) return null
  const query = companyId ? `?comp=${encodeURIComponent(companyId)}` : ''
  return `/accounting/voucher-details/${voucher.journal_entry_id}${query}`
}

const VoucherLink = ({
  voucher,
  companyId = null,
  showStatus = true,
  emptyLabel = '—',
  className = '',
}) => {
  if (!voucher) {
    return <span className={`text-muted ${className}`}>{emptyLabel}</span>
  }

  const meta = STATUS_META[voucher.status] || STATUS_META.POSTED
  const href = voucherHref(voucher, companyId)

  // A failed posting has no voucher to open. Show why instead of a dead link — the message
  // is ERP's own and names the account to set or the employees to assign.
  if (voucher.status === 'FAILED') {
    return (
      <span className={`d-inline-flex align-items-center gap-1 ${className}`}>
        <Badge bg="danger-subtle" className="text-danger fw-semibold">
          <IconifyIcon icon={meta.icon} className="me-1" />
          Not posted
        </Badge>
        {voucher.last_error && (
          <small className="text-danger text-truncate" style={{ maxWidth: '28rem' }}
            title={voucher.last_error}>
            {voucher.last_error}
          </small>
        )}
      </span>
    )
  }

  const body = (
    <>
      <span className="font-monospace fw-semibold">{voucher.voucher_no || 'Voucher'}</span>
      {showStatus && (
        <Badge bg={`${meta.variant}-subtle`} className={`text-${meta.variant} fw-semibold ms-1`}>
          {meta.label}
        </Badge>
      )}
    </>
  )

  if (!href) {
    return <span className={`d-inline-flex align-items-center gap-1 ${className}`}>{body}</span>
  }

  return (
    <Link
      href={href}
      className={`d-inline-flex align-items-center gap-1 text-decoration-none ${className}`}
      title={`Open voucher ${voucher.voucher_no || ''} in Accounting`}>
      <IconifyIcon icon="solar:file-text-broken" className="text-primary" />
      {body}
      <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-11 text-muted" />
    </Link>
  )
}

export default VoucherLink
