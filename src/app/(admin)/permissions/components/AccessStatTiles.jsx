'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Compact KPI row for the access-control pages.
 *
 * @param {Array} stats - [{ label, value, icon, variant, onClick, hint }]
 */
const AccessStatTiles = ({ stats = [] }) => {
  if (!stats.length) return null

  return (
    <Row className="g-2 mb-3">
      {stats.map((stat) => (
        <Col key={stat.label} xs={6} md={3}>
          <Card
            className={`border-0 shadow-sm h-100 ${stat.onClick ? 'cursor-pointer' : ''}`}
            onClick={stat.onClick}>
            <CardBody className="p-3 d-flex align-items-center gap-3">
              <div
                className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                style={{
                  width: 40,
                  height: 40,
                  backgroundColor: `rgba(var(--bs-${stat.variant || 'primary'}-rgb), 0.12)`,
                }}>
                <IconifyIcon
                  icon={stat.icon || 'solar:chart-2-broken'}
                  className={`fs-20 text-${stat.variant || 'primary'}`}
                />
              </div>
              <div className="overflow-hidden">
                <div className="fw-bold fs-20 text-dark lh-1">{stat.value ?? 0}</div>
                <div className="text-muted fs-12 text-truncate" title={stat.hint || stat.label}>
                  {stat.label}
                </div>
              </div>
            </CardBody>
          </Card>
        </Col>
      ))}
    </Row>
  )
}

export default AccessStatTiles
