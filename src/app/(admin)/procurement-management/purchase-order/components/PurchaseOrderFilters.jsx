'use client'

import { useMemo } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

/**
 * PurchaseOrderFilters
 *
 * Renders the filter section card for Purchase Orders with dropdowns for:
 * Company, Status, Supplier, RFQ, Raised For PO, Date From, Date To.
 */
const PurchaseOrderFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  supplierOptions = [],
  rfqOptions = [],
  raisedForPoOptions = [],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" />
            Filters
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
          {/* Company */}
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={companyOptions}
              value={company}
              label="Company"
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
              required
              truncateLength={30}
            />
          </Col>

          {/* Status */}
          <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={filters.status || ''}
              label="Status"
              onChange={(e) => onFilterChange('status', e.target.value)}
              placeholder="All Statuses"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Supplier */}
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={supplierOptions}
              value={filters.supplier || ''}
              label="Supplier"
              onChange={(e) => onFilterChange('supplier', e.target.value)}
              placeholder="All Suppliers"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* RFQ */}
          <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={rfqOptions}
              value={filters.rfq || ''}
              label="RFQ"
              onChange={(e) => onFilterChange('rfq', e.target.value)}
              placeholder="All RFQs"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Raised For PO */}
          <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={raisedForPoOptions}
              value={filters.raised_for_po || ''}
              label="Raised For PO"
              onChange={(e) => onFilterChange('raised_for_po', e.target.value)}
              placeholder="All Raised For POs"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Creation Type */}
          <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={[
                { value: 'direct', label: 'Direct' },
                { value: 'from_raised_po', label: 'From Raised PO' },
                { value: 'from_requisition', label: 'From Requisition' }
              ]}
              value={filters.po_creation_type || ''}
              label="Creation Type"
              onChange={(e) => onFilterChange('po_creation_type', e.target.value)}
              placeholder="All Types"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Date From */}
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date From</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_from || ''}
                onChange={(e) => onFilterChange('date_from', e.target.value)}
                style={{ height: 38 }}
                disabled={!company}
              />
            </div>
          </Col>

          {/* Date To */}
          <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2">Date To</Form.Label>
              <Form.Control
                type="date"
                value={filters.date_to || ''}
                onChange={(e) => onFilterChange('date_to', e.target.value)}
                style={{ height: 38 }}
                disabled={!company}
              />
            </div>
          </Col>
        </Row>

        {/* Action Buttons */}
        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <Button
                variant="primary"
                size="sm"
                onClick={onCreateClick}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 38, whiteSpace: 'nowrap' }}
                disabled={!company}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                Create Purchase Order
              </Button>
            )}
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={onClearFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center"
              disabled={!company}
            >
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
            {canAuditViewModel && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenHistory}
                style={{ height: 38 }}
                className="d-inline-flex align-items-center"
              >
                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default PurchaseOrderFilters
