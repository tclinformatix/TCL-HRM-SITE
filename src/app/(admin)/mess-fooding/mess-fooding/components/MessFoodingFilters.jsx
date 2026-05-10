import React from 'react'
import { Button, Card, Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const MessFoodingFilters = ({
  companyOptions,
  company,
  onCompanyChange,
  locationOptions,
  location,
  onLocationChange,
  onResetFilter,
  canCreate,
  onCreateRecord,
}) => {
  return (
    <Card className="mb-3 border-0 shadow-sm">
      <Card.Body className="p-3 pb-2">
        <Row className="align-items-end g-3">
          <Col md={3}>
            <UniversalSearchableDropdown
              label="Company"
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
            />
          </Col>
          <Col md={3}>
            <UniversalSearchableDropdown
              label="Location"
              options={locationOptions}
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              placeholder="All Locations"
            />
          </Col>
          <Col md="auto" className="ms-auto d-flex gap-2 align-self-end pb-1">
            <Button variant="outline-secondary" onClick={onResetFilter} className="px-3 py-1 fs-13">
              Reset
            </Button>
            {canCreate && (
              <Button variant="primary" onClick={onCreateRecord} className="px-3 py-1 fs-13 d-flex align-items-center gap-2">
                <iconify-icon icon="solar:add-circle-broken" width="18" />
                Add Mess Fooding
              </Button>
            )}
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default MessFoodingFilters
