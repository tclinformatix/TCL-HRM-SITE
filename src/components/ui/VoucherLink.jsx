'use client'

import Link from 'next/link'
import { Badge, OverlayTrigger, Tooltip } from 'react-bootstrap'

/**
 * The accounting voucher a stock / purchase document raised, with where it stands in the
 * maker-checker flow. Documents create their voucher SUBMITTED; Finance verifies and posts it.
 * Until then the document's stock effect is real but not yet in the general ledger.
 */
const STATES = {
  SUBMITTED: { bg: 'warning', text: 'dark', label: 'Awaiting posting', tip: 'Created by this document and waiting for Finance to verify and post it. Stock has moved; the ledger has not.' },
  RESUBMITTED: { bg: 'warning', text: 'dark', label: 'Awaiting posting', tip: 'Corrected and sent back for verification and posting.' },
  DRAFT: { bg: 'secondary', label: 'Returned to Finance', tip: 'A verifier sent it back to fix an account or cost center. Amounts come from this document and cannot change.' },
  POSTED: { bg: 'success', label: 'Posted', tip: 'Verified and posted to the general ledger.' },
  ARCHIVED: { bg: 'dark', label: 'Archived', tip: 'The document was reversed before this voucher was posted, so it was withdrawn and will never post.' },
  REVERSED: { bg: 'danger', label: 'Reversed', tip: 'Posted and later reversed by a reversing entry.' },
}

/** Status alone, for tables and panels. */
export const VoucherStatusBadge = ({ status, className = 'fs-11' }) => {
  if (!status) return null
  const state = STATES[String(status).toUpperCase()]
  if (!state) return <Badge bg="secondary" className={className}>{status}</Badge>
  return (
    <OverlayTrigger placement="top" overlay={<Tooltip>{state.tip}</Tooltip>}>
      <Badge bg={state.bg} text={state.text} className={className} style={{ cursor: 'help' }}>{state.label}</Badge>
    </OverlayTrigger>
  )
}

const VoucherLink = ({ entryId, docNo, status, company, href }) => {
  if (!entryId) return <span className="text-muted fs-13">—</span>
  return (
    <span className="d-inline-flex align-items-center gap-2 flex-wrap">
      <Link
        href={href || `/accounting/voucher-details/${entryId}/?comp=${company || ''}`}
        className="text-primary fw-semibold font-monospace fs-13"
        target="_blank"
        rel="noopener noreferrer"
      >
        {docNo || 'View voucher'}
      </Link>
      <VoucherStatusBadge status={status} />
    </span>
  )
}

export default VoucherLink
