'use client'

import { Col, Row } from 'react-bootstrap'
import StatTile from '@/components/dashboard/StatTile'
import DeltaBadge from '@/components/dashboard/DeltaBadge'

/**
 * The grouped KPI rail's two building blocks, shared by the Procurement and
 * Inventory rails so both read the same: a small uppercase group heading with
 * a hint, and a compact `StatTile` whose delta sits inside its caption.
 */

export const KpiGroup = ({ label, hint, children }) => (
  <div className="mb-2">
    <div className="d-flex align-items-baseline gap-2 mb-1 px-1" style={{ minWidth: 0 }}>
      <span className="text-muted text-uppercase fw-semibold flex-shrink-0"
            style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
        {label}
      </span>
      <span className="text-muted d-none d-xxl-inline text-truncate" style={{ fontSize: '0.64rem' }}>
        {hint}
      </span>
    </div>
    <Row className="g-2">{children}</Row>
  </div>
)

/** Delta inside the caption, as on the Finance rail -- a sibling badge escapes the tile. */
export const KpiTile = ({ change, sub, ...tile }) => (
  <Col xs={6} sm={4} lg={3} xl={6} xxl={3}>
    <StatTile
      compact
      {...tile}
      sub={change ? (
        <span className="d-flex align-items-center gap-1" style={{ minWidth: 0 }}>
          <DeltaBadge delta={change} className="flex-shrink-0" />
          <span className="text-truncate">{sub}</span>
        </span>
      ) : sub}
    />
  </Col>
)
