import React from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const MessFoodingHeaderFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  messFoodingOptions = [],
  messFooding,
  onMessFoodingChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
}) => {
  const activeFilterCount = React.useMemo(() => {
    let count = 0
    if (messFooding) count++
    if (payPeriod) count++
    return count
  }, [messFooding, payPeriod])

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
            label="Mess Fooding Setup"
            options={messFoodingOptions}
            value={messFooding}
            onChange={(e) => onMessFoodingChange(e.target.value)}
            placeholder="Select Setup"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Pay Period"
            options={payPeriodOptions}
            value={payPeriod}
            onChange={(e) => onPayPeriodChange(e.target.value)}
            placeholder="Select Period"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateRecord}
        createLabel="Create Header"
        createDisabled={!company}
        showReset={true}
        onReset={onResetFilter}
        resetDisabled={!canResetFilter}
      />
    </FilterContainer>
  )
}

export default MessFoodingHeaderFilters
