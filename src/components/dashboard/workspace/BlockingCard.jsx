'use client'

import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * A tab that cannot render yet, and why -- "choose a company", "this company is
 * not known to ERP". Warning-toned, because it is a state to act on, not an
 * error in the page.
 */
const BlockingCard = ({ icon, title, children }) => (
  <Card className="border-warning-subtle bg-warning-subtle">
    <CardBody className="d-flex align-items-start gap-2">
      <IconifyIcon icon={icon} className="text-warning-emphasis fs-20 flex-shrink-0" />
      <div style={{ fontSize: '0.8rem' }}>
        <div className="fw-semibold text-warning-emphasis">{title}</div>
        <div className="text-body-secondary mt-1">{children}</div>
      </div>
    </CardBody>
  </Card>
)

export default BlockingCard
