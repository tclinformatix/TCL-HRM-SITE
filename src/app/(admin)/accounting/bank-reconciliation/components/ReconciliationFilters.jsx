import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const ReconciliationFilters = ({
  status,
  onStatusChange,
  statusOptions = [],
  activeFilterCount = 0,
}) => {
  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-end">
        <Col md={3}>
          <div className="small text-muted mb-1">Status</div>
          <UniversalSearchableDropdown
            options={statusOptions}
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            compact
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ReconciliationFilters
