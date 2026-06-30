'use client'

import PageTitle from '@/components/ui/PageTitle'
import InfoAlert from '@/components/ui/InfoAlert'
import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * ComingSoon — placeholder for Planning & Forecasting routes whose tier is not built yet.
 * Keeps the sidebar links live (no 404s) and tells the user which release delivers the screen.
 */
const ComingSoon = ({ title, tier, description }) => (
  <>
    <PageTitle title={title} />
    <Card className="border">
      <CardBody className="text-center py-5">
        <IconifyIcon icon="solar:rocket-2-broken" className="text-primary mb-3" style={{ fontSize: 48 }} />
        <h5 className="fw-semibold">{title}</h5>
        <p className="text-muted mb-3">{description || 'This screen is part of a later build phase.'}</p>
        <div className="d-flex justify-content-center">
          <InfoAlert variant="info" className="mb-0 d-inline-flex">
            Available in {tier || 'a later release'}.
          </InfoAlert>
        </div>
      </CardBody>
    </Card>
  </>
)

export default ComingSoon
