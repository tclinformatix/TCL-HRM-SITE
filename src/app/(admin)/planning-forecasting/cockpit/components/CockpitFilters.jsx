'use client'

import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const CockpitFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
}) => {
  return (
    <FilterContainer activeFilterCount={0}>
      <Row className="g-2 align-items-stretch">
        {/* Company Selection */}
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
      </Row>
    </FilterContainer>
  )
}

export default CockpitFilters
