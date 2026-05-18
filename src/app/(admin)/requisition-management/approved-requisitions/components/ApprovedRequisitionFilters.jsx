'use client'

import { Row, Col, Card, CardBody, Form, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * ApprovedRequisitionFilters
 *
 * Renders the filter card for Approved Requisitions.
 * Features ONLY Approval Date From and Approval Date To filters.
 * Permanent Reset button.
 */
const ApprovedRequisitionFilters = ({
  filters,
  onFilterChange,
  onClearFilters,
  canAuditViewModel = false,
  onOpenHistory,
}) => {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          {/* Approval Date From */}
          <Col xs={12} sm={6} md={3}>
            <Form.Group>
              <Form.Label className="mb-1 small text-muted fw-medium">Approval Date From</Form.Label>
              <Form.Control
                type="date"
                id="approval-date-from"
                value={filters.approval_date_from || ''}
                onChange={(e) => onFilterChange('approval_date_from', e.target.value)}
                style={{ height: 38 }}
              />
            </Form.Group>
          </Col>

          {/* Approval Date To */}
          <Col xs={12} sm={6} md={3}>
            <Form.Group>
              <Form.Label className="mb-1 small text-muted fw-medium">Approval Date To</Form.Label>
              <Form.Control
                type="date"
                id="approval-date-to"
                value={filters.approval_date_to || ''}
                onChange={(e) => onFilterChange('approval_date_to', e.target.value)}
                style={{ height: 38 }}
              />
            </Form.Group>
          </Col>

          {/* Action Buttons */}
          <Col className="d-flex justify-content-end gap-2 pb-1">
            <Button variant="outline-secondary" size="sm" onClick={onClearFilters}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canAuditViewModel && (
              <Button variant="secondary" size="sm" onClick={onOpenHistory}>
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default ApprovedRequisitionFilters
