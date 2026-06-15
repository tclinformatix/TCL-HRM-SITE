'use client'

import { useMemo } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const VoucherFilters = ({
  company = '',
  companyOptions = [],
  onCompanyChange = () => {},
  filters = {},
  onFilterChange = () => {},
  journalOptions = [],
  statusOptions = [],
  onResetFilter = () => {},
  canResetFilter = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length
  }, [filters])

  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" pill>
                {activeFilterCount}
              </Badge>
            )}
          </span>
        </div>
      </CardHeader>
      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={companyOptions}
              value={company}
              label="Company"
              required
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company…"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={journalOptions}
              value={filters.journal_id || ''}
              label="Voucher Type"
              onChange={(e) => onFilterChange('journal_id', e.target.value)}
              placeholder="All journals"
              showIcon={false}
              disabled={!company}
            />
          </Col>
          <Col xs={6} sm={6} md={2} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date From</Form.Label>
              <Form.Control
                type="date"
                value={filters.start_date || ''}
                onChange={(e) => onFilterChange('start_date', e.target.value)}
                disabled={!company}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={6} sm={6} md={2} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date To</Form.Label>
              <Form.Control
                type="date"
                value={filters.end_date || ''}
                onChange={(e) => onFilterChange('end_date', e.target.value)}
                disabled={!company}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={statusOptions}
              value={filters.status || ''}
              label="Status"
              onChange={(e) => onFilterChange('status', e.target.value)}
              placeholder="All statuses"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>

        {/* Action Buttons Row */}
        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onCreateClick}
                disabled={!company}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Voucher
              </Button>
            )}
            <Button
              variant="outline-secondary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onResetFilter}
              disabled={!company || !canResetFilter}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>
            {canAuditViewModel && (
              <Button
                variant="secondary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={onOpenHistory}
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default VoucherFilters
