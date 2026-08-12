import React from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const MessFoodingFilters = ({
  companyOptions,
  company,
  onCompanyChange,
  locationOptions,
  location,
  onLocationChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
}) => {
  const activeFilterCount = React.useMemo(() => {
    return location ? 1 : 0
  }, [location])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="align-items-end g-2">
        <Col md={4}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Location"
            options={locationOptions}
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="All Locations"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateRecord}
        createLabel="Create Mess Fooding"
        createDisabled={!company}
        showReset={true}
        onReset={onResetFilter}
        resetDisabled={!canResetFilter}
      />
    </FilterContainer>
  )
}

export default MessFoodingFilters
