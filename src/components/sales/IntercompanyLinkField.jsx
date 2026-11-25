'use client'

import Link from 'next/link'
import { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import { otherSide } from './intercompanyHelpers'

/** The mirrored document in the sister company, as one details field. Renders nothing for ordinary documents. */
const IntercompanyLinkField = ({ summary, xl = 4, lg = 4 }) => {
  const side = otherSide(summary)
  if (!side) return null
  // The buyer document's own status, unless the link itself needs saying (waiting, cancelled, needs attention).
  const status = ['AWAITING_GRN', 'CANCELLED', 'EXCEPTION'].includes(summary.link_status) ? summary.link_status : summary.status
  return (
    <DetailsField label={`${side.label} · ${side.company}`} xl={xl} lg={lg}>
      <div className="d-flex align-items-center gap-2 flex-wrap fs-13">
        {side.href
          ? <Link href={side.href} className="fw-semibold font-monospace">{side.number}</Link>
          : <span className="fw-semibold text-muted">{side.number}</span>}
        {status && <StatusBadge value={status} />}
      </div>
      {summary.message && <div className="fs-12 text-danger mt-1">{summary.message}</div>}
    </DetailsField>
  )
}

export default IntercompanyLinkField
