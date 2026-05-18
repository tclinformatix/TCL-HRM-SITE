'use client'

import { Row, Col, Card, CardBody, Form, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

/**
 * ApprovedRequisitionFilters
 *
 * Renders the filter card for Approved Requisitions.
 * Features Company, Project, Priority, Approval Date From, and Approval Date To filters.
 */
const ApprovedRequisitionFilters = ({
  filters,
  onFilterChange,
  onClearFilters,
  canAuditViewModel = false,
  onOpenHistory,
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  projectOptions = [],
  priorityOptions = [],
}) => {
  const ensureDateTimeFormat = (val, defaultTime = '00:00:00') => {
    if (!val) return ''
    const t = val.replace(' ', 'T')
    if (t.includes('T')) {
      const parts = t.split('T')
      const timeParts = parts[1].split(':')
      if (timeParts.length === 2) {
        return `${t}:00`
      }
      return t
    }
    return `${t}T${defaultTime}`
  }

  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row className="align-items-end g-2">
          {/* Company */}
          <Col xs={12} sm={6} md={3} lg={2.5}>
            <UniversalSearchableDropdown
              className="w-100"
              options={companyOptions}
              value={company}
              label="Company"
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
            />
          </Col>

          {/* Project */}
          <Col xs={12} sm={6} md={3} lg={2.5}>
            <UniversalSearchableDropdown
              className="w-100"
              options={projectOptions}
              value={filters.project || ''}
              label="Project"
              onChange={(e) => onFilterChange('project', e.target.value)}
              placeholder="All projects"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Priority */}
          <Col xs={12} sm={6} md={2} lg={1.5}>
            <UniversalSearchableDropdown
              className="w-100"
              options={priorityOptions}
              value={filters.priority || ''}
              label="Priority"
              onChange={(e) => onFilterChange('priority', e.target.value)}
              placeholder="All priorities"
              showIcon={false}
            />
          </Col>

          {/* Approval Date From */}
          <Col xs={12} sm={6} md={2.5} lg={2.2}>
            <Form.Group>
              <Form.Label className="mb-1 small text-muted fw-medium">Approval Date From</Form.Label>
              <Form.Control
                type="datetime-local"
                step="1"
                id="approval-date-from"
                value={ensureDateTimeFormat(filters.approval_date_from, '00:00:00')}
                onChange={(e) => onFilterChange('approval_date_from', e.target.value.replace('T', ' '))}
                style={{ height: 38 }}
              />
            </Form.Group>
          </Col>

          {/* Approval Date To */}
          <Col xs={12} sm={6} md={2.5} lg={2.2}>
            <Form.Group>
              <Form.Label className="mb-1 small text-muted fw-medium">Approval Date To</Form.Label>
              <Form.Control
                type="datetime-local"
                step="1"
                id="approval-date-to"
                value={ensureDateTimeFormat(filters.approval_date_to, '23:59:59')}
                onChange={(e) => onFilterChange('approval_date_to', e.target.value.replace('T', ' '))}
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
